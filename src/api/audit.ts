import axiosInstance from "./axios";

export interface AuditLog {
  logId:         number;
  entityType:    string;
  entityId:      number;
  action:        string;
  performedBy:   string | null;
  performedById: number | null;
  timestamp:     string;
  comments:      string | null;
}

export interface AuditResponse {
  total:      number;
  page:       number;
  pageSize:   number;
  totalPages: number;
  logs:       AuditLog[];
}

export interface AuditParams {
  entityType?: string;
  entityId?:   number;
  from?:       string;
  to?:         string;
  page?:       number;
  pageSize?:   number;
}

export const getAuditLogs = async (
  params?: AuditParams
): Promise<AuditResponse> => {
  const res = await axiosInstance.get("/api/audit", { params });
  const data = res.data;

  // Handle both wrapped { logs: [...] } and plain array responses
  if (Array.isArray(data)) {
    return {
      total:      data.length,
      page:       1,
      pageSize:   data.length,
      totalPages: 1,
      logs:       data,
    };
  }

  return {
    total:      data.total      ?? 0,
    page:       data.page       ?? 1,
    pageSize:   data.pageSize   ?? 20,
    totalPages: data.totalPages ?? 1,
    logs:       Array.isArray(data.logs) ? data.logs : [],
  };
};

export const getEntityAuditLogs = async (
  type: string,
  id: number
): Promise<AuditLog[]> => {
  const res = await axiosInstance.get(`/api/audit/entity/${type}/${id}`);
  const data = res.data;
  if (Array.isArray(data)) return data;
  if (data?.logs) return data.logs;
  return [];
};