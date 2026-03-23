import axiosInstance from "./axios";

export interface ResourceRow {
  resourceId:    number;
  resourceName:  string;
  resourceType:  string;
  userName:      string;
  projectName:   string;
  environment:   string;
  ipAddress:     string;
  tfState:       string | null;
  requestStatus: string;
  allocatedAt:   string;
  expiryAt:      string | null;
  isDeleted:     boolean;
  requestId:     number;
  githubRunId:   string | null;
  githubRunUrl:  string | null;
}

export interface DeletionRow {
  deletionId:   number;
  resourceId:   number;
  resourceName: string;
  requestedBy:  string;
  requestedAt:  string;
  status:       string;
  reason:       string | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const normalizeResource = (r: any): ResourceRow => ({
  resourceId:    r.resourceId,
  resourceName:  r.resourceName  ?? "—",
  resourceType:  r.resourceType  ?? "VNet",
  userName:      r.userName      ?? r.user?.name      ?? "—",
  projectName:   r.projectName   ?? r.project?.name   ?? "—",
  environment:   r.environment   ?? "—",
  ipAddress:     r.ipAddress     ?? "—",
  tfState:       r.tfState       ?? null,
  requestStatus: r.requestStatus ?? r.status          ?? "—",
  allocatedAt:   r.allocatedAt   ?? "",
  expiryAt:      r.expiryAt      ?? null,
  isDeleted:     r.isDeleted     ?? false,
  requestId:     r.requestId     ?? 0,
  githubRunId:   r.githubRunId   ?? null,
  githubRunUrl:  r.githubRunUrl  ?? null,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const normalizeDeletion = (d: any): DeletionRow => ({
  deletionId:   d.deletionId   ?? d.id ?? 0,
  resourceId:   d.resourceId   ?? 0,
  resourceName: d.resourceName ?? "—",
  requestedBy:  d.requestedBy  ?? d.requestedByName ?? "—",
  requestedAt:  d.requestedAt  ?? "",
  status:       d.status       ?? "Pending",
  reason:       d.reason       ?? d.comment ?? null,
});

export const getResources = async (): Promise<ResourceRow[]> => {
  const res = await axiosInstance.get("/api/resources");
  const data = Array.isArray(res.data) ? res.data : [];
  return data.map(normalizeResource);
};

export const getPendingDeletions = async (): Promise<DeletionRow[]> => {
  const res = await axiosInstance.get("/api/deletion/pending");
  const data = Array.isArray(res.data) ? res.data : [];
  return data.map(normalizeDeletion);
};

export const adminDeleteResource = async (
  resourceId: number,
  reason?: string
): Promise<void> => {
  await axiosInstance.delete(`/api/admin/resources/${resourceId}`, {
    data: { reason: reason ?? "" },
  });
};

export const approveDeletion = async (
  deletionId: number,
  comment?: string
): Promise<void> => {
  await axiosInstance.post(`/api/deletion/${deletionId}/approve`, {
    comment: comment ?? "",
  });
};

export const rejectDeletion = async (
  deletionId: number,
  comment?: string
): Promise<void> => {
  await axiosInstance.post(`/api/deletion/${deletionId}/reject`, {
    comment: comment ?? "",
  });
};