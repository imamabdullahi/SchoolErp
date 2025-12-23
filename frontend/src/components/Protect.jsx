// frontend/src/components/Protect.jsx
// FULL FILE CONTENT

import React from 'react';

// Usage: <Protect permission="manage_staff"><Button>Add Staff</Button></Protect>
// If fallback is provided, it renders that instead of null (e.g., <p>Access Denied</p>)

const Protect = ({ permission, children, fallback = null }) => {
    const permissions = JSON.parse(localStorage.getItem('permissions') || '[]');

    // If permissions is empty array but user is logged in, they might have basic access
    // But for specific features, we check the list.
    
    // Super Admin Bypass: If you want specific 'admin' role to see everything, add check here.
    // For now, we strictly check the permission string.
    
    if (permissions.includes(permission)) {
        return <>{children}</>;
    }

    return fallback;
};

export default Protect;