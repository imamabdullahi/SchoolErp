// frontend/src/pages/Students.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Students = () => {
    // UI Modes
    const [view, setView] = useState('list'); // 'list' or 'admit'
    const [loading, setLoading] = useState(true);

    // Data Store
    const [students, setStudents] = useState([]);
    const [structure, setStructure] = useState({ sections: [], orphanClasses: [] });
    const [sessions, setSessions] = useState([]); // For Admission Session

    // Form State (New Student)
    const [formData, setFormData] = useState({
        firstName: '', lastName: '', otherNames: '',
        gender: 'Male', dob: '',
        admissionNumber: '', // Optional (Auto-generated)
        classId: '', armId: '',
        sessionId: '', termId: '', // Optional
        parentName: '', parentPhone: '', parentEmail: '', address: ''
    });

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        setLoading(true);
        try {
            const [stuRes, structRes, sessRes] = await Promise.all([
                api.get('/students'),
                api.get('/structure'),
                api.get('/academic/calendar')
            ]);
            setStudents(stuRes.data);
            setStructure(structRes.data);
            setSessions(sessRes.data);
            
            // Auto-select current session if available
            const currentSession = sessRes.data.find(s => s.is_current);
            if (currentSession) {
                setFormData(prev => ({ ...prev, sessionId: currentSession.id }));
            }
        } catch (error) {
            console.error(error);
        }
        setLoading(false);
    };

    // --- FORM HANDLING ---

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.classId) return alert('Please select a Class');

        try {
            await api.post('/students', formData);
            alert('Student Admitted Successfully!');
            
            // Reset Form (keep session ID)
            setFormData({
                firstName: '', lastName: '', otherNames: '',
                gender: 'Male', dob: '',
                admissionNumber: '',
                classId: '', armId: '',
                sessionId: formData.sessionId, termId: '',
                parentName: '', parentPhone: '', parentEmail: '', address: ''
            });
            
            setView('list');
            fetchInitialData(); // Refresh list
        } catch (error) {
            alert('Admission Failed: ' + (error.response?.data?.error || error.message));
        }
    };

    // --- HELPERS ---

    // Flatten classes for easier dropdown usage
    const getAllClasses = () => {
        return [
            ...structure.sections.flatMap(s => s.ClassLevels),
            ...structure.orphanClasses
        ];
    };

    const getArmsForSelectedClass = () => {
        if (!formData.classId) return [];
        const cls = getAllClasses().find(c => c.id === parseInt(formData.classId));
        return cls ? cls.ClassArms : [];
    };

    return (
        <div>
            {/* HEADER & CONTROLS */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2>🎓 Student Management</h2>
                <div>
                    <button 
                        onClick={() => setView('list')}
                        style={{ padding: '10px 20px', marginRight: '10px', backgroundColor: view === 'list' ? '#007BFF' : '#ddd', color: view === 'list' ? 'white' : 'black', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                    >
                        Directory
                    </button>
                    <button 
                        onClick={() => setView('admit')}
                        style={{ padding: '10px 20px', backgroundColor: view === 'admit' ? '#007BFF' : '#ddd', color: view === 'admit' ? 'white' : 'black', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                    >
                        + Admit Student
                    </button>
                </div>
            </div>

            {/* MODE 1: ADMISSION FORM */}
            {view === 'admit' && (
                <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '8px', maxWidth: '800px', margin: '0 auto' }}>
                    <h3 style={{ marginTop: 0, borderBottom: '1px solid #eee', paddingBottom: '10px' }}>New Student Admission</h3>
                    <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        
                        {/* 1. Student Identity */}
                        <div style={{ gridColumn: 'span 2' }}>
                            <h4 style={{ color: '#666', marginBottom: '10px' }}>Identity</h4>
                        </div>
                        
                        <input name="firstName" placeholder="First Name *" required value={formData.firstName} onChange={handleInputChange} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
                        <input name="lastName" placeholder="Last Name *" required value={formData.lastName} onChange={handleInputChange} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
                        <input name="otherNames" placeholder="Other Names" value={formData.otherNames} onChange={handleInputChange} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
                        
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <select name="gender" required value={formData.gender} onChange={handleInputChange} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '4px', flex: 1 }}>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                            </select>
                            <input name="dob" type="date" required value={formData.dob} onChange={handleInputChange} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '4px', flex: 1 }} />
                        </div>

                        <div style={{ gridColumn: 'span 2' }}>
                            <input name="admissionNumber" placeholder="Admission Number (Leave empty to auto-generate)" value={formData.admissionNumber} onChange={handleInputChange} style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px', backgroundColor: '#f9f9f9' }} />
                            <small style={{ color: '#888' }}>If left blank, system will assign SCH-YEAR-XXXX</small>
                        </div>

                        {/* 2. Academic Placement */}
                        <div style={{ gridColumn: 'span 2', marginTop: '10px' }}>
                            <h4 style={{ color: '#666', marginBottom: '10px' }}>Placement</h4>
                        </div>

                        <select name="classId" required value={formData.classId} onChange={handleInputChange} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}>
                            <option value="">-- Select Class * --</option>
                            {getAllClasses().map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>

                        <select name="armId" value={formData.armId} onChange={handleInputChange} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}>
                            <option value="">-- Select Arm (Optional) --</option>
                            {getArmsForSelectedClass().map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                        </select>

                        <select name="sessionId" required value={formData.sessionId} onChange={handleInputChange} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}>
                            <option value="">-- Admission Session * --</option>
                            {sessions.map(s => <option key={s.id} value={s.id}>{s.name} {s.is_current ? '(Current)' : ''}</option>)}
                        </select>

                        {/* 3. Parent / Contact */}
                        <div style={{ gridColumn: 'span 2', marginTop: '10px' }}>
                            <h4 style={{ color: '#666', marginBottom: '10px' }}>Parent / Guardian</h4>
                        </div>

                        <input name="parentName" placeholder="Parent Name" value={formData.parentName} onChange={handleInputChange} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
                        <input name="parentPhone" placeholder="Phone Number" value={formData.parentPhone} onChange={handleInputChange} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
                        <input name="parentEmail" placeholder="Email Address" value={formData.parentEmail} onChange={handleInputChange} style={{ gridColumn: 'span 2', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
                        <textarea name="address" placeholder="Home Address" value={formData.address} onChange={handleInputChange} style={{ gridColumn: 'span 2', padding: '10px', border: '1px solid #ddd', borderRadius: '4px', minHeight: '60px' }} />

                        {/* Submit */}
                        <div style={{ gridColumn: 'span 2', marginTop: '20px' }}>
                            <button type="submit" style={{ width: '100%', padding: '15px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', fontSize: '16px', cursor: 'pointer' }}>
                                ✅ Complete Admission
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* MODE 2: LIST */}
            {view === 'list' && (
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                    {loading ? <p>Loading...</p> : (
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left', backgroundColor: '#f8f9fa' }}>
                                    <th style={{ padding: '12px' }}>Adm No.</th>
                                    <th style={{ padding: '12px' }}>Full Name</th>
                                    <th style={{ padding: '12px' }}>Class</th>
                                    <th style={{ padding: '12px' }}>Gender</th>
                                    <th style={{ padding: '12px' }}>Parent Info</th>
                                    <th style={{ padding: '12px' }}>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.map(s => (
                                    <tr key={s.id} style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '12px', fontWeight: 'bold', color: '#007BFF' }}>{s.admission_number}</td>
                                        <td style={{ padding: '12px' }}>
                                            {s.last_name}, {s.first_name} {s.other_names}
                                        </td>
                                        <td style={{ padding: '12px' }}>
                                            <span style={{ backgroundColor: '#e2e6ea', padding: '2px 8px', borderRadius: '10px', fontSize: '12px' }}>
                                                {s.Class?.name || 'N/A'} {s.Arm?.name ? `(${s.Arm.name})` : ''}
                                            </span>
                                        </td>
                                        <td style={{ padding: '12px' }}>{s.gender}</td>
                                        <td style={{ padding: '12px', fontSize: '13px' }}>
                                            {s.parent_name}<br/>
                                            <span style={{ color: '#888' }}>{s.parent_phone}</span>
                                        </td>
                                        <td style={{ padding: '12px' }}>
                                            <span style={{ 
                                                color: s.status === 'active' ? 'green' : 'red',
                                                fontWeight: 'bold', fontSize: '12px'
                                            }}>
                                                {s.status.toUpperCase()}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {students.length === 0 && (
                                    <tr>
                                        <td colSpan="6" style={{ padding: '30px', textAlign: 'center', color: '#aaa' }}>
                                            No students found. Click "Admit Student" to add one.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            )}
        </div>
    );
};

export default Students;