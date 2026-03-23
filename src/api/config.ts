import axiosInstance from "./axios";

export interface ConfigData {
  businessUnits: { id: number; name: string }[];
  environments:  { id: number; name: string }[];
  locations:     { id: number; name: string; networkTypes: string[] }[];
  subnetTypes:   { id: number; name: string }[];
}

export interface Subscription {
  id: number;
  subscriptionName: string;
  subscriptionId:   string;
  resourceGroup:    string;
}

export const getConfig = async (): Promise<ConfigData> => {
  const res = await axiosInstance.get<ConfigData>("/api/config");
  return res.data;
};

export const getSubscriptions = async (): Promise<Subscription[]> => {
  const res = await axiosInstance.get<Subscription[]>("/api/subscriptions");
  return res.data;
};