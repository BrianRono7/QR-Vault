'use strict';

const catalyst = require('zcatalyst-sdk-node');
const Busboy = require('busboy');

const db = require('./lib/database');
const storage = require('./lib/storage');
const auth = require('./lib/auth');
const utils = require('./lib/utils');

/**
 * ShareView API - Main Router
 *
 * API Endpoints:
 * POST   /api/shares              - Create a new share
 * GET    /api/shares/:code        - Get share details by short code
 * POST   /api/shares/:code/verify - Verify password for a share
 * GET    /api/shares/:code/files  - Get files for a share
 * POST   /api/upload/:code        - Upload files to a share
 * GET    /api/download/:fileId    - Download a specific file
 * DELETE /api/shares/:code        - Deactivate a share
 */

module.exports = async (req, res) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400'
    });
    res.end();
    return;
  }

  // Initialize Catalyst
  const app = catalyst.initialize(req);
  const stratus = app.stratus();

  const { path, segments, query } = utils.parseRoute(req.url);
  const method = req.method;

  try {
    // Route: POST /api/shares - Create a new share
    if (method === 'POST' && segments[0] === 'api' && segments[1] === 'shares' && !segments[2]) {
      await handleCreateShare(req, res, app);
      return;
    }

    // Route: GET /api/shares/:code - Get share details
    if (method === 'GET' && segments[0] === 'api' && segments[1] === 'shares' && segments[2] && !segments[3]) {
      await handleGetShare(req, res, app, segments[2]);
      return;
    }

    // Route: POST /api/shares/:code/verify - Verify password
    if (method === 'POST' && segments[0] === 'api' && segments[1] === 'shares' && segments[2] && segments[3] === 'verify') {
      await handleVerifyPassword(req, res, app, segments[2]);
      return;
    }

    // Route: GET /api/shares/:code/files - Get files for share
    if (method === 'GET' && segments[0] === 'api' && segments[1] === 'shares' && segments[2] && segments[3] === 'files') {
      await handleGetFiles(req, res, app, segments[2]);
      return;
    }

    // Route: POST /api/upload/:code - Upload files
    if (method === 'POST' && segments[0] === 'api' && segments[1] === 'upload' && segments[2]) {
      await handleUploadFiles(req, res, app, stratus, segments[2]);
      return;
    }

    // Route: GET /api/download/:fileId - Download file
    if (method === 'GET' && segments[0] === 'api' && segments[1] === 'download' && segments[2]) {
      await handleDownloadFile(req, res, app, stratus, segments[2], query.shareCode);
      return;
    }

    // Route: DELETE /api/shares/:code - Deactivate share
    if (method === 'DELETE' && segments[0] === 'api' && segments[1] === 'shares' && segments[2]) {
      await handleDeleteShare(req, res, app, segments[2]);
      return;
    }

    // Health check
    if (path === '/' || path === '/health') {
      utils.sendSuccess(res, { message: 'ShareView API is running', version: '1.0.0' });
      return;
    }

    // 404 Not Found
    utils.sendError(res, 404, 'Endpoint not found');

  } catch (error) {
    console.error('API Error:', error);
    utils.sendError(res, 500, error.message || 'Internal server error');
  }
};

/**
 * Create a new share link
 */
async function handleCreateShare(req, res, app) {
  const body = await utils.parseJsonBody(req);

  const validation = utils.validateRequired(body, ['files']);
  if (!validation.valid) {
    utils.sendError(res, 400, `Missing required fields: ${validation.missing.join(', ')}`);
    return;
  }

  const shortCode = utils.generateShortCode();

  // Hash password if provided
  let passwordHash = null;
  if (body.password) {
    passwordHash = await auth.hashPassword(body.password);
  }

  // Parse expiry date
  let expiresAt = null;
  if (body.expiresAt) {
    expiresAt = new Date(body.expiresAt).toISOString();
  }

  // Create share record
  const shareData = {
    shortCode,
    createdBy: body.createdBy || null,
    passwordHash,
    downloadLimit: body.downloadLimit || null,
    expiresAt,
    viewOnly: body.viewOnly || false,
    oneTime: body.oneTime || false
  };

  const shareResult = await db.createShareLink(app, shareData);
  const shareId = shareResult.ROWID;

  // Note: File records are created during the actual upload (POST /api/upload/:code)
  // This avoids duplicate records

  utils.sendSuccess(res, {
    shareId,
    shortCode,
    url: `/share/${shortCode}`,
    files: body.files.length,
    restrictions: {
      passwordEnabled: !!passwordHash,
      downloadLimit: body.downloadLimit || null,
      expiresAt,
      viewOnly: body.viewOnly || false,
      oneTime: body.oneTime || false
    }
  });
}

