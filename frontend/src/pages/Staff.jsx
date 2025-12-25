// frontend/src/pages/Staff.jsx
// FULL FILE CONTENT
import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Staff = () => {
    const [staffList, setStaffList] = useState([]);
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Form State
    const [newStaff, setNewStaff] = useState({ username: '', password: '', roleId: '' });
    const [showForm, setShowForm] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [staffRes, roleRes] = await Promise.all([
                api.get('/staff'),
                api.get('/roles')
            ]);
            setStaffList(staffRes.data);
            setRoles(roleRes.data);
        } catch (error) {
            console.error(error);
        }
        setLoading(false);
    };

    const handleCreateStaff = async (e) => {
        e.preventDefault();
        try {
            await api.post('/staff', newStaff);
            setNewStaff({ username: '', password: '', roleId: '' });
            setShowForm(false);
            fetchData();
            alert('Staff Account Created Successfully!');
        } catch (error) {
            alert('Create Failed: ' + (error.response?.data?.error || error.message));
        }
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2> 👥 Staff Directory</h2>
                <button 
                    onClick={() => setShowForm(!showForm)}
                    style={{ padding: '10px 20px', backgroundColor: '#007BFF', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                    {showForm ? 'Cancel' : '+ Add New Staff'}
                </button>
            </div>

            {/* CREATE FORM */}
            {showForm && (
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', marginBottom: '20px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}>
                    <h4>Onboard New Employee</h4>
                    <form onSubmit={handleCreateStaff} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '15px', alignItems: 'end' }}>
                        <div>
                            <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Username / Login ID</label>
                            <input 
                                required 
                                placeholder="e.g. mr_smith"
                                value={newStaff.username} 
                                onChange={e => setNewStaff({...newStaff, username: e.target.value})}
                                style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Initial Password</label>
                            <input 
                                type="password"
                                required 
                                placeholder="******"
                                value={newStaff.password} 
                                onChange={e => setNewStaff({...newStaff, password: e.target.value})}
                                style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Assign Role</label>
                            <select 
                                required 
                                value={newStaff.roleId} 
                                onChange={e => setNewStaff({...newStaff, roleId: e.target.value})}
                                style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
                            >
                                <option value="">-- Select Role --</option>
                                {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                            </select>
                        </div>
                        <button type="submit" style={{ padding: '10px 20px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', height: '40px' }}>
                            Create Account
                        </button>
                    </form>
                </div>
            )}

            {/* STAFF LIST */}
            {loading ? <p>Loading directory...</p> : (
                <div style={{ backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f8f9fa', textAlign: 'left', borderBottom: '2px solid #eee' }}>
                                <th style={{ padding: '15px' }}>Username</th>
                                <th style={{ padding: '15px' }}>Role</th>
                                <th style={{ padding: '15px' }}>Date Joined</th>
                                <th style={{ padding: '15px' }}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {staffList.map(staff => (
                                <tr key={staff.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '15px', fontWeight: 'bold', color: '#2c3e50' }}>
                                        {staff.username}
                                    </td>
                                    <td style={{ padding: '15px' }}>
                                        <span style={{ 
                                            backgroundColor: '#e3f2fd', color: '#0d47a1',
                                            padding: '4px 10px', borderRadius: '15px', fontSize: '12px', fontWeight: 'bold' 
                                        }}>
                                            {staff.Role?.name || 'No Role'}
                                        </span>
                                    </td>
                                    <td style={{ padding: '15px', color: '#666' }}>
                                        {new Date(staff.createdAt).toLocaleDateString()}
                                    </td>
                                    <td style={{ padding: '15px' }}>
                                        <span style={{ color: 'green', fontWeight: 'bold', fontSize: '12px' }}>Active</span>
                                    </td>
                                </tr>
                            ))}
                            {staffList.length === 0 && (
                                <tr>
                                    <td colSpan="4" style={{ padding: '30px', textAlign: 'center', color: '#aaa' }}>
                                        No staff members found.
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

export default Staff;