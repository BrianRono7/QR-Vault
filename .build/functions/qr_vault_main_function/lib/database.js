'use strict';

/**
 * Database operations for ShareView using Catalyst Data Store
 *
 * Tables required in Catalyst Data Store:
 * - ShareLinks
 * - SharedFiles
 * - AccessLogs
 *
 * Note: Functions now accept the Catalyst `app` object to use both datastore and zcql
 */

const TABLE_SHARE_LINKS = 'ShareLinks';
const TABLE_SHARED_FILES = 'SharedFiles';
const TABLE_ACCESS_LOGS = 'AccessLogs';

/**
 * Create a new share link record
 */
async function createShareLink(app, shareData) {
  const datastore = app.datastore();
  const table = datastore.table(TABLE_SHARE_LINKS);

  const record = {
    short_code: shareData.shortCode,
    created_by: shareData.createdBy || '',
    password_hash: shareData.passwordHash || '',
    download_limit: shareData.downloadLimit ? String(shareData.downloadLimit) : '0',
    view_only: shareData.viewOnly ? 'true' : 'false',
    one_time: shareData.oneTime ? 'true' : 'false',
    is_active: 'true',
    download_count: '0',
    view_count: '0'
  };

  if (shareData.expiresAt) {
    const date = new Date(shareData.expiresAt);
    record.expires_at = date.toISOString().replace('T', ' ').substring(0, 19);
  }

  console.log('Creating share link with data:', JSON.stringify(record, null, 2));

  try {
    const result = await table.insertRow(record);
    console.log('Share link created:', result);
    return result;
  } catch (error) {
    console.error('Error creating share link:', error);
    throw error;
  }
}

/**
 * Get share link by short code using ZCQL
 */
async function getShareByCode(app, shortCode) {
  try {
    const zcql = app.zcql();
    const query = `SELECT * FROM ${TABLE_SHARE_LINKS} WHERE short_code = '${shortCode}' AND is_active = 'true'`;
    console.log('ZCQL Query:', query);

    const result = await zcql.executeZCQLQuery(query);
    console.log('Query result:', result);

    if (result && result.length > 0) {
      const row = result[0];
      return row.ShareLinks || row;
    }
    return null;
  } catch (error) {
    console.error('Error getting share by code:', error);
    throw error;
  }
}

/**
 * Get share link by ID
 */
async function getShareById(app, shareId) {
  try {
    const datastore = app.datastore();
    const table = datastore.table(TABLE_SHARE_LINKS);
    const result = await table.getRow(shareId);
    return result;
  } catch (error) {
    console.error('Error getting share by ID:', error);
    throw error;
  }
}

/**
 * Update share link
 */
async function updateShareLink(app, shareId, updates) {
  const datastore = app.datastore();
  const table = datastore.table(TABLE_SHARE_LINKS);

  const updateData = {
    ROWID: shareId,
    ...updates
  };

  try {
    const result = await table.updateRow(updateData);
    return result;
  } catch (error) {
    console.error('Error updating share link:', error);
    throw error;
  }
}

/**
 * Increment download count
 */
async function incrementDownloadCount(app, shareId) {
  try {
    const share = await getShareById(app, shareId);
    if (share) {
      const shareData = share.ShareLinks || share;
      const currentCount = parseInt(shareData.download_count || '0', 10);
      const newCount = currentCount + 1;
      await updateShareLink(app, shareId, { download_count: String(newCount) });
      return newCount;
    }
    return 0;
  } catch (error) {
    console.error('Error incrementing download count:', error);
    return 0;
  }
}

/**
 * Increment view count
 */
async function incrementViewCount(app, shareId) {
  try {
    const share = await getShareById(app, shareId);
    if (share) {
      const shareData = share.ShareLinks || share;
      const currentCount = parseInt(shareData.view_count || '0', 10);
      const newCount = currentCount + 1;
      await updateShareLink(app, shareId, { view_count: String(newCount) });
      return newCount;
    }
    return 0;
  } catch (error) {
    console.error('Error incrementing view count:', error);
    return 0;
  }
}

