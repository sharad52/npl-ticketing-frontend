import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { TokenPair } from '../types/booking';


const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api/v1';

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers:{ 'Content-Type': 'application/json' },
});

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
        throw new Error('No refresh token available');
    }

    const { data } = await axios.post<TokenPair>(`${API_BASE_URL}/auth/refresh`, {
        refresh_token: refreshToken,
    });

    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);
    return data.access_token;
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('access_token');
    if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

apiClient.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
        if (error.response?.status === 401 && original && !original._retry) {
            original._retry = true;
            try {
                refreshPromise = refreshPromise ?? refreshAccessToken();
                const newAccessToken = await refreshPromise;
                if (original.headers) {
                    original.headers.Authorization = `Bearer ${newAccessToken}`;
                }
                return apiClient(original);
            } catch {
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
                window.location.assign('/login');
            } finally {
                refreshPromise = null;
            }
        }
        return Promise.reject(error);
    },
);