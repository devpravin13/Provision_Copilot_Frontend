import axiosInstance from "./axios";

export interface Subnet {
  subnetName: string;
  subnetAddress: string;
  subnetType: string;
  subnetShortName: string;
}

export interface ProvisionedInfo {
  resourceId: number;
  resourceName: string;
  ipAddress: string;
  allocatedAt: string;
  expiryAt: string | null;
  isDeleted: boolean;
  deletionStatus: string | null;
}

export interface StatusHistory {
  status: string;
  changedAt: string;
  changedBy: string | null;
}

export interface PipelineRun {
  githubRunId: string | null;
  status: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface RequestSummary {
  requestId: number;
  status: string;
  environment: string;
  vnetName: string;       // mapped from vNetName
  customerName: string;
  businessUnit: string;
  location: string;
  networkType: string;
  resourceGroup: string;
  vnetAddresses: string[];
  subnetCount: number;
  subnets: Subnet[];
  isProvisioned: boolean;
  provisionedInfo: ProvisionedInfo | null;
  statusHistory: StatusHistory[];
  pipelineRun: PipelineRun | null;
  createdAt?: string;
  approvedAt?: string | null;
  approvedByName?: string | null;
}

export interface ProjectSummary {
  projectId: number;
  projectName: string;
  createdAt: string;
  vNetCount: number;
  requests: RequestSummary[];  // mapped from vNets
}

export interface Project {
  projectId: number;
  projectName: string;
  createdAt: string;
}

// ── Normalize API response to frontend shape ──────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const normalizeProject = (raw: any): ProjectSummary => ({
  projectId:   raw.projectId,
  projectName: raw.projectName,
  createdAt:   raw.createdAt,
  vNetCount:   raw.vNetCount ?? 0,
  requests: (raw.vNets ?? raw.requests ?? []).map((v: any) => ({
    requestId:     v.requestId,
    status:        v.status,
    environment:   v.environment,
    vnetName:      v.vNetName ?? v.vnetName ?? "",
    customerName:  v.customerName ?? "",
    businessUnit:  v.businessUnit ?? "",
    location:      v.location ?? "",
    networkType:   v.networkType ?? "",
    resourceGroup: v.resourceGroup ?? "",
    vnetAddresses: v.vNetAddresses ?? v.vnetAddresses ?? [],
    subnetCount:   v.subnetCount ?? 0,
    subnets:       v.subnets ?? [],
    isProvisioned: v.isProvisioned ?? false,
    provisionedInfo: v.provisionedInfo ?? null,
    statusHistory:   v.statusHistory ?? [],
    pipelineRun:     v.pipelineRun ?? null,
    createdAt:       v.createdAt ?? null,
    approvedAt:      v.approvedAt ?? null,
    approvedByName:  v.approvedByName ?? null,
  })),
});

export const getMySummary = async (): Promise<ProjectSummary[]> => {
  const res = await axiosInstance.get("/api/projects/my-summary");
  const data = Array.isArray(res.data) ? res.data : [];
  return data.map(normalizeProject);
};

export const getProjects = async (): Promise<Project[]> => {
  const res = await axiosInstance.get<Project[]>("/api/projects");
  return res.data;
};

export const createProject = async (name: string): Promise<Project> => {
  const res = await axiosInstance.post<Project>("/api/projects", {
    projectName: name,
  });
  return res.data;
};

export const deleteProject = async (projectId: number): Promise<void> => {
  await axiosInstance.delete(`/api/projects/${projectId}`);
};