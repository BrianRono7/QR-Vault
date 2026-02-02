'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { Readable } = require('stream');

/**
 * File storage operations using Catalyst Stratus
 */

// Your Stratus bucket name - create this in Catalyst Console > Stratus
const BUCKET_NAME = 'shareview';

/**
 * Upload a file to Stratus bucket
 * @param {object} stratus - Catalyst stratus instance (app.stratus())
 * @param {Buffer} fileBuffer - File data as buffer
 * @param {string} fileName - Name of the file
 * @param {string} shortCode - Share short code (used as folder)
 */
async function uploadFile(stratus, fileBuffer, fileName, shortCode) {
  console.log('=== STRATUS UPLOAD START ===');
  console.log('File:', fileName);
  console.log('Size:', fileBuffer.length, 'bytes');
  console.log('Share code:', shortCode);
  console.log('Bucket:', BUCKET_NAME);

  // Create temp file path
  const tempDir = os.tmpdir();
  const tempFilePath = path.join(tempDir, `upload_${Date.now()}_${fileName}`);

  try {
    // Write buffer to temp file
    fs.writeFileSync(tempFilePath, fileBuffer);
    console.log('Temp file created:', tempFilePath);

    // Get bucket
    const bucket = stratus.bucket(BUCKET_NAME);
    console.log('Got bucket reference');

    // Create path: shares/{shortCode}/{fileName}
    const objectPath = `shares/${shortCode}/${fileName}`;
    console.log('Object path:', objectPath);

    // Create read stream from temp file
    const fileStream = fs.createReadStream(tempFilePath);
    console.log('Created read stream');

    // Upload to bucket
    console.log('Calling bucket.putObject...');
    const result = await bucket.putObject(objectPath, fileStream);
    console.log('Upload result:', JSON.stringify(result, null, 2));

    // Clean up temp file
    fs.unlinkSync(tempFilePath);
    console.log('Temp file cleaned up');

    console.log('=== STRATUS UPLOAD SUCCESS ===');
    return {
      success: true,
      fileId: objectPath,
      fileName: fileName,
      fileSize: fileBuffer.length,
      path: objectPath
    };
  } catch (error) {
    console.error('=== STRATUS UPLOAD ERROR ===');
    console.error('Error:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    if (error.response) {
      console.error('Error response:', error.response);
    }

    // Clean up temp file if it exists
    try {
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
    } catch (e) {
      // ignore cleanup errors
    }

    return {
      success: false,
      error: error.message || 'Upload failed'
    };
  }
}

/**
 * Download a file from Stratus bucket
 */
async function downloadFile(stratus, objectPath) {
  console.log('Downloading file:', objectPath);

  try {
    const bucket = stratus.bucket(BUCKET_NAME);
    const stream = await bucket.getObject(objectPath);

    return {
      success: true,
      stream: stream
    };
  } catch (error) {
    console.error('Download error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Delete a file from Stratus bucket
 */
async function deleteFile(stratus, objectPath) {
  console.log('Deleting file:', objectPath);

  try {
    const bucket = stratus.bucket(BUCKET_NAME);
    await bucket.deleteObject(objectPath);

    return { success: true };
  } catch (error) {
    console.error('Delete error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get a signed URL for temporary access
 */
async function getSignedUrl(stratus, objectPath, ttl = 300) {
  try {
    const bucket = stratus.bucket(BUCKET_NAME);
    const url = await bucket.getSignedUrl(objectPath, { ttl: String(ttl) });

    return {
      success: true,
      url: url
    };
  } catch (error) {
    console.error('Get signed URL error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

module.exports = {
  uploadFile,
  downloadFile,
  deleteFile,
  getSignedUrl,
  BUCKET_NAME
};