/**
 * Get share details by short code
 */
async function handleGetShare(req, res, app, shortCode) {
  const share = await db.getShareByCode(app, shortCode);

  if (!share) {
    utils.sendError(res, 404, 'Share not found');
    return;
  }

  // Check validity
  const validity = db.isShareValid({ ShareLinks: share });
  if (!validity.valid) {
    utils.sendError(res, 410, validity.reason);
    return;
  }

  // Increment view count
  await db.incrementViewCount(app, share.ROWID);

  // Log access
  await db.logAccess(app, {
    shareId: share.ROWID,
    ipAddress: utils.getClientIP(req),
    userAgent: utils.getUserAgent(req),
    action: 'view',
    success: true
  });

  // Note: One-time links are deactivated after first download, not on first view
  const isOneTime = share.one_time === 'true' || share.one_time === true;

  utils.sendSuccess(res, {
    shortCode: share.short_code,
    createdAt: share.created_at,
    requiresPassword: !!share.password_hash,
    viewOnly: share.view_only === 'true' || share.view_only === true,
    downloadCount: parseInt(share.download_count) || 0,
    downloadLimit: share.download_limit ? parseInt(share.download_limit) : null,
    expiresAt: share.expires_at,
    oneTime: isOneTime
  });
}

/**
 * Verify password for a share
 */
async function handleVerifyPassword(req, res, app, shortCode) {
  const body = await utils.parseJsonBody(req);

  if (!body.password) {
    utils.sendError(res, 400, 'Password is required');
    return;
  }

  const share = await db.getShareByCode(app, shortCode);

  if (!share) {
    utils.sendError(res, 404, 'Share not found');
    return;
  }

  if (!share.password_hash) {
    utils.sendSuccess(res, { verified: true, message: 'No password required' });
    return;
  }

  const isValid = await auth.verifyPassword(body.password, share.password_hash);

  if (isValid) {
    utils.sendSuccess(res, { verified: true });
  } else {
    // Log failed attempt
    await db.logAccess(app, {
      shareId: share.ROWID,
      ipAddress: utils.getClientIP(req),
      userAgent: utils.getUserAgent(req),
      action: 'view',
      success: false
    });
    utils.sendError(res, 401, 'Invalid password');
  }
}

/**
 * Get files for a share
 */
async function handleGetFiles(req, res, app, shortCode) {
  const share = await db.getShareByCode(app, shortCode);

  if (!share) {
    utils.sendError(res, 404, 'Share not found');
    return;
  }

  const validity = db.isShareValid({ ShareLinks: share });
  if (!validity.valid) {
    utils.sendError(res, 410, validity.reason);
    return;
  }

  const files = await db.getFilesForShare(app, share.ROWID);

  utils.sendSuccess(res, {
    files: files.map(f => ({
      id: f.SharedFiles?.ROWID || f.ROWID,
      name: f.SharedFiles?.file_name || f.file_name,
      size: f.SharedFiles?.file_size || f.file_size,
      type: f.SharedFiles?.file_type || f.file_type,
      uploadedAt: f.SharedFiles?.uploaded_at || f.uploaded_at
    }))
  });
}

/**
 * Upload files to a share
 */
