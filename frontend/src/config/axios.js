// src/config/axios.js
// Centralized Axios instance configured to send HttpOnly cookies (withCredentials).

import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    withCredentials: true, // Required for HttpOnly session cookies
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 15000,
});

// Response interceptor: handle global auth errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expired or invalid — redirect to login unless already on public pages
            if (window.location.pathname !== '/' && window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default api;
