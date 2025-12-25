// frontend/src/pages/PlatformLayout.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';

const PlatformLayout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [user, setUser] = useState(null);

    // 1. Verify Access on Load
    useEffect(() => {
        const token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');

        if (!token) {
            console.log("No token found. Redirecting to Login.");
            navigate('/platform/login');
            return;
        }

        if (userData) {
            setUser(JSON.parse(userData));
        }
    }, [navigate]);

    const handleLogout = () => {
        localStorage.clear();
        window.location.href = '/platform/login';
    };

    // Helper for active link styling
    const isActive = (path) => location.pathname.includes(path);
    const linkStyle = (path) => ({
        color: isActive(path) ? '#ffc107' : 'white', // Gold if active, White if not
        textDecoration: 'none',
        display: 'block',
        padding: '10px 15px',
        backgroundColor: isActive(path) ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
        borderRadius: '5px',
        marginBottom: '5px'
    });

    return (
        <div style={{ display: 'flex', height: '100vh', backgroundColor: '#f4f6f8' }}>
            
            {/* --- SIDEBAR --- */}
            <aside style={{ 
                width: '260px', 
                backgroundColor: '#1a1a1a', 
                color: 'white', 
                display: 'flex', 
                flexDirection: 'column' 
            }}>
                <div style={{ padding: '20px', borderBottom: '1px solid #333' }}>
                    <h3 style={{ color: '#ffc107', margin: 0 }}>👑 Platform Admin</h3>
                    <small style={{ color: '#888' }}>System Owner Console</small>
                </div>

                <nav style={{ flex: 1, padding: '20px' }}>
                    <small style={{ textTransform: 'uppercase', color: '#666', fontSize: '11px', fontWeight: 'bold' }}>
                        Management
                    </small>
                    <div style={{ marginTop: '10px' }}>
                        <Link to="/platform/dashboard" style={linkStyle('dashboard')}>
                            📊 Dashboard
                        </Link>
                        <Link to="/platform/tenants" style={linkStyle('tenants')}>
                            🏫 Tenants (Schools)
                        </Link>
                        <Link to="/platform/settings" style={linkStyle('settings')}>
                            ⚙️ Global Settings
                        </Link>
                    </div>
                </nav>

                <div style={{ padding: '20px', borderTop: '1px solid #333' }}>
                    <div style={{ marginBottom: '10px', fontSize: '13px' }}>
                        Logged in as: <br />
                        <strong style={{ color: '#fff' }}>{user?.email || 'Owner'}</strong>
                    </div>
                    <button 
                        onClick={handleLogout}
                        style={{ 
                            width: '100%', padding: '8px', 
                            backgroundColor: '#e74c3c', color: 'white', 
                            border: 'none', borderRadius: '4px', cursor: 'pointer' 
                        }}
                    >
                        Logout
                    </button>
                </div>
            </aside>

            {/* --- MAIN CONTENT AREA --- */}
            <main style={{ flex: 1, overflowY: 'auto' }}>
                <header style={{ 
                    backgroundColor: 'white', 
                    padding: '15px 30px', 
                    borderBottom: '1px solid #e0e0e0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <h2 style={{ margin: 0, fontSize: '18px', color: '#333' }}>
                        {location.pathname.includes('tenants') ? 'Tenant Management' : 'Overview'}
                    </h2>
                </header>

                <div style={{ padding: '30px' }}>
                    {/* THIS IS WHERE THE CHILD PAGES RENDER */}
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default PlatformLayout;