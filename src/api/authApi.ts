import { apiClient } from './client';
import type { TokenPair } from '../types/booking';

export async function registerUser(email: string, fullName: string, password: string): Promise<void> {
    await apiClient.post('/auth/register', { email, full_name: fullName, password });
}

export async function loginUser(email: string, password: string): Promise<TokenPair> {
    const { data } = await apiClient.post<TokenPair>('/auth/login', { email, password });
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);
    return data;
}

export function logoutUser(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
}
