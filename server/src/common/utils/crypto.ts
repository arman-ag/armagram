import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { env } from '../../config';
import { ApiError, ErrorCode } from '../errors';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;

function getEncryptionKey(): Buffer {
  const key = Buffer.from(env.ENCRYPTION_KEY, 'hex');
  if (key.length !== 32) {
    throw new ApiError(500, ErrorCode.INTERNAL, 'Invalid encryption key configured');
  }
  return key;
}

export const encryptSecret = (plainText: string): string => {
  const iv = randomBytes(IV_LENGTH_BYTES);
  const cipher = createCipheriv(ALGORITHM, getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, encrypted, authTag]).toString('base64');
};

export const decryptSecret = (payload: string): string => {
  const buffer = Buffer.from(payload, 'base64');
  const iv = buffer.subarray(0, IV_LENGTH_BYTES);
  const authTag = buffer.subarray(buffer.length - AUTH_TAG_LENGTH_BYTES);
  const encrypted = buffer.subarray(IV_LENGTH_BYTES, buffer.length - AUTH_TAG_LENGTH_BYTES);
  const decipher = createDecipheriv(ALGORITHM, getEncryptionKey(), iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
};

export const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');

export const randomToken = (byteLength = 32): string => randomBytes(byteLength).toString('hex');
