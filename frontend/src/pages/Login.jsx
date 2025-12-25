// frontend/src/pages/Login.jsx
// FULL FILE CONTENT - UPDATED WITH DEBUGGING
import React, { useState } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

const Login = () => {
    const [step, setStep] = useState(1);
    const [schoolId, setSchoolId] = useState('');
    const [schoolName, setSchoolName] = useState('');
    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    // 1. FIND SCHOOL
    const handleSchoolLookup = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.get(`/tenant/lookup/${schoolId}`);
            setSchoolName(res.data.name);
            setStep(2);
        } catch (error) {
            alert('School not found. Please check the ID provided by your Administrator.');
        }
        setLoading(false);
    };

    // 2. LOGIN
    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.post('/auth/login', credentials, {
                headers: { 'x-tenant-id': schoolId }
            });
            
            console.log("LOGIN SUCCESS. SERVER SENT:", res.data); // <--- DEBUG LOG

            const { token, user } = res.data;

            // Save School Context
            localStorage.setItem('token', token);
            localStorage.setItem('tenantId', schoolId); 
            localStorage.setItem('user', JSON.stringify(user));
            
            // Default to empty array if undefined
            localStorage.setItem('permissions', JSON.stringify(user.permissions || []));
            
            navigate('/dashboard');
        } catch (error) {
            console.error(error);
            alert('Login Failed: ' + (error.response?.data?.error || error.message));
        }
        setLoading(false);
    };

    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f4f6f7' }}>
            <div style={{ backgroundColor: 'white', padding: '40px', borderRadius: '8px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', width: '350px' }}>
                
                {/* STEP 1: FIND SCHOOL */}
                {step === 1 && (
                    <form onSubmit={handleSchoolLookup}>
                        <h2 style={{ textAlign: 'center', color: '#2c3e50' }}>Find Your School</h2>
                        <p style={{ textAlign: 'center', marginBottom: '20px', color: '#666' }}>Enter School ID</p>
                        <input 
                            required 
                            placeholder="e.g. school_a"
                            value={schoolId} 
                            onChange={e => setSchoolId(e.target.value)}
                            style={{ width: '100%', padding: '10px', marginBottom: '15px', border: '1px solid #ddd', borderRadius: '4px' }}
                        />
                        <button type="submit" disabled={loading} style={{ width: '100%', padding: '10px', backgroundColor: '#007BFF', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                            {loading ? 'Searching...' : 'Next'}
                        </button>
                    </form>
                )}

                {/* STEP 2: LOGIN */}
                {step === 2 && (
                    <form onSubmit={handleLogin}>
                        <h2 style={{ textAlign: 'center', color: '#2c3e50' }}>{schoolName}</h2>
                        <div style={{ marginBottom: '15px' }}>
                            <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Username</label>
                            <input 
                                required 
                                value={credentials.username} onChange={e => setCredentials({...credentials, username: e.target.value})}
                                style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
                            />
                        </div>
                        <div style={{ marginBottom: '20px' }}>
                            <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Password</label>
                            <input 
                                type="password" required 
                                value={credentials.password} onChange={e => setCredentials({...credentials, password: e.target.value})}
                                style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button type="button" onClick={() => setStep(1)} style={{ flex: 1, padding: '10px', backgroundColor: '#ccc', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Back</button>
                            <button type="submit" disabled={loading} style={{ flex: 1, padding: '10px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                                {loading ? '...' : 'Login'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default Login;