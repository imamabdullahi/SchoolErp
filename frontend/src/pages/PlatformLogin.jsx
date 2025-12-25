// frontend/src/pages/PlatformLogin.jsx
// FULL FILE CONTENT - FIXED TOKEN NAMING

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const PlatformLogin = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    // We use window.location to force a refresh, ensuring the API picks up the new token immediately
    // const navigate = useNavigate(); 

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // 1. Hit the Super Admin Endpoint
            const res = await api.post('/platform/login', { email, password });
            
            // 2. Clear any old school data to prevent conflicts
            localStorage.clear();

            // 3. Store as 'token' (Standard key your API expects)
            localStorage.setItem('token', res.data.token);
            
            // 4. Save a basic user object to prevent layout crashes
            localStorage.setItem('user', JSON.stringify({ role: 'System Owner', email }));

            // 5. Force Redirect to the Platform Dashboard
            // Using window.location.href guarantees the App reloads and sees the new token
            window.location.href = '/platform/dashboard';

        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error || 'Login Failed');
        }
        setLoading(false);
    };

    return (
        <div style={{ 
            height: '100vh', 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            backgroundColor: '#1a1a1a', // Dark theme for Super Admin
            color: 'white'
        }}>
            <div style={{ 
                width: '350px', 
                padding: '30px', 
                backgroundColor: '#2d2d2d', 
                borderRadius: '8px', 
                boxShadow: '0 4px 15px rgba(0,0,0,0.5)' 
            }}>
                <h2 style={{ textAlign: 'center', color: '#ffc107', marginBottom: '20px' }}>👑 Platform Owner</h2>
                
                {error && <div style={{ 
                    backgroundColor: '#e74c3c', color: 'white', padding: '10px', 
                    borderRadius: '4px', marginBottom: '15px', fontSize: '14px' 
                }}>{error}</div>}

                <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <div>
                        <label style={{ fontSize: '12px', color: '#aaa' }}>OWNER EMAIL</label>
                        <input 
                            type="email" required 
                            value={email} onChange={e => setEmail(e.target.value)}
                            style={{ 
                                width: '100%', padding: '10px', marginTop: '5px', 
                                backgroundColor: '#444', border: '1px solid #555', color: 'white', borderRadius: '4px' 
                            }}
                        />
                    </div>
                    
                    <div>
                        <label style={{ fontSize: '12px', color: '#aaa' }}>MASTER PASSWORD</label>
                        <input 
                            type="password" required 
                            value={password} onChange={e => setPassword(e.target.value)}
                            style={{ 
                                width: '100%', padding: '10px', marginTop: '5px', 
                                backgroundColor: '#444', border: '1px solid #555', color: 'white', borderRadius: '4px' 
                            }}
                        />
                    </div>

                    <button 
                        type="submit" 
                        disabled={loading}
                        style={{ 
                            padding: '12px', backgroundColor: '#ffc107', color: '#1a1a1a', 
                            border: 'none', fontWeight: 'bold', cursor: 'pointer', borderRadius: '4px', marginTop: '10px'
                        }}
                    >
                        {loading ? 'Authenticating...' : 'Enter Command Center'}
                    </button>
                </form>
                
                <p style={{ marginTop: '20px', fontSize: '12px', textAlign: 'center', color: '#666' }}>
                    Restricted Area. Authorized Personnel Only.
                </p>
            </div>
        </div>
    );
};

export default PlatformLogin;