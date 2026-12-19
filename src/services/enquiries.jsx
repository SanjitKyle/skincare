import { axiosInstance } from './axiosInstance';

export const getStoredClinicId = () => {
  try {
    const directId = localStorage.getItem('clinicId') || localStorage.getItem('clinic_id');
    if (directId) return String(directId);

    const userRaw = localStorage.getItem('user');
    if (userRaw) {
      const parsed = JSON.parse(userRaw);
      const possible = 
        parsed?.clinicId || 
        parsed?.clinic_id || 
        parsed?.data?.clinicId || 
        parsed?.data?.clinic_id || 
        parsed?.user?.clinicId || 
        parsed?.user?.clinic_id || 
        parsed?.data?.user?.clinicId || 
        parsed?.data?.user?.clinic_id || 
        parsed?.clinic?._id || 
        parsed?.clinic?.id || 
        parsed?.data?.clinic?._id || 
        parsed?.data?.clinic?.id;
      if (possible) return String(possible);

      const token = parsed?.token || parsed?.data?.token || parsed?.accessToken || parsed?.data?.accessToken;
      if (token && typeof token === 'string' && token.split('.').length === 3) {
        try {
          const payloadBase64 = token.split('.')[1];
          const decoded = JSON.parse(atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/')));
          const tokenClinicId = decoded?.clinicId || decoded?.clinic_id || decoded?.clinic?._id || decoded?.clinic?.id;
          if (tokenClinicId) return String(tokenClinicId);
        } catch {}
      }
    }
  } catch (e) {
    console.warn('Error reading clinicId in enquiries service:', e);
  }
  return null;
};

export const getStoredClinicName = () => {
  try {
    const directName = localStorage.getItem('clinicName');
    if (directName) return String(directName);

    const userRaw = localStorage.getItem('user');
    if (userRaw) {
      const parsed = JSON.parse(userRaw);
      const possible = 
        parsed?.clinicName || 
        parsed?.data?.clinicName || 
        parsed?.user?.clinicName || 
        parsed?.data?.user?.clinicName || 
        parsed?.clinic?.name || 
        parsed?.data?.clinic?.name;
      if (possible) return String(possible);
    }
  } catch {}
  return '';
};

const getAuthHeaders = (token) => {
  let authToken = token;
  if (!authToken) {
    try {
      const user = localStorage.getItem('user');
      const parsed = user ? JSON.parse(user) : null;
      authToken = parsed?.token || parsed?.data?.token || parsed?.accessToken || parsed?.data?.accessToken;
    } catch {
      authToken = null;
    }
  }
  return authToken ? { authorization: `Bearer ${authToken}` } : {};
};

/**
 * Get all enquiries with filtering and pagination
 * Query params: status, source, search, page, limit, clinicId
 */
export const getEnquiries = async (token, params = {}) => {
  try {
    const resolvedClinicId = params.clinicId || getStoredClinicId();
    const cleanParams = Object.fromEntries(
      Object.entries({
        ...params,
        ...(resolvedClinicId ? { clinicId: String(resolvedClinicId) } : {})
      }).filter(([_, v]) => v !== undefined && v !== null && v !== '' && v !== 'ALL')
    );
    const response = await axiosInstance.get('/enquiries', {
      headers: getAuthHeaders(token),
      params: cleanParams
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching enquiries:', error);
    throw error;
  }
};

/**
 * Get enquiry details by ID
 */
export const getEnquiryById = async (token, id) => {
  try {
    const response = await axiosInstance.get(`/enquiries/${id}`, {
      headers: getAuthHeaders(token)
    });
    return response.data;
  } catch (error) {
    console.error(`Error fetching enquiry ${id}:`, error);
    throw error;
  }
};

/**
 * Create a new enquiry (attaches clinicId in request body)
 */
export const createEnquiry = async (token, enquiryData = {}) => {
  try {
    const resolvedClinicId = enquiryData.clinicId || getStoredClinicId();
    const resolvedClinicName = enquiryData.clinicName || getStoredClinicName();

    const payload = {
      ...enquiryData,
      ...(resolvedClinicId ? { clinicId: String(resolvedClinicId) } : {}),
      ...(resolvedClinicName ? { clinicName: String(resolvedClinicName) } : {})
    };

    const response = await axiosInstance.post('/enquiries', payload, {
      headers: getAuthHeaders(token)
    });
    return response.data;
  } catch (error) {
    console.error('Error creating enquiry:', error);
    throw error;
  }
};

/**
 * Update enquiry details (attaches clinicId in request body)
 */
export const updateEnquiry = async (token, id, enquiryData = {}) => {
  try {
    const resolvedClinicId = enquiryData.clinicId || getStoredClinicId();
    const payload = {
      ...enquiryData,
      ...(resolvedClinicId ? { clinicId: String(resolvedClinicId) } : {})
    };
    const response = await axiosInstance.put(`/enquiries/${id}`, payload, {
      headers: getAuthHeaders(token)
    });
    return response.data;
  } catch (error) {
    console.error(`Error updating enquiry ${id}:`, error);
    throw error;
  }
};

/**
 * Update enquiry status
 * Body: { status, cancellationReason, priority }
 */
export const updateEnquiryStatus = async (token, id, { status, cancellationReason, priority } = {}) => {
  try {
    const payload = {
      status,
      ...(cancellationReason !== undefined ? { cancellationReason } : {}),
      ...(priority !== undefined ? { priority } : {})
    };
    const response = await axiosInstance.post(
      `/enquiries/${id}/update-status`,
      payload,
      {
        headers: getAuthHeaders(token)
      }
    );
    return response.data;
  } catch (error) {
    console.error(`Error updating status for enquiry ${id}:`, error);
    throw error;
  }
};

/**
 * Update enquiry priority
 * Body: { priority }
 */
export const updateEnquiryPriority = async (token, id, { priority } = {}) => {
  try {
    const response = await axiosInstance.post(
      `/enquiries/${id}/update-priority`,
      { priority },
      {
        headers: getAuthHeaders(token)
      }
    );
    return response.data;
  } catch (error) {
    console.error(`Error updating priority for enquiry ${id}:`, error);
    throw error;
  }
};

/**
 * Update enquiry internal note
 * Body: { internalNote, internalNoteUpdatedBy }
 */
export const updateEnquiryInternalNote = async (
  token,
  id,
  { internalNote, internalNoteUpdatedBy } = {}
) => {
  try {
    const payload = {
      internalNote,
      ...(internalNoteUpdatedBy ? { internalNoteUpdatedBy } : {})
    };
    const response = await axiosInstance.post(
      `/enquiries/${id}/update-internal-note`,
      payload,
      {
        headers: getAuthHeaders(token)
      }
    );
    return response.data;
  } catch (error) {
    console.error(`Error updating internal note for enquiry ${id}:`, error);
    throw error;
  }
};

/**
 * Convert enquiry to patient / appointment
 * Body: { convertedPatientId, convertedAppointmentId, createPatient }
 */
export const convertEnquiry = async (token, id, data = { createPatient: true }) => {
  try {
    const response = await axiosInstance.post(`/enquiries/${id}/convert`, data, {
      headers: getAuthHeaders(token)
    });
    return response.data;
  } catch (error) {
    console.error(`Error converting enquiry ${id}:`, error);
    throw error;
  }
};

/**
 * Delete an enquiry
 */
export const deleteEnquiry = async (token, id) => {
  try {
    const response = await axiosInstance.post(
      `/enquiries/delete/${id}`,
      {},
      {
        headers: getAuthHeaders(token)
      }
    );
    return response.data;
  } catch (error) {
    console.error(`Error deleting enquiry ${id}:`, error);
    throw error;
  }
};

