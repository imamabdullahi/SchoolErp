// frontend/src/pages/PlatformLayout.jsx
// FULL FILE CONTENT

import React, { useEffect } from 'react';
import { useNavigate, Outlet, Link } from 'react-router-dom';

const PlatformLayout = () => {
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('platformToken');
        if (!token) {
            navigate('/platform/login');
        }
    }, [navigate]);

    const handleLogout = () => {
        localStorage.removeItem('platformToken');
        navigate('/platform/login');
    };

    return (
        <div style={{ display: 'flex', height: '100vh', fontFamily: 'Arial, sans-serif', backgroundColor: '#f0f2f5' }}>
            
            {/* SUPER ADMIN SIDEBAR (Dark Mode) */}
            <div style={{ width: '260px', backgroundColor: '#1a1a1a', color: 'white', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '20px', borderBottom: '1px solid #333' }}>
                    <h3 style={{ margin: 0, color: '#ffc107' }}>🚀 OVERLORD</h3>
                    <small style={{ color: '#777' }}>SaaS Control Center</small>
                </div>

                <nav style={{ flex: 1, padding: '20px' }}>
                    <ul style={{ listStyle: 'none', padding: 0 }}>
                        <li style={{ marginBottom: '20px' }}>
                            <Link to="/platform/dashboard" style={{ color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                📊 <span>Overview</span>
                            </Link>
                        </li>
                        <li style={{ marginBottom: '20px' }}>
                            <Link to="/platform/tenants" style={{ color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                🏫 <span>Tenants (Schools)</span>
                            </Link>
                        </li>
                        <li style={{ marginBottom: '20px' }}>
                            <Link to="/platform/settings" style={{ color: '#aaa', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                ⚙️ <span>System Settings</span>
                            </Link>
                        </li>
                    </ul>
                </nav>

                <div style={{ padding: '20px', borderTop: '1px solid #333' }}>
                    <button onClick={handleLogout} style={{ 
                        width: '100%', padding: '10px', backgroundColor: '#333', color: '#ff4444', 
                        border: 'none', cursor: 'pointer', borderRadius: '4px' 
                    }}>
                        Secure Logout
                    </button>
                </div>
            </div>

            {/* MAIN CONTENT */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
                <header style={{ backgroundColor: 'white', padding: '15px 30px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)', display: 'flex', justifyContent: 'space-between' }}>
                    <h4 style={{ margin: 0 }}>Platform Administration</h4>
                    <span style={{ fontSize: '12px', backgroundColor: '#ffc107', padding: '2px 8px', borderRadius: '10px', fontWeight: 'bold' }}>SUPER ADMIN MODE</span>
                </header>

                <div style={{ padding: '30px' }}>
                    <Outlet />
                </div>
            </div>
        </div>
    );
};

export default PlatformLayout;