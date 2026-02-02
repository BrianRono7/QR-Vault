'use strict';

const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

/**
 * Hash a password
 */
async function hashPassword(password) {
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  const hash = await bcrypt.hash(password, salt);
  return hash;
}

/**
 * Verify a password against a hash
 */
async function verifyPassword(password, hash) {
  const isMatch = await bcrypt.compare(password, hash);
  return isMatch;
}

/**
 * Check if share requires password
 */
function requiresPassword(share) {
  return share && share.ShareLinks && share.ShareLinks.password_hash;
}

module.exports = {
  hashPassword,
  verifyPassword,
  requiresPassword
};
