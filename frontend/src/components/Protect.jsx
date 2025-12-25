// frontend/src/components/Protect.jsx
// FULL FILE CONTENT
import React from 'react';

const Protect = ({ permission, children }) => {
    // 1. Get User and Permissions from Storage
    const userString = localStorage.getItem('user');
    const permsString = localStorage.getItem('permissions');

    let user = {};
    let permissions = [];

    try {
        user = JSON.parse(userString || '{}');
        permissions = JSON.parse(permsString || '[]');
    } catch (e) {
        console.error("Error parsing user data", e);
    }

    // 2. SAFETY RULE: If User is an "Admin" or "Super Admin", ALWAYS ALLOW
    // This fixes the issue where a new Admin hasn't been assigned specific rules yet.
    if (user.role === 'Admin' || user.role === 'Super Admin' || user.role === 'Principal') {
        return children;
    }

    // 3. STANDARD RULE: Check if the user has the specific permission
    if (permissions.includes(permission)) {
        return children;
    }

    // 4. Default: Hide the content
    return null;
};

export default Protect;