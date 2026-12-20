import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiError } from './ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads/materials');

export const sanitizeDisplayFileName = (originalName = 'document.pdf') => {
  const base = path.basename(originalName).replace(/[\r\n\0<>:"/\\|?*]+/g, '_').trim();
  if (!base) return 'document.pdf';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
};

export const saveMaterialBuffer = async (userId, buffer) => {
  const safeUserDir = path.basename(String(userId));
  const targetDir = path.join(UPLOADS_ROOT, safeUserDir);
  await fs.mkdir(targetDir, { recursive: true });

  const fileNameOnDisk = `${crypto.randomUUID()}.pdf`;
  const absolutePath = path.join(targetDir, fileNameOnDisk);
  await fs.writeFile(absolutePath, buffer);

  // Store relative path inside UPLOADS_ROOT so moves/renames remain portable and safe.
  return path.posix.join(safeUserDir, fileNameOnDisk);
};

export const resolveSafeMaterialPath = (storedRelativePath) => {
  const normalized = path.resolve(UPLOADS_ROOT, storedRelativePath);
  const rootWithSep = UPLOADS_ROOT.endsWith(path.sep) ? UPLOADS_ROOT : `${UPLOADS_ROOT}${path.sep}`;
  if (!normalized.startsWith(rootWithSep)) {
    throw new ApiError(400, 'Invalid stored file path.');
  }
  return normalized;
};

export const deleteMaterialFile = async (storedRelativePath) => {
  if (!storedRelativePath) return;
  try {
    const safePath = resolveSafeMaterialPath(storedRelativePath);
    await fs.unlink(safePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('[Study Buddy] Could not delete stored material file:', error.message);
    }
  }
};
