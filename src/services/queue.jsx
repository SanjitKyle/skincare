import { axiosInstance } from "./axiosInstance";
import { getStoredClinicId } from "./enquiries";

/**
 * 1. Issue a new queue token (Authenticated staff / reception)
 * POST /api/queue/issue
 */
export const issueQueueToken = async (tokenData, token) => {
  const clinicId = tokenData?.clinicId || getStoredClinicId();
  const payload = {
    ...tokenData,
    ...(clinicId ? { clinicId: String(clinicId) } : {}),
  };
  const config = token ? { headers: { authorization: `Bearer ${token}` } } : {};
  const response = await axiosInstance.post("/queue/issue", payload, config);
  return response.data;
};

/**
 * 2. Issue a token for walk-in patient (Self-service kiosk mode)
 * POST /api/queue/walk-in
 */
export const issueWalkInToken = async (tokenData) => {
  const clinicId = tokenData?.clinicId || getStoredClinicId();
  const payload = {
    ...tokenData,
    ...(clinicId ? { clinicId: String(clinicId) } : {}),
  };
  const response = await axiosInstance.post("/queue/walk-in", payload);
  return response.data;
};

/**
 * 3. Get doctor's live queue board (WAITING and IN_CONSULTATION tokens)
 * GET /api/queue/live/:doctorId?date=YYYY-MM-DD&clinicId=...
 */
export const getLiveQueue = async (doctorId, date, extraConfig = {}) => {
  const clinicId = extraConfig?.params?.clinicId || getStoredClinicId();
  const params = {
    ...(date ? { date } : {}),
    ...(clinicId ? { clinicId: String(clinicId) } : {}),
    ...(extraConfig?.params || {}),
  };
  const response = await axiosInstance.get(`/queue/live/${doctorId}`, { ...extraConfig, params });
  return response.data;
};

/**
 * 4. Advance or update token status
 * PATCH /api/queue/:id/status
 * Body: { status: 'IN_CONSULTATION' | 'COMPLETED' | 'SKIPPED' | 'CANCELLED', notes }
 */
export const updateTokenStatus = async (id, statusData, token) => {
  const clinicId = statusData?.clinicId || getStoredClinicId();
  const config = {
    ...(token ? { headers: { authorization: `Bearer ${token}` } } : {}),
    ...(clinicId ? { params: { clinicId: String(clinicId) } } : {}),
  };
  const response = await axiosInstance.patch(`/queue/${id}/status`, statusData, config);
  return response.data;
};

/**
 * 5. List all tokens with filters (date, doctorId, status, clinicId, page, limit)
 * GET /api/queue
 */
export const getQueueTokens = async (params = {}, token, extraConfig = {}) => {
  const clinicId = params?.clinicId || getStoredClinicId();
  const mergedParams = {
    ...params,
    ...(clinicId ? { clinicId: String(clinicId) } : {}),
  };
  const config = {
    ...extraConfig,
    params: mergedParams,
    ...(token ? { headers: { authorization: `Bearer ${token}` } } : {}),
  };
  const response = await axiosInstance.get("/queue", config);
  return response.data;
};
