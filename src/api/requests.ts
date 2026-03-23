import axiosInstance from "./axios";

export interface AdminRequest {
  requestId:      number;
  userName:       string;
  projectName:    string;
  projectId:      number;
  vnetName:       string;
  environment:    string;
  status:         string;
  createdAt:      string;
  approvedAt:     string | null;
  approvedByName: string | null;
  userId:         number;
  vnetId:         number;
}

export interface RequestStatus {
  requestId:      number;
  status:         string;
  pipelineStatus: string | null;
  githubRunId:    string | null;
  statusHistory:  { status: string; changedAt: string; changedBy: string | null }[];
}

export interface RequestDetail {
  requestId:      number;
  status:         string;
  environment:    string;
  createdAt:      string;
  approvedAt:     string | null;
  approvedByName: string | null;
  userName:       string;
  projectName:    string;
  vnetName:       string;
  customerName:   string;
  businessUnit:   string;
  location:       string;
  networkType:    string;
  resourceGroup:  string;
  subscriptionId: string;
  pipelineStatus: string | null;
  githubRunId:    string | null;
  githubRunUrl:   string | null;
  pipelineStartedAt:   string | null;
  pipelineCompletedAt: string | null;
  statusHistory:  { status: string; changedAt: string; changedBy: string | null }[];
  vnetAddresses:  string[];
  subnets: {
    subnetName:      string;
    subnetAddress:   string;
    subnetType:      string;
    subnetShortName: string;
  }[];
  provisionedResource: {
    resourceId:   number;
    resourceName: string;
    ipAddress:    string;
    tfState:      string | null;
    allocatedAt:  string;
    expiryAt:     string | null;
  } | null;
  lldYaml: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const normalizeStatus = (raw: any): RequestStatus => ({
  requestId:      raw.requestId,
  status:         raw.status,
  pipelineStatus: raw.pipelineStatus ?? raw.pipelineRun?.status ?? null,
  githubRunId:    raw.githubRunId ?? raw.pipelineRun?.githubRunId ?? null,
  statusHistory:  (raw.statusHistory ?? raw.timeline ?? []).map((h: any) => ({
    status:    h.status,
    changedAt: h.changedAt,
    changedBy: h.changedBy ?? null,
  })),
});

export const getAllRequests = async (): Promise<AdminRequest[]> => {
  const res = await axiosInstance.get("/api/requests");
  const data = Array.isArray(res.data) ? res.data : [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return data.map((r: any) => ({
    requestId:      r.requestId,
    userName:       r.userName ?? "—",
    projectName:    r.projectName ?? "—",
    projectId:      r.projectId ?? 0,
    vnetName:       r.vnetName ?? r.vNet?.vNetName ?? "—",
    environment:    r.environment ?? "—",
    status:         r.status ?? "—",
    createdAt:      r.createdAt ?? "",
    approvedAt:     r.approvedAt ?? null,
    approvedByName: r.approvedByName ?? null,
    userId:         r.userId ?? 0,
    vnetId:         r.vnetId ?? 0,
  }));
};

export const getRequestStatus = async (
  requestId: number
): Promise<RequestStatus> => {
  const res = await axiosInstance.get(`/api/requests/${requestId}/status`);
  return normalizeStatus(res.data);
};

export const getRequestDetail = async (
  requestId: number
): Promise<RequestDetail> => {
  // Step 1 — get status + timeline + pipeline from status endpoint
  const statusRes = await axiosInstance.get(
    `/api/requests/${requestId}/status`
  );
  const status = statusRes.data;

  // Step 2 — get base info (projectId, userName etc) from list
  const listRes  = await axiosInstance.get("/api/requests");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const listItem = (Array.isArray(listRes.data) ? listRes.data : []).find(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (r: any) => r.requestId === requestId
  ) ?? {};

  const projectId = listItem.projectId ?? 0;

  // Step 3 — get full VNet + subnet details from project details endpoint
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let projectRequest: any = null;
  if (projectId > 0) {
    try {
      const projRes = await axiosInstance.get(
        `/api/projects/${projectId}/details`
      );
      const proj = projRes.data;
      projectRequest = (proj.requests ?? []).find(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (r: any) => r.requestId === requestId
      ) ?? null;
    } catch {
      // project details not available — fall back to empty
    }
  }

  const vnet     = projectRequest?.vNet ?? null;
  const pipeline = projectRequest?.pipeline ?? null;

  return {
    requestId:      status.requestId,
    status:         status.status,
    environment:    listItem.environment ?? projectRequest?.environment ?? "—",
    createdAt:      listItem.createdAt   ?? projectRequest?.createdAt  ?? "",
    approvedAt:     listItem.approvedAt  ?? projectRequest?.approvedAt ?? null,
    approvedByName: listItem.approvedByName ?? null,
    userName:       listItem.userName    ?? "—",
    projectName:    listItem.projectName ?? "—",
    vnetName:       vnet?.vnetName       ?? listItem.vnetName ?? "—",
    customerName:   vnet?.customerName   ?? "—",
    businessUnit:   vnet?.businessUnit   ?? "—",
    location:       vnet?.location       ?? "—",
    networkType:    vnet?.networkType    ?? "—",
    resourceGroup:  vnet?.resourceGroup  ?? "—",
    subscriptionId: vnet?.subscriptionId ?? "—",
    pipelineStatus:      status.pipelineStatus ?? pipeline?.status ?? null,
    githubRunId:         status.githubRunId    ?? pipeline?.githubRunId ?? null,
    githubRunUrl:        status.githubRunUrl   ?? pipeline?.githubRunUrl ?? null,
    pipelineStartedAt:   pipeline?.startedAt   ?? null,
    pipelineCompletedAt: pipeline?.completedAt ?? null,
    statusHistory: (status.timeline ?? []).map((h: any) => ({
      status:    h.status,
      changedAt: h.changedAt,
      changedBy: h.changedBy ?? null,
    })),
    vnetAddresses: vnet?.vnetAddresses ?? [],
    subnets: (vnet?.subnets ?? []).map((s: any) => ({
      subnetName:      s.subnetName      ?? "",
      subnetAddress:   s.subnetAddress   ?? "",
      subnetType:      s.subnetType      ?? "",
      subnetShortName: s.subnetShortName ?? "",
    })),
    provisionedResource: projectRequest?.provisionedResource
      ? {
          resourceId:   projectRequest.provisionedResource.resourceId,
          resourceName: projectRequest.provisionedResource.resourceName,
          ipAddress:    projectRequest.provisionedResource.ipAddress,
          tfState:      projectRequest.provisionedResource.tfState ?? null,
          allocatedAt:  projectRequest.provisionedResource.allocatedAt,
          expiryAt:     projectRequest.provisionedResource.expiryAt ?? null,
        }
      : null,
    lldYaml: status.yamlContent ?? null,
  };
};