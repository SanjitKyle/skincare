import { axiosInstance } from "./axiosInstance";
import { expandStaffPermissions, stripLegacyBroadPermissions } from "../utils/rbac";

export const getStaff = async (token) => {
  const response = await axiosInstance.get("/staff", {
    headers: { authorization: `Bearer ${token}` },
  });
  return response.data;
};

export const createStaff = async (token, staffData) => {
  const payload = {
    ...staffData,
    ...(Array.isArray(staffData?.permissions)
      ? { permissions: expandStaffPermissions(stripLegacyBroadPermissions(staffData.permissions)) }
      : {}),
  };
  const response = await axiosInstance.post("/staff", payload, {
    headers: { authorization: `Bearer ${token}` },
  });
  return response.data;
};

export const updateStaff = async (token, id, staffData) => {
  const payload = {
    ...staffData,
    ...(Array.isArray(staffData?.permissions)
      ? { permissions: expandStaffPermissions(stripLegacyBroadPermissions(staffData.permissions)) }
      : {}),
  };
  const response = await axiosInstance.put(`/staff/${id}`, payload, {
    headers: { authorization: `Bearer ${token}` },
  });
  return response.data;
};

export const deleteStaff = async (token, id) => {
  const response = await axiosInstance.delete(`/staff/${id}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  return response.data;
};
