import { axiosClient } from './axiosClient.js';

export const fetchSubjects = async () => {
  const { data } = await axiosClient.get('/subjects');
  return data.data;
};

export const fetchSubjectById = async (id) => {
  const { data } = await axiosClient.get(`/subjects/${id}`);
  return data.data;
};

export const createSubject = async (payload) => {
  const { data } = await axiosClient.post('/subjects', payload);
  return data.data;
};

export const updateSubject = async (id, payload) => {
  const { data } = await axiosClient.patch(`/subjects/${id}`, payload);
  return data.data;
};

export const deleteSubject = async (id) => {
  await axiosClient.delete(`/subjects/${id}`);
};

export const createSyllabusTopic = async (payload) => {
  const { data } = await axiosClient.post('/syllabus-topics', payload);
  return data.data;
};

export const updateSyllabusTopic = async (id, payload) => {
  const { data } = await axiosClient.patch(`/syllabus-topics/${id}`, payload);
  return data.data;
};

export const deleteSyllabusTopic = async (id) => {
  await axiosClient.delete(`/syllabus-topics/${id}`);
};

export const uploadStudyMaterialPdf = async (subjectId, file, onUploadProgress) => {
  const formData = new FormData();
  formData.append('subjectId', subjectId);
  formData.append('file', file);

  const { data } = await axiosClient.post('/study-materials/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    timeout: 60000,
    onUploadProgress,
  });

  return data.data;
};

export const deleteStudyMaterial = async (id) => {
  await axiosClient.delete(`/study-materials/${id}`);
};

export const getMaterialDownloadUrl = (materialId) => {
  const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
  return `${base}/study-materials/${materialId}/download`;
};
