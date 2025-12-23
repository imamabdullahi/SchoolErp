// frontend/src/pages/SuperAdmin.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import platformApi from '../services/platformApi'; // Use the dedicated Platform Service

const SuperAdmin = () => {
    const [tenants, setTenants] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Form State
    const [newTenant, setNewTenant] = useState({ id: '', name: '', email: '', plan: 'basic', expiry: '' });
    
    // Success Modal State
    const [createdCreds, setCreatedCreds] = useState(null);

    useEffect(() => {
        fetchTenants();
    }, []);

    const fetchTenants = async () => {
        try {
            const res = await platformApi.get('/tenants');
            setTenants(res.data);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
            if (error.response?.status === 403) {
                alert('Session Expired. Please Login Again.');
                window.location.href = '/platform/login';
            }
        }
    };

    const toggleStatus = async (tenantId, currentStatus) => {
        const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
        if (!window.confirm(`Are you sure you want to set ${tenantId} to ${newStatus}?`)) return;

        try {
            await platformApi.post('/status', {
                tenantId,
                status: newStatus
            });
            fetchTenants(); 
        } catch (error) {
            alert('Failed to update status');
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await platformApi.post('/register-tenant', newTenant);
            
            // Show Credentials to Super Admin
            setCreatedCreds(res.data.initialCredentials);
            
            setNewTenant({ id: '', name: '', email: '', plan: 'basic', expiry: '' });
            fetchTenants();
        } catch (error) {
            alert('Error creating tenant: ' + (error.response?.data?.error || error.message));
        }
    };

    const handleImpersonate = async (tenantId) => {
        if (!window.confirm(`⚠️ SECURITY WARNING ⚠️\n\nYou are about to login as the Admin of ${tenantId}.\nThis action will be logged.\n\nProceed?`)) return;

        try {
            const res = await platformApi.post('/impersonate', { tenantId });
            
            // 1. Save the School Token (Normal 'token' key)
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('tenantId', res.data.tenantId);
            localStorage.setItem('permissions', JSON.stringify(res.data.permissions));

            // 2. Open School Dashboard in New Tab
            window.open('/dashboard', '_blank');

        } catch (error) {
            alert('Impersonation Failed: ' + (error.response?.data?.error || error.message));
        }
    };

    return (
        <div>
            {/* --- CREDENTIAL MODAL (After Creation) --- */}
            {createdCreds && (
                <div style={{ 
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
                    backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 
                }}>
                    <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '8px', maxWidth: '500px', width: '100%' }}>
                        <h3 style={{ color: 'green', marginTop: 0 }}>✅ School Created Successfully</h3>
                        <p>Please copy these details and send them to the client securely.</p>
                        
                        <div style={{ backgroundColor: '#f8f9fa', padding: '15px', border: '1px solid #ddd', fontFamily: 'monospace' }}>
                            <p><strong>School ID:</strong> {createdCreds.schoolId}</p>
                            <p><strong>Login URL:</strong> {createdCreds.loginUrl}</p>
                            <p><strong>Username:</strong> {createdCreds.username}</p>
                            <p><strong>Password:</strong> {createdCreds.password}</p>
                        </div>

                        <button 
                            onClick={() => setCreatedCreds(null)}
                            style={{ marginTop: '20px', width: '100%', padding: '10px', backgroundColor: '#007BFF', color: 'white', border: 'none', cursor: 'pointer' }}
                        >
                            Close & Continue
                        </button>
                    </div>
                </div>
            )}

            {/* --- CREATE FORM --- */}
            <div style={{ backgroundColor: 'white', padding: '20px', marginBottom: '30px', borderRadius: '5px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                <h4 style={{ marginTop: 0 }}>Register New School</h4>
                <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                    <input 
                        placeholder="School ID (e.g. school_C)" required 
                        value={newTenant.id} onChange={e => setNewTenant({...newTenant, id: e.target.value})}
                        style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    />
                    <input 
                        placeholder="School Name" required 
                        value={newTenant.name} onChange={e => setNewTenant({...newTenant, name: e.target.value})}
                        style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    />
                    <input 
                        placeholder="Admin Email" type="email" required 
                        value={newTenant.email} onChange={e => setNewTenant({...newTenant, email: e.target.value})}
                        style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    />
                    <input 
                        placeholder="Expiry Date (Optional)" type="date" 
                        value={newTenant.expiry} onChange={e => setNewTenant({...newTenant, expiry: e.target.value})}
                        style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    />
                    <select 
                        value={newTenant.plan} onChange={e => setNewTenant({...newTenant, plan: e.target.value})}
                        style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '4px' }}
                    >
                        <option value="basic">Basic Plan</option>
                        <option value="premium">Premium Plan</option>
                    </select>
                    <button type="submit" style={{ backgroundColor: '#28a745', color: 'white', border: 'none', padding: '10px', borderRadius: '4px', cursor: 'pointer' }}>
                        + Register School
                    </button>
                </form>
            </div>

            {/* --- TENANT LIST --- */}
            {loading ? <p>Loading Schools...</p> : (
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#343a40', color: 'white', textAlign: 'left' }}>
                                <th style={{ padding: '12px' }}>ID</th>
                                <th style={{ padding: '12px' }}>Name</th>
                                <th style={{ padding: '12px' }}>Plan</th>
                                <th style={{ padding: '12px' }}>Status</th>
                                <th style={{ padding: '12px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tenants.map(t => (
                                <tr key={t.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '12px' }}><strong>{t.id}</strong></td>
                                    <td style={{ padding: '12px' }}>{t.name}</td>
                                    <td style={{ padding: '12px' }}>{t.subscription_plan}</td>
                                    <td style={{ padding: '12px' }}>
                                        <span style={{ 
                                            padding: '4px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold',
                                            backgroundColor: t.status === 'active' ? '#d4edda' : '#f8d7da',
                                            color: t.status === 'active' ? 'green' : 'red'
                                        }}>
                                            {t.status.toUpperCase()}
                                        </span>
                                    </td>
                                    <td style={{ padding: '12px', display: 'flex', gap: '10px' }}>
                                        <button 
                                            onClick={() => toggleStatus(t.id, t.status)}
                                            style={{ 
                                                backgroundColor: t.status === 'active' ? '#dc3545' : '#28a745', 
                                                color: 'white', border: 'none', padding: '6px 12px', cursor: 'pointer', borderRadius: '4px', fontSize: '12px' 
                                            }}
                                        >
                                            {t.status === 'active' ? 'SUSPEND' : 'ACTIVATE'}
                                        </button>

                                        <button 
                                            onClick={() => handleImpersonate(t.id)}
                                            style={{ 
                                                backgroundColor: '#ffc107', 
                                                color: '#1a1a1a', border: 'none', padding: '6px 12px', cursor: 'pointer', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' 
                                            }}
                                        >
                                            🔑 LOGIN AS
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default SuperAdmin;