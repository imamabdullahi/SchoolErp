// frontend/src/services/platformApi.js
// FULL FILE CONTENT

import axios from 'axios';

const platformApi = axios.create({
    baseURL: 'http://localhost:3000/api/platform',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor to inject the PLATFORM Token
platformApi.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('platformToken');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

export default platformApi;