async function handleUploadFiles(req, res, app, stratus, shortCode) {
  console.log('Upload request for share:', shortCode);

  const share = await db.getShareByCode(app, shortCode);

  if (!share) {
    utils.sendError(res, 404, 'Share not found');
    return;
  }

  console.log('Found share:', share.ROWID);
  const uploadedFiles = [];
  const filePromises = [];

  return new Promise((resolve, reject) => {
    const busboy = Busboy({ headers: req.headers });

    busboy.on('file', (fieldname, file, info) => {
      const { filename, mimeType } = info;
      console.log('Receiving file:', filename, 'Type:', mimeType);
      const chunks = [];

      file.on('data', (data) => {
        chunks.push(data);
      });

      file.on('end', () => {
        const buffer = Buffer.concat(chunks);
        console.log('File received:', filename, 'Size:', buffer.length);

        // Create a promise for this file upload
        const uploadPromise = (async () => {
          try {
            // Upload to Stratus with shortCode for folder path
            const uploadResult = await storage.uploadFile(stratus, buffer, filename, shortCode);
            console.log('Upload result for', filename, ':', uploadResult);

            if (uploadResult.success) {
              // Save file record to database
              const fileData = {
                shareId: share.ROWID,
                fileName: filename,
                fileSize: buffer.length,
                fileType: mimeType,
                storagePath: uploadResult.fileId
              };
              const fileRecord = await db.addFileToShare(app, fileData);
              console.log('File record saved:', fileRecord);

              uploadedFiles.push({
                id: fileRecord.ROWID,
                name: filename,
                size: buffer.length,
                type: mimeType
              });
            } else {
              console.error('Upload failed for', filename, ':', uploadResult.error);
            }
          } catch (error) {
            console.error('File upload error for', filename, ':', error);
          }
        })();

        filePromises.push(uploadPromise);
      });
    });

    busboy.on('finish', async () => {
      console.log('All files received, waiting for uploads to complete...');
      // Wait for all file uploads to complete
      await Promise.all(filePromises);
      console.log('All uploads complete. Total files:', uploadedFiles.length);

      utils.sendSuccess(res, {
        uploaded: uploadedFiles.length,
        files: uploadedFiles
      });
      resolve();
    });

    busboy.on('error', (error) => {
      console.error('Busboy error:', error);
      utils.sendError(res, 500, 'Upload failed: ' + error.message);
      reject(error);
    });

    req.pipe(busboy);
  });
}

/**
 * Download a file
 */
async function handleDownloadFile(req, res, app, stratus, fileId, shareCode) {
  console.log('Download request for file:', fileId);

  // Check if this is a preview request
  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  const isPreview = urlObj.searchParams.get('preview') === 'true';
  console.log('Is preview:', isPreview);

  // Get file record
  const file = await db.getFileById(app, fileId);

  if (!file) {
    utils.sendError(res, 404, 'File not found');
    return;
  }

  const fileData = file.SharedFiles || file;
  console.log('File data:', fileData);

  // Get share to check restrictions
  const share = await db.getShareById(app, fileData.share_id);

  if (!share) {
    utils.sendError(res, 404, 'Share not found');
    return;
  }

  const shareData = share.ShareLinks || share;

  // Check validity
  const validity = db.isShareValid(share);
  if (!validity.valid) {
    utils.sendError(res, 410, validity.reason);
    return;
  }

  // Check view-only mode (only block downloads, allow previews)
  const isViewOnly = shareData.view_only === 'true' || shareData.view_only === true;
  if (isViewOnly && !isPreview) {
    utils.sendError(res, 403, 'Downloads are disabled for this share');
    return;
  }

  // Download from Stratus
  console.log('Downloading from storage path:', fileData.storage_path);
  const downloadResult = await storage.downloadFile(stratus, fileData.storage_path);

  if (!downloadResult.success) {
    utils.sendError(res, 500, 'Failed to download file');
    return;
  }

  // Only increment download count for actual downloads, not previews
  if (!isPreview) {
    await db.incrementDownloadCount(app, shareData.ROWID || fileData.share_id);

    // Log download
    await db.logAccess(app, {
      shareId: shareData.ROWID || fileData.share_id,
      ipAddress: utils.getClientIP(req),
      userAgent: utils.getUserAgent(req),
      action: 'download',
      success: true
    });

    // Deactivate one-time links after first download
    const isOneTime = shareData.one_time === 'true' || shareData.one_time === true;
    if (isOneTime) {
      await db.deactivateShare(app, shareData.ROWID || fileData.share_id);
    }
  }

  // Set headers - use inline for preview, attachment for download
  const disposition = isPreview ? 'inline' : 'attachment';
  res.writeHead(200, {
    'Content-Type': fileData.file_type || 'application/octet-stream',
    'Content-Disposition': `${disposition}; filename="${encodeURIComponent(fileData.file_name)}"`,
    'Access-Control-Allow-Origin': '*'
  });

  // Pipe file stream to response
  downloadResult.stream.pipe(res);
}

/**
 * Deactivate a share
 */
async function handleDeleteShare(req, res, app, shortCode) {
  const share = await db.getShareByCode(app, shortCode);

  if (!share) {
    utils.sendError(res, 404, 'Share not found');
    return;
  }

  await db.deactivateShare(app, share.ROWID);

  utils.sendSuccess(res, { message: 'Share deactivated successfully' });
}
