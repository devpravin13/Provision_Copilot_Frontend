import axiosInstance from "./axios";

export const approveRequest = async (
  requestId: number,
  comment?: string
): Promise<void> => {
  await axiosInstance.post(`/api/requests/${requestId}/approve`, {
    comment: comment ?? "",
  });
};

export const rejectRequest = async (
  requestId: number,
  reason?: string
): Promise<void> => {
  await axiosInstance.post(`/api/requests/${requestId}/reject`, {
    reason: reason ?? "",
  });
};