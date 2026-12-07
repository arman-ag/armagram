"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.randomToken = exports.sha256 = exports.decryptSecret = exports.encryptSecret = void 0;
const crypto_1 = require("crypto");
const config_1 = require("../../config");
const errors_1 = require("../errors");
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;
function getEncryptionKey() {
    const key = Buffer.from(config_1.env.ENCRYPTION_KEY, 'hex');
    if (key.length !== 32) {
        throw new errors_1.ApiError(500, errors_1.ErrorCode.INTERNAL, 'Invalid encryption key configured');
    }
    return key;
}
const encryptSecret = (plainText) => {
    const iv = (0, crypto_1.randomBytes)(IV_LENGTH_BYTES);
    const cipher = (0, crypto_1.createCipheriv)(ALGORITHM, getEncryptionKey(), iv);
    const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return Buffer.concat([iv, encrypted, authTag]).toString('base64');
};
exports.encryptSecret = encryptSecret;
const decryptSecret = (payload) => {
    const buffer = Buffer.from(payload, 'base64');
    const iv = buffer.subarray(0, IV_LENGTH_BYTES);
    const authTag = buffer.subarray(buffer.length - AUTH_TAG_LENGTH_BYTES);
    const encrypted = buffer.subarray(IV_LENGTH_BYTES, buffer.length - AUTH_TAG_LENGTH_BYTES);
    const decipher = (0, crypto_1.createDecipheriv)(ALGORITHM, getEncryptionKey(), iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
};
exports.decryptSecret = decryptSecret;
const sha256 = (value) => (0, crypto_1.createHash)('sha256').update(value).digest('hex');
exports.sha256 = sha256;
const randomToken = (byteLength = 32) => (0, crypto_1.randomBytes)(byteLength).toString('hex');
exports.randomToken = randomToken;
//# sourceMappingURL=crypto.js.map