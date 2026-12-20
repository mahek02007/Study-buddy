import fs from 'node:fs/promises';
import { ApiError } from '../utils/ApiError.js';
import * as studyMaterialService from '../services/studyMaterial.service.js';

export const list = async (req, res, next) => {
  try {
    const items = await studyMaterialService.listStudyMaterials(req.user.id, req.validatedQuery);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const item = await studyMaterialService.getStudyMaterialById(
      req.user.id,
      req.validatedParams.id,
    );
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const uploadPdf = async (req, res, next) => {
  try {
    const item = await studyMaterialService.uploadPdfMaterial(
      req.user.id,
      req.body?.subjectId,
      req.file,
    );
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const download = async (req, res, next) => {
  try {
    const info = await studyMaterialService.getStudyMaterialDownloadInfo(
      req.user.id,
      req.validatedParams.id,
    );
    try {
      await fs.access(info.absolutePath);
    } catch {
      throw new ApiError(404, 'Stored PDF file could not be found on the server.');
    }
    res.setHeader('Content-Type', info.fileType || 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${info.fileName.replace(/"/g, '')}"`,
    );
    res.sendFile(info.absolutePath);
  } catch (error) {
    next(error);
  }
};

export const create = async (req, res, next) => {
  try {
    const item = await studyMaterialService.createStudyMaterial(req.user.id, req.validatedBody);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const item = await studyMaterialService.updateStudyMaterial(
      req.user.id,
      req.validatedParams.id,
      req.validatedBody,
    );
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    await studyMaterialService.deleteStudyMaterial(req.user.id, req.validatedParams.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
