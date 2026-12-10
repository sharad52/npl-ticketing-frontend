import React, { createContext, useContext, useState } from 'react';
import { loginUser, logoutUser, registerUser } from '../api/authApi';

interface AuthContextValue {
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
    register: (email: string, fullName: string, password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null> (null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => 
        Boolean(localStorage.getItem('access_token')),
    );
    const login = async (email: string, password: string) => {
        await loginUser(email, password);
        setIsAuthenticated(true);
    };

    const register = async (email: string, fullName: string, password: string) => {
        await registerUser(email, fullName, password);
    };

    const logout = () => {
        logoutUser();
        setIsAuthenticated(false);
    };

    return (
        <AuthContext.Provider value={{ isAuthenticated, login, logout, register }}>
            {children}
        </AuthContext.Provider>
    );
};

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
    return ctx;
}
 