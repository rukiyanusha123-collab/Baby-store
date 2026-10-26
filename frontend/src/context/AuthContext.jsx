import { useState } from 'react';
import { AuthContext } from './AuthContext.js';
import axiosInstance from '../api/axiosInstance';

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    return localStorage.getItem('token');
  });

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user')) || null;
    } catch {
      return null;
    }
  });

  const register = async (name, email, password) => {
    const response = await axiosInstance.post('/auth/register', {
      name,
      email,
      password,
    });

    return response.data;
  };

  const login = async (email, password) => {
    const response = await axiosInstance.post('/auth/login', {
      email,
      password,
    });

    const receivedToken = response.data.token;
    const receivedUser = response.data.user;

    if (!receivedToken) {
      throw new Error('Login response not got token.');
    }

    localStorage.setItem('token', receivedToken);
    setToken(receivedToken);

    if (receivedUser) {
      localStorage.setItem('user', JSON.stringify(receivedUser));
      setUser(receivedUser);
    }

    return response.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const value = {
    token,
    user,
    isAuthenticated: Boolean(token),
    register,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};