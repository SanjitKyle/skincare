import { axiosInstance } from './axiosInstance';
import { getStoredClinicId, getStoredClinicName } from './enquiries';

const getAuthHeaders = (token) => {
  let authToken = token;
  if (!authToken) {
    try {
      const user = localStorage.getItem('user');
      const parsed = user ? JSON.parse(user) : null;
      authToken =
        parsed?.token ||
        parsed?.data?.token ||
        parsed?.accessToken ||
        parsed?.data?.accessToken;
    } catch {
      authToken = null;
    }
  }
  return authToken ? { authorization: `Bearer ${authToken}` } : {};
};

const buildCleanParams = (params = {}) => {
  const resolvedClinicId = params.clinicId || getStoredClinicId();
  return Object.fromEntries(
    Object.entries({
      ...params,
      ...(resolvedClinicId ? { clinicId: String(resolvedClinicId) } : {}),
    }).filter(([_, v]) => v !== undefined && v !== null && v !== '' && v !== 'ALL')
  );
};

// ==========================================
// Medical Representatives Directory APIs
// ==========================================

export const getMedicalReps = async (token, params = {}) => {
  const response = await axiosInstance.get('/medical-reps', {
    headers: getAuthHeaders(token),
    params: buildCleanParams(params),
  });
  return response.data;
};

export const createMedicalRep = async (token, data = {}) => {
  const resolvedClinicId = data.clinicId || getStoredClinicId();
  const resolvedClinicName = data.clinicName || getStoredClinicName();
  const payload = {
    ...data,
    ...(resolvedClinicId ? { clinicId: String(resolvedClinicId) } : {}),
    ...(resolvedClinicName ? { clinicName: String(resolvedClinicName) } : {}),
  };
  const response = await axiosInstance.post('/medical-reps', payload, {
    headers: getAuthHeaders(token),
  });
  return response.data;
};

export const updateMedicalRep = async (token, id, data = {}) => {
  const resolvedClinicId = data.clinicId || getStoredClinicId();
  const payload = {
    ...data,
    ...(resolvedClinicId ? { clinicId: String(resolvedClinicId) } : {}),
  };
  const response = await axiosInstance.put(`/medical-reps/${id}`, payload, {
    headers: getAuthHeaders(token),
  });
  return response.data;
};

export const deleteMedicalRep = async (token, id) => {
  const response = await axiosInstance.post(
    `/medical-reps/delete/${id}`,
    {},
    {
      headers: getAuthHeaders(token),
    }
  );
  return response.data;
};

// ==========================================
// MR Visits & Sample Drop Logs APIs
// ==========================================

export const getMRVisits = async (token, params = {}) => {
  const response = await axiosInstance.get('/mr-visits', {
    headers: getAuthHeaders(token),
    params: buildCleanParams(params),
  });
  return response.data;
};

export const createMRVisit = async (token, data = {}) => {
  const resolvedClinicId = data.clinicId || getStoredClinicId();
  const resolvedClinicName = data.clinicName || getStoredClinicName();
  const payload = {
    ...data,
    ...(resolvedClinicId ? { clinicId: String(resolvedClinicId) } : {}),
    ...(resolvedClinicName ? { clinicName: String(resolvedClinicName) } : {}),
  };
  const response = await axiosInstance.post('/mr-visits', payload, {
    headers: getAuthHeaders(token),
  });
  return response.data;
};

export const updateMRVisit = async (token, id, data = {}) => {
  const resolvedClinicId = data.clinicId || getStoredClinicId();
  const payload = {
    ...data,
    ...(resolvedClinicId ? { clinicId: String(resolvedClinicId) } : {}),
  };
  const response = await axiosInstance.put(`/mr-visits/${id}`, payload, {
    headers: getAuthHeaders(token),
  });
  return response.data;
};

export const updateMRVisitStatus = async (token, id, { status } = {}) => {
  const response = await axiosInstance.post(
    `/mr-visits/${id}/update-status`,
    { status },
    {
      headers: getAuthHeaders(token),
    }
  );
  return response.data;
};

export const deleteMRVisit = async (token, id) => {
  const response = await axiosInstance.post(
    `/mr-visits/delete/${id}`,
    {},
    {
      headers: getAuthHeaders(token),
    }
  );
  return response.data;
};
