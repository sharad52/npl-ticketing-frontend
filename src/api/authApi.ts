import { apiClient } from "./client";
import { tokenStore } from "./tokenStore";
import type { TokenPair, UserProfile } from "../types/booking";

export async function registerUser(
  email: string,
  fullName: string,
  password: string,
): Promise<UserProfile> {
  const { data } = await apiClient.post<UserProfile>("/auth/register", {
    email,
    full_name: fullName,
    password,
  });
  return data;
}

export async function loginUser(email: string, password: string): Promise<TokenPair> {
  const { data } = await apiClient.post<TokenPair>("/auth/login", { email, password });
  tokenStore.save(data);
  return data;
}

export async function fetchCurrentUser(): Promise<UserProfile> {
  const { data } = await apiClient.get<UserProfile>("/auth/me");
  return data;
}

export function logoutUser(): void {
  tokenStore.clear();
}