/**
 * Deactivate a share link
 */
async function deactivateShare(app, shareId) {
  return await updateShareLink(app, shareId, { is_active: 'false' });
}

/**
 * Add a file record to a share
 */
async function addFileToShare(app, fileData) {
  const datastore = app.datastore();
  const table = datastore.table(TABLE_SHARED_FILES);

  const record = {
    share_id: String(fileData.shareId),
    file_name: fileData.fileName,
    file_size: fileData.fileSize,
    file_type: fileData.fileType || '',
    storage_path: fileData.storagePath || ''
  };

  console.log('Adding file with data:', JSON.stringify(record, null, 2));

  try {
    const result = await table.insertRow(record);
    console.log('File added:', result);
    return result;
  } catch (error) {
    console.error('Error adding file to share:', error);
    throw error;
  }
}

/**
 * Get all files for a share using ZCQL
 */
async function getFilesForShare(app, shareId) {
  try {
    const zcql = app.zcql();
    const query = `SELECT * FROM ${TABLE_SHARED_FILES} WHERE share_id = '${shareId}'`;
    console.log('ZCQL Query:', query);

    const result = await zcql.executeZCQLQuery(query);
    return result || [];
  } catch (error) {
    console.error('Error getting files for share:', error);
    return [];
  }
}

/**
 * Get file by ID
 */
async function getFileById(app, fileId) {
  try {
    const datastore = app.datastore();
    const table = datastore.table(TABLE_SHARED_FILES);
    const result = await table.getRow(fileId);
    return result;
  } catch (error) {
    console.error('Error getting file by ID:', error);
    throw error;
  }
}

/**
 * Log an access attempt
 */
async function logAccess(app, logData) {
  const datastore = app.datastore();
  const table = datastore.table(TABLE_ACCESS_LOGS);

  const record = {
    share_id: String(logData.shareId),
    accessed_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    ip_address: logData.ipAddress || '',
    user_agent: (logData.userAgent || '').substring(0, 250),
    action: logData.action || 'view',
    success: logData.success !== false ? 'true' : 'false'
  };

  try {
    const result = await table.insertRow(record);
    return result;
  } catch (error) {
    console.error('Error logging access:', error);
    return null;
  }
}

/**
 * Get access logs for a share using ZCQL
 */
async function getAccessLogs(app, shareId, limit = 100) {
  try {
    const zcql = app.zcql();
    const query = `SELECT * FROM ${TABLE_ACCESS_LOGS} WHERE share_id = '${shareId}' LIMIT ${limit}`;
    const result = await zcql.executeZCQLQuery(query);
    return result || [];
  } catch (error) {
    console.error('Error getting access logs:', error);
    return [];
  }
}

/**
 * Check if share is valid
 */
function isShareValid(share) {
  if (!share) return { valid: false, reason: 'Share not found' };

  const shareData = share.ShareLinks || share;

  if (shareData.is_active === 'false' || shareData.is_active === false) {
    return { valid: false, reason: 'Share link is no longer active' };
  }

  if (shareData.expires_at && shareData.expires_at !== '') {
    const expiryDate = new Date(shareData.expires_at);
    if (expiryDate < new Date()) {
      return { valid: false, reason: 'Share link has expired' };
    }
  }

  const downloadLimit = parseInt(shareData.download_limit || '0', 10);
  const downloadCount = parseInt(shareData.download_count || '0', 10);
  if (downloadLimit > 0 && downloadCount >= downloadLimit) {
    return { valid: false, reason: 'Download limit reached' };
  }

  return { valid: true };
}

module.exports = {
  createShareLink,
  getShareByCode,
  getShareById,
  updateShareLink,
  incrementDownloadCount,
  incrementViewCount,
  deactivateShare,
  addFileToShare,
  getFilesForShare,
  getFileById,
  logAccess,
  getAccessLogs,
  isShareValid,
  TABLE_SHARE_LINKS,
  TABLE_SHARED_FILES,
  TABLE_ACCESS_LOGS
};
