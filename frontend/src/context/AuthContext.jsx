import { useState } from 'react';
import { AuthContext } from './AuthContext.js';
import axiosInstance from '../api/axiosInstance';

const getSavedUser = () => {
  try {
    const savedUser = JSON.parse(localStorage.getItem('user'));
    return savedUser && typeof savedUser === 'object' ? savedUser : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    const savedToken = localStorage.getItem('token');

    if (!savedToken || savedToken === 'null' || savedToken === 'undefined') {
      localStorage.removeItem('token');
      return null;
    }

    return savedToken;
  });

  const [user, setUser] = useState(() => getSavedUser());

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

    if (!receivedToken || !receivedUser) {
      throw new Error('Login response is incomplete.');
    }

    localStorage.setItem('token', receivedToken);
    localStorage.setItem('user', JSON.stringify(receivedUser));

    setToken(receivedToken);
    setUser(receivedUser);

    return response.data;
  };

  const updateUser = (updatedUser) => {
    setUser((previousUser) => {
      const newUser = {
        ...previousUser,
        ...updatedUser,
      };

      localStorage.setItem('user', JSON.stringify(newUser));

      return newUser;
    });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    setToken(null);
    setUser(null);
  };

  const isAuthenticated = Boolean(token && user);

  const value = {
    token,
    user,
    isAuthenticated,
    register,
    login,
    logout,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};