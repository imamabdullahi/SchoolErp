// frontend/src/pages/SuperAdmin.jsx
// FULL FILE CONTENT
import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

const SuperAdmin = () => {
    const [tenants, setTenants] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    
    // New Tenant Form State
    const [showForm, setShowForm] = useState(false);
    const [newTenant, setNewTenant] = useState({ id: '', name: '', address: '' });

    useEffect(() => {
        fetchTenants();
    }, []);

    const fetchTenants = async () => {
        try {
            const res = await api.get('/platform/tenants');
            setTenants(res.data);
        } catch (error) {
            console.error(error);
        }
        setLoading(false);
    };

    const handleCreateTenant = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/platform/register-tenant', newTenant);
            alert(`Success! \nUsername: ${res.data.credentials.username}\nPassword: ${res.data.credentials.password}`);
            setNewTenant({ id: '', name: '', address: '' });
            setShowForm(false);
            fetchTenants();
        } catch (error) {
            alert('Error: ' + (error.response?.data?.error || error.message));
        }
    };

    // --- FIX IS HERE ---
    const handleImpersonate = async (tenantId) => {
        try {
            const res = await api.post('/platform/impersonate', { tenantId });
            
            // 1. Save the Token
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('tenantId', tenantId);
            
            // 2. CRITICAL FIX: Manually create the "Master User" object
            // This ensures the dashboard (Protect.jsx) sees you as a valid Admin
            const masterUser = {
                id: 'impersonator',
                username: 'System Owner',
                role: 'Super Admin', // This matches the check in Protect.jsx
                permissions: [] // Super Admin bypasses permission checks anyway
            };

            localStorage.setItem('user', JSON.stringify(masterUser));
            localStorage.setItem('permissions', JSON.stringify([]));

            // 3. Force Redirect to load the new permissions
            window.location.href = '/dashboard'; 
        } catch (error) {
            alert('Impersonation Failed: ' + (error.response?.data?.error || error.message));
        }
    };

    const handleToggleStatus = async (tenantId, currentStatus) => {
        const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
        if (!window.confirm(`Are you sure you want to set this school to ${newStatus}?`)) return;
        
        try {
            await api.post('/platform/status', { tenantId, status: newStatus });
            fetchTenants();
        } catch (error) {
            alert('Action Failed');
        }
    };

    const handleFixPermissions = async (tenantId) => {
        if (!window.confirm('This will reset and repair the Admin permissions for this school. Continue?')) return;
        
        try {
            await api.post('/platform/repair-permissions', { tenantId });
            alert('Permissions Repaired Successfully! You can now login as Admin.');
        } catch (error) {
            alert('Repair Failed: ' + (error.response?.data?.error || error.message));
        }
    };

    return (
        <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2>🌍 Platform Administration</h2>
                <button 
                    onClick={() => setShowForm(!showForm)}
                    style={{ padding: '10px 20px', backgroundColor: '#007BFF', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                    {showForm ? 'Cancel' : '+ Register New School'}
                </button>
            </div>

            {/* REGISTRATION FORM */}
            {showForm && (
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', marginBottom: '20px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}>
                    <h4>Register New Tenant</h4>
                    <form onSubmit={handleCreateTenant} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '15px', alignItems: 'end' }}>
                        <div>
                            <label style={{ fontSize: '12px', fontWeight: 'bold' }}>School ID (Unique)</label>
                            <input 
                                required 
                                placeholder="e.g. school_a"
                                value={newTenant.id} 
                                onChange={e => setNewTenant({...newTenant, id: e.target.value})}
                                style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '12px', fontWeight: 'bold' }}>School Name</label>
                            <input 
                                required 
                                placeholder="e.g. Victory College"
                                value={newTenant.name} 
                                onChange={e => setNewTenant({...newTenant, name: e.target.value})}
                                style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Address</label>
                            <input 
                                placeholder="City, State"
                                value={newTenant.address} 
                                onChange={e => setNewTenant({...newTenant, address: e.target.value})}
                                style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
                            />
                        </div>
                        <button type="submit" style={{ padding: '10px 20px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', height: '40px' }}>
                            Create School
                        </button>
                    </form>
                </div>
            )}

            {/* TENANT LIST */}
            {loading ? <p>Loading tenants...</p> : (
                <div style={{ backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f8f9fa', textAlign: 'left', borderBottom: '2px solid #eee' }}>
                                <th style={{ padding: '15px' }}>ID</th>
                                <th style={{ padding: '15px' }}>School Name</th>
                                <th style={{ padding: '15px' }}>Status</th>
                                <th style={{ padding: '15px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tenants.map(tenant => (
                                <tr key={tenant.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '15px', fontWeight: 'bold', color: '#555' }}>
                                        {tenant.id}
                                    </td>
                                    <td style={{ padding: '15px', fontWeight: 'bold', color: '#2c3e50' }}>
                                        {tenant.name}
                                        <div style={{ fontSize: '12px', color: '#888', fontWeight: 'normal' }}>{tenant.address || 'No Address'}</div>
                                    </td>
                                    <td style={{ padding: '15px' }}>
                                        <span style={{ 
                                            color: tenant.status === 'active' ? 'green' : 'red',
                                            fontWeight: 'bold',
                                            backgroundColor: tenant.status === 'active' ? '#e6fffa' : '#fff5f5',
                                            padding: '4px 8px', borderRadius: '4px', fontSize: '12px'
                                        }}>
                                            {tenant.status.toUpperCase()}
                                        </span>
                                    </td>
                                    <td style={{ padding: '15px' }}>
                                        <button 
                                            onClick={() => handleImpersonate(tenant.id)} 
                                            style={{ marginRight: '5px', padding: '5px 10px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
                                        >
                                            Login
                                        </button>
                                        <button 
                                            onClick={() => handleToggleStatus(tenant.id, tenant.status)} 
                                            style={{ marginRight: '5px', padding: '5px 10px', backgroundColor: tenant.status === 'active' ? '#dc3545' : '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
                                        >
                                            {tenant.status === 'active' ? 'Suspend' : 'Activate'}
                                        </button>
                                        
                                        <button 
                                            onClick={() => handleFixPermissions(tenant.id)} 
                                            style={{ padding: '5px 10px', backgroundColor: '#ffc107', color: 'black', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
                                            title="Repair blank dashboard issues"
                                        >
                                            Fix Perms
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {tenants.length === 0 && (
                                <tr>
                                    <td colSpan="4" style={{ padding: '30px', textAlign: 'center', color: '#aaa' }}>
                                        No schools registered yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default SuperAdmin;