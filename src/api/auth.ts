import axiosInstance from "./axios";

export interface LoginResponse {
  token: string;
  userId: number;
  name: string;
  role: string;
}

export const loginApi = async (
  email: string,
  password: string
): Promise<LoginResponse> => {
  const res = await axiosInstance.post<LoginResponse>("/api/auth/login", {
    email,
    password,
  });
  return res.data;
};

export const registerApi = async (
  name: string,
  email: string,
  password: string
): Promise<void> => {
  await axiosInstance.post("/api/auth/register", {
    name,
    email,
    password,
    roleId: 2,
  });
};