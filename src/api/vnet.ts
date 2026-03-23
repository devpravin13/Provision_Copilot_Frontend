import axiosInstance from "./axios";

export interface SubnetInput {
  subnetAddress:   string;
  subnetType:      string;
  subnetShortName: string;
}

export interface CreateVnetPayload {
  projectId:      number;
  subscriptionId: string;
  resourceGroup:  string;
  customerName:   string;
  businessUnit:   string;
  networkType:    string;
  location:       string;
  environment:    string;
  vnetAddresses:  string[];
  subnets:        SubnetInput[];
}

export const suggestAddresses = async (): Promise<string[]> => {
  const res = await axiosInstance.get<string[]>("/api/vnet/suggest-addresses");
  return Array.isArray(res.data) ? res.data : [];
};

export const suggestSubnets = async (vnetAddress: string): Promise<string[]> => {
  const res = await axiosInstance.get<string[]>(
    `/api/vnet/suggest-subnets?vnetAddress=${encodeURIComponent(vnetAddress)}`
  );
  return Array.isArray(res.data) ? res.data : [];
};

export const getNextVnetName = async (params: {
  customer:     string;
  businessUnit: string;
  environment:  string;
  location:     string;
}): Promise<string> => {
  const q = new URLSearchParams(params).toString();
  const res = await axiosInstance.get(`/api/vnet/next-name?${q}`);
  if (typeof res.data === "string") return res.data;
  if (typeof res.data === "object" && res.data !== null) {
    return res.data.name ?? res.data.vnetName ?? JSON.stringify(res.data);
  }
  return "";
};

export const checkVnetExists = async (name: string): Promise<boolean> => {
  const res = await axiosInstance.get(`/api/vnet/exists?name=${encodeURIComponent(name)}`);
  if (typeof res.data === "boolean") return res.data;
  if (typeof res.data === "object" && res.data !== null) return res.data.exists ?? false;
  return false;
};

export const createVnet = async (payload: CreateVnetPayload): Promise<void> => {
  await axiosInstance.post("/api/vnet", payload);
};