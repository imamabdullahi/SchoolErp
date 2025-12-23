// frontend/src/pages/Roles.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Roles = () => {
    // Data States
    const [roles, setRoles] = useState([]);
    const [permissions, setPermissions] = useState({}); // Grouped object
    const [staffList, setStaffList] = useState([]);

    // UI States
    const [activeTab, setActiveTab] = useState('roles'); // 'roles' or 'staff'
    const [loading, setLoading] = useState(true);
    
    // Form States
    const [newRoleName, setNewRoleName] = useState('');
    const [selectedRole, setSelectedRole] = useState(null); // For editing permissions
    const [selectedPerms, setSelectedPerms] = useState([]); // Array of IDs

    const [newStaff, setNewStaff] = useState({ username: '', password: '', roleId: '' });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [roleRes, permRes, staffRes] = await Promise.all([
                api.get('/roles'),
                api.get('/permissions'),
                api.get('/staff')
            ]);
            setRoles(roleRes.data);
            setPermissions(permRes.data);
            setStaffList(staffRes.data);
        } catch (error) {
            console.error(error);
        }
        setLoading(false);
    };

    // --- ROLE MANAGEMENT ---

    const handleCreateRole = async (e) => {
        e.preventDefault();
        try {
            await api.post('/roles', { name: newRoleName, description: 'Created by Admin' });
            setNewRoleName('');
            fetchData();
            alert('Role Created');
        } catch (error) { alert('Create Failed: ' + error.response?.data?.error); }
    };

    const handleSelectRole = (role) => {
        setSelectedRole(role);
        // Pre-fill checkboxes based on what the role already has
        const existingIds = role.Permissions ? role.Permissions.map(p => p.id) : [];
        setSelectedPerms(existingIds);
    };

    const togglePermission = (permId) => {
        if (selectedPerms.includes(permId)) {
            setSelectedPerms(selectedPerms.filter(id => id !== permId));
        } else {
            setSelectedPerms([...selectedPerms, permId]);
        }
    };

    const savePermissions = async () => {
        if (!selectedRole) return;
        try {
            await api.post('/roles/permissions', {
                roleId: selectedRole.id,
                permissionIds: selectedPerms
            });
            alert('Permissions Updated!');
            fetchData();
            setSelectedRole(null);
        } catch (error) { alert('Update Failed: ' + error.response?.data?.error); }
    };

    // --- STAFF MANAGEMENT ---

    const handleCreateStaff = async (e) => {
        e.preventDefault();
        try {
            await api.post('/staff', newStaff);
            setNewStaff({ username: '', password: '', roleId: '' });
            fetchData();
            alert('Staff Account Created!');
        } catch (error) { alert('Create Failed: ' + error.response?.data?.error); }
    };

    return (
        <div>
            <h2>🛠️ Access Control & Staff</h2>

            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <button 
                    onClick={() => setActiveTab('roles')}
                    style={{ padding: '10px 20px', backgroundColor: activeTab === 'roles' ? '#007BFF' : '#ddd', color: activeTab === 'roles' ? 'white' : 'black', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                    1. Roles & Permissions
                </button>
                <button 
                    onClick={() => setActiveTab('staff')}
                    style={{ padding: '10px 20px', backgroundColor: activeTab === 'staff' ? '#007BFF' : '#ddd', color: activeTab === 'staff' ? 'white' : 'black', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                    2. Staff Directory
                </button>
            </div>

            {/* TAB 1: ROLES */}
            {activeTab === 'roles' && (
                <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                    
                    {/* Left: Role List & Create */}
                    <div style={{ flex: 1, minWidth: '250px', backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <h4>Roles</h4>
                        <form onSubmit={handleCreateRole} style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                            <input 
                                placeholder="New Role (e.g. Exam Officer)" required 
                                value={newRoleName} onChange={e => setNewRoleName(e.target.value)}
                                style={{ flex: 1, padding: '8px', border: '1px solid #ddd' }}
                            />
                            <button type="submit" style={{ backgroundColor: '#28a745', color: 'white', border: 'none', padding: '8px' }}>Add</button>
                        </form>

                        <ul style={{ listStyle: 'none', padding: 0 }}>
                            {roles.map(role => (
                                <li key={role.id} style={{ marginBottom: '10px' }}>
                                    <button 
                                        onClick={() => handleSelectRole(role)}
                                        style={{ 
                                            width: '100%', padding: '10px', textAlign: 'left', border: '1px solid #eee', borderRadius: '4px', cursor: 'pointer',
                                            backgroundColor: selectedRole?.id === role.id ? '#e3f2fd' : 'white',
                                            borderColor: selectedRole?.id === role.id ? '#2196f3' : '#eee',
                                            fontWeight: selectedRole?.id === role.id ? 'bold' : 'normal'
                                        }}
                                    >
                                        {role.name} 
                                        <span style={{ float: 'right', fontSize: '12px', color: '#888' }}>
                                            {role.Permissions?.length || 0} perms
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Right: Permission Matrix */}
                    <div style={{ flex: 2, minWidth: '300px', backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h4>Permissions {selectedRole && `for ${selectedRole.name}`}</h4>
                            {selectedRole && (
                                <button onClick={savePermissions} style={{ padding: '8px 20px', backgroundColor: '#007BFF', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                                    Save Changes
                                </button>
                            )}
                        </div>

                        {!selectedRole ? <p style={{ color: '#aaa' }}>Select a role from the left to edit permissions.</p> : (
                            <div style={{ marginTop: '20px' }}>
                                {Object.keys(permissions).map(group => (
                                    <div key={group} style={{ marginBottom: '20px' }}>
                                        <h5 style={{ margin: '0 0 10px 0', color: '#555', borderBottom: '1px solid #eee', paddingBottom: '5px' }}>{group.toUpperCase()}</h5>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '10px' }}>
                                            {permissions[group].map(perm => (
                                                <label key={perm.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', cursor: 'pointer' }}>
                                                    <input 
                                                        type="checkbox" 
                                                        checked={selectedPerms.includes(perm.id)}
                                                        onChange={() => togglePermission(perm.id)}
                                                    />
                                                    {perm.name.replace('_', ' ')}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB 2: STAFF */}
            {activeTab === 'staff' && (
                <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                    
                    {/* Create Staff Form */}
                    <div style={{ flex: 1, minWidth: '300px', backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <h4>Onboard New Staff</h4>
                        <form onSubmit={handleCreateStaff} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            <div>
                                <label style={{ fontSize: '12px' }}>Username (Login ID)</label>
                                <input 
                                    required value={newStaff.username} onChange={e => setNewStaff({...newStaff, username: e.target.value})}
                                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', marginTop: '5px' }}
                                />
                            </div>
                            <div>
                                <label style={{ fontSize: '12px' }}>Initial Password</label>
                                <input 
                                    type="password" required value={newStaff.password} onChange={e => setNewStaff({...newStaff, password: e.target.value})}
                                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', marginTop: '5px' }}
                                />
                            </div>
                            <div>
                                <label style={{ fontSize: '12px' }}>Assign Role</label>
                                <select 
                                    required value={newStaff.roleId} onChange={e => setNewStaff({...newStaff, roleId: e.target.value})}
                                    style={{ width: '100%', padding: '8px', border: '1px solid #ddd', marginTop: '5px' }}
                                >
                                    <option value="">-- Select Role --</option>
                                    {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                </select>
                            </div>
                            <button type="submit" style={{ padding: '10px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', marginTop: '10px' }}>
                                Create Account
                            </button>
                        </form>
                    </div>

                    {/* Staff List */}
                    <div style={{ flex: 2, minWidth: '300px', backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <h4>Staff Directory</h4>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left' }}>
                                    <th style={{ padding: '10px' }}>Username</th>
                                    <th style={{ padding: '10px' }}>Role</th>
                                    <th style={{ padding: '10px' }}>Created</th>
                                </tr>
                            </thead>
                            <tbody>
                                {staffList.map(staff => (
                                    <tr key={staff.id} style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '10px', fontWeight: 'bold' }}>{staff.username}</td>
                                        <td style={{ padding: '10px' }}>
                                            <span style={{ backgroundColor: '#e2e6ea', padding: '2px 8px', borderRadius: '10px', fontSize: '12px' }}>
                                                {staff.Role?.name || 'No Role'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '10px', color: '#666', fontSize: '12px' }}>
                                            {new Date(staff.createdAt).toLocaleDateString()}
                                        </td>
                                    </tr>
                                ))}
                                {staffList.length === 0 && <tr><td colSpan="3" style={{ padding: '20px', textAlign: 'center', color: '#999' }}>No staff found.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Roles;