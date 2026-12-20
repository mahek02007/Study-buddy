import { PDFParse } from 'pdf-parse';
import { ApiError } from './ApiError.js';

export const hasPdfSignature = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
};

export const extractPdfText = async (buffer) => {
  if (!hasPdfSignature(buffer)) {
    throw new ApiError(400, 'Invalid PDF file. Only genuine PDF documents are allowed.');
  }

  let parser;
  try {
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    const cleanedText = (result?.text || '')
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return {
      text: cleanedText,
      pageCount: result?.total ?? 0,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      400,
      'Could not read the uploaded PDF. Ensure the file is a valid, unencrypted PDF.',
    );
  } finally {
    if (parser) {
      await parser.destroy().catch(() => {});
    }
  }
};
