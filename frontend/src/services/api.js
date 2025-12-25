// frontend/src/services/api.js
// FULL FILE CONTENT
import axios from 'axios';

// 1. Create the Axios Instance
const api = axios.create({
    // FIXED: Pointing to Port 3000 where your server is actually running
    baseURL: 'http://localhost:3000/api', 
});

// 2. Request Interceptor (Attaches Token to Every Request)
api.interceptors.request.use(
    (config) => {
        // checks for 'token' in local storage
        const token = localStorage.getItem('token');
        
        // checks for 'tenantId' (School ID)
        const tenantId = localStorage.getItem('tenantId');

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        
        if (tenantId) {
            config.headers['x-tenant-id'] = tenantId;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// 3. Response Interceptor (Optional: Handles global errors like 401 logout)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // If token is expired (401), you could auto-logout here
        if (error.response && error.response.status === 401) {
            // console.warn("Session expired");
        }
        return Promise.reject(error);
    }
);

export default api;