// frontend/src/pages/Login.jsx
// FULL FILE CONTENT

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import axios from 'axios'; // We need axios directly for the public lookup

const Login = () => {
    const navigate = useNavigate();
    
    // STATES
    const [step, setStep] = useState(1); // 1 = Find School, 2 = Login User
    const [schoolId, setSchoolId] = useState('');
    const [schoolInfo, setSchoolInfo] = useState(null); // { name, logo_url }
    
    const [formData, setFormData] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // 1. ON MOUNT: Check Cache
    useEffect(() => {
        const cachedId = localStorage.getItem('tenantId');
        if (cachedId) {
            // Validate it silently
            validateSchool(cachedId);
        }
    }, []);

    // 2. Validate School ID (Step 1 Action)
    const validateSchool = async (id) => {
        setLoading(true);
        setError('');
        try {
            // Hit the Public Lookup Endpoint
            const res = await axios.get(`http://localhost:3000/api/tenant/lookup/${id}`);
            
            setSchoolInfo(res.data);
            setSchoolId(id);
            setStep(2); // Move to login form
        } catch (err) {
            setError('School not found. Please check the ID.');
            localStorage.removeItem('tenantId'); // Clear bad cache
            setStep(1);
        }
        setLoading(false);
    };

    const handleFindSchool = (e) => {
        e.preventDefault();
        validateSchool(schoolId);
    };

    const handleSwitchSchool = () => {
        localStorage.removeItem('tenantId');
        setSchoolInfo(null);
        setSchoolId('');
        setStep(1);
        setError('');
    };

    // 3. Login User (Step 2 Action)
    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // We MUST set the header manually here because our global interceptor might not have it yet
            // or we want to be explicit.
            const res = await axios.post('http://localhost:3000/api/auth/login', {
                username: formData.username,
                password: formData.password
            }, {
                headers: { 'x-tenant-id': schoolId }
            });

            const { token, permissions } = res.data;

            // Save Everything
            localStorage.setItem('token', token);
            localStorage.setItem('tenantId', schoolId); // Re-save to confirm
            localStorage.setItem('permissions', JSON.stringify(permissions));

            navigate('/dashboard');

        } catch (err) {
            setError(err.response?.data?.error || 'Login Failed');
        }
        setLoading(false);
    };

    return (
        <div style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f2f5', fontFamily: 'Arial, sans-serif' }}>
            <div style={{ width: '380px', padding: '40px', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                
                {/* STEP 1: FIND SCHOOL */}
                {step === 1 && (
                    <>
                        <h2 style={{ textAlign: 'center', color: '#333', marginTop: 0 }}>Find Your School</h2>
                        <p style={{ textAlign: 'center', color: '#666', fontSize: '14px' }}>Enter your School ID to continue.</p>
                        
                        <form onSubmit={handleFindSchool} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            <input 
                                type="text" placeholder="e.g. school_A" required 
                                value={schoolId} onChange={e => setSchoolId(e.target.value)}
                                style={{ padding: '12px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '16px' }}
                            />
                            <button disabled={loading} type="submit" style={{ padding: '12px', backgroundColor: '#007BFF', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                                {loading ? 'Searching...' : 'Continue'}
                            </button>
                        </form>
                    </>
                )}

                {/* STEP 2: USER LOGIN (Context Aware) */}
                {step === 2 && schoolInfo && (
                    <>
                        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                            {schoolInfo.logo_url ? (
                                <img src={`http://localhost:3000${schoolInfo.logo_url}`} alt="Logo" style={{ height: '60px', marginBottom: '10px' }} />
                            ) : (
                                <div style={{ fontSize: '40px' }}>🏫</div>
                            )}
                            <h2 style={{ margin: '5px 0', color: '#333' }}>{schoolInfo.name}</h2>
                            <button onClick={handleSwitchSchool} style={{ background: 'none', border: 'none', color: '#007BFF', cursor: 'pointer', fontSize: '12px', textDecoration: 'underline' }}>
                                Not your school? Switch
                            </button>
                        </div>

                        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            <input 
                                type="text" placeholder="Username" required 
                                value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})}
                                style={{ padding: '12px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '16px' }}
                            />
                            <input 
                                type="password" placeholder="Password" required 
                                value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})}
                                style={{ padding: '12px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '16px' }}
                            />
                            <button disabled={loading} type="submit" style={{ padding: '12px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                                {loading ? 'Verifying...' : 'Login'}
                            </button>
                        </form>
                    </>
                )}

                {error && <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#ffebee', color: '#c62828', borderRadius: '4px', textAlign: 'center', fontSize: '14px' }}>{error}</div>}
            </div>
        </div>
    );
};

export default Login;