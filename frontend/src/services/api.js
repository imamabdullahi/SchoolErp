// frontend/src/services/api.js
// FULL FILE CONTENT

import axios from 'axios';

// Create Axios Instance
const api = axios.create({
    baseURL: 'http://localhost:3000/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request Interceptor: Injects Token & Tenant ID into headers
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        const tenantId = localStorage.getItem('tenantId');

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        if (tenantId) {
            config.headers['x-tenant-id'] = tenantId;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Response Interceptor: Handle Token Expiration
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 403) {
            // Token Invalid/Expired
            console.error("Session Expired or Invalid Token");
            // Optional: Auto-logout logic
            // localStorage.clear();
            // window.location.href = '/'; 
        }
        return Promise.reject(error);
    }
);

export default api;