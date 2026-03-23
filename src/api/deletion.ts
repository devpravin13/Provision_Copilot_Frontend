import axiosInstance from "./axios";

export const requestDeletion = async (
  resourceId: number,
  reason?: string
): Promise<void> => {
  await axiosInstance.post(`/api/resources/${resourceId}/request-deletion`, {
    reason: reason || "",
  });
};

export const getPendingDeletions = async () => {
  const res = await axiosInstance.get("/api/deletion/pending");
  return res.data;
};

export const approveDeletion = async (
  deletionId: number,
  comment?: string
): Promise<void> => {
  await axiosInstance.post(`/api/deletion/${deletionId}/approve`, {
    comment: comment || "",
  });
};

export const rejectDeletion = async (
  deletionId: number,
  comment?: string
): Promise<void> => {
  await axiosInstance.post(`/api/deletion/${deletionId}/reject`, {
    comment: comment || "",
  });
};

export const adminDeleteResource = async (
  resourceId: number,
  reason?: string
): Promise<void> => {
  await axiosInstance.delete(`/api/admin/resources/${resourceId}`, {
    data: { reason: reason || "" },
  });
};