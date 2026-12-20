import path from 'node:path';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isPdfMime =
      file.mimetype === 'application/pdf' || file.mimetype === 'application/x-pdf';

    if (ext !== '.pdf' || !isPdfMime) {
      cb(new ApiError(400, 'Only PDF files (.pdf) are allowed.'));
      return;
    }

    cb(null, true);
  },
});

export const uploadSinglePdf = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (!err) {
      next();
      return;
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(new ApiError(400, 'File exceeds the maximum allowed size of 10 MB.'));
        return;
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        next(new ApiError(400, 'Unexpected file field. Upload the PDF using field name "file".'));
        return;
      }
      next(new ApiError(400, err.message));
      return;
    }

    next(err);
  });
};
