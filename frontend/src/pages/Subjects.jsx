// frontend/src/pages/Subjects.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Subjects = () => {
    // Data States
    const [subjects, setSubjects] = useState([]);
    const [structure, setStructure] = useState({ sections: [], orphanClasses: [] });
    const [assignments, setAssignments] = useState([]); // List of ClassSubject links
    const [staffList, setStaffList] = useState([]); // For teacher dropdown

    // UI States
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('pool'); // 'pool', 'assign', 'teachers'
    
    // Form States
    const [newSubject, setNewSubject] = useState({ name: '', code: '', department: 'General', isCore: true });
    const [editSubject, setEditSubject] = useState(null);

    // Assignment States
    const [selectedSubjectId, setSelectedSubjectId] = useState('');
    const [selectedClassIds, setSelectedClassIds] = useState([]); 

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [subjRes, structRes, assignRes, staffRes] = await Promise.all([
                api.get('/subjects'),
                api.get('/structure'),
                api.get('/subjects/assignments'),
                api.get('/staff')
            ]);
            setSubjects(subjRes.data);
            setStructure(structRes.data);
            setAssignments(assignRes.data);
            setStaffList(staffRes.data);
        } catch (error) { console.error(error); }
        setLoading(false);
    };

    // --- CRUD ---

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await api.post('/subjects', newSubject);
            setNewSubject({ name: '', code: '', department: 'General', isCore: true });
            fetchData();
            alert('Subject Created Successfully');
        } catch (error) { 
            alert('Create Failed: ' + (error.response?.data?.error || error.message)); 
        }
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/subjects/${editSubject.id}`, editSubject);
            setEditSubject(null);
            fetchData();
        } catch (error) { 
            alert('Update Failed: ' + (error.response?.data?.error || error.message));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this subject?')) return;
        try {
            await api.delete(`/subjects/${id}`);
            fetchData();
        } catch (error) { 
            alert('Delete Failed: ' + (error.response?.data?.error || error.message));
        }
    };

    // --- ASSIGNMENT LOGIC ---

    const handleSubjectSelect = (subjId) => {
        setSelectedSubjectId(subjId);
        // Find existing assignments for this subject
        const linkedClasses = assignments
            .filter(a => a.subject_id === parseInt(subjId))
            .map(a => a.class_level_id);
        setSelectedClassIds(linkedClasses);
    };

    const toggleClass = (classId) => {
        if (selectedClassIds.includes(classId)) {
            setSelectedClassIds(selectedClassIds.filter(id => id !== classId));
        } else {
            setSelectedClassIds([...selectedClassIds, classId]);
        }
    };

    const saveAssignments = async () => {
        if (!selectedSubjectId) return;
        try {
            await api.post('/subjects/assign', {
                subjectId: selectedSubjectId,
                classIds: selectedClassIds
            });
            fetchData(); 
            alert('Classes Assigned Successfully!');
        } catch (error) { 
            alert('Assignment Failed: ' + (error.response?.data?.error || error.message));
        }
    };

    // --- TEACHER ALLOCATION ---
    
    const handleAssignTeacher = async (classSubjectId, teacherId) => {
        try {
            await api.post('/subjects/assign-teacher', { classSubjectId, teacherId });
            fetchData(); // Refresh list to show new teacher
        } catch (error) {
            alert('Failed to assign teacher');
        }
    };

    // --- RENDER HELPERS ---

    const allClasses = [
        ...structure.sections.flatMap(s => s.ClassLevels),
        ...structure.orphanClasses
    ];

    return (
        <div>
            <h2>📚 Subject Management</h2>
            
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <button 
                    onClick={() => setActiveTab('pool')}
                    style={{ padding: '10px 20px', backgroundColor: activeTab === 'pool' ? '#007BFF' : '#ddd', color: activeTab === 'pool' ? 'white' : 'black', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                    1. Subject Pool
                </button>
                <button 
                    onClick={() => setActiveTab('assign')}
                    style={{ padding: '10px 20px', backgroundColor: activeTab === 'assign' ? '#007BFF' : '#ddd', color: activeTab === 'assign' ? 'white' : 'black', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                    2. Class Assignments
                </button>
                <button 
                    onClick={() => setActiveTab('teachers')}
                    style={{ padding: '10px 20px', backgroundColor: activeTab === 'teachers' ? '#007BFF' : '#ddd', color: activeTab === 'teachers' ? 'white' : 'black', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                    3. Teacher Allocation
                </button>
            </div>

            {/* TAB 1: POOL */}
            {activeTab === 'pool' && (
                <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                    {/* Create Form */}
                    <div style={{ flex: 1, minWidth: '300px', backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <h4>Add New Subject</h4>
                        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <input placeholder="Name (e.g. Mathematics)" required value={newSubject.name} onChange={e => setNewSubject({...newSubject, name: e.target.value})} style={{ padding: '8px', border: '1px solid #ddd' }} />
                            <input placeholder="Code (e.g. MTH)" required value={newSubject.code} onChange={e => setNewSubject({...newSubject, code: e.target.value})} style={{ padding: '8px', border: '1px solid #ddd' }} />
                            <select value={newSubject.department} onChange={e => setNewSubject({...newSubject, department: e.target.value})} style={{ padding: '8px', border: '1px solid #ddd' }}>
                                <option value="General">General</option>
                                <option value="Science">Science</option>
                                <option value="Arts">Arts</option>
                                <option value="Commercial">Commercial</option>
                            </select>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                <input type="checkbox" checked={newSubject.isCore} onChange={e => setNewSubject({...newSubject, isCore: e.target.checked})} />
                                Core Subject?
                            </label>
                            <button type="submit" style={{ padding: '10px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px' }}>Create Subject</button>
                        </form>
                    </div>

                    {/* List */}
                    <div style={{ flex: 2, minWidth: '300px' }}>
                        {subjects.map(sub => (
                            <div key={sub.id} style={{ backgroundColor: 'white', padding: '15px', marginBottom: '10px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                {editSubject && editSubject.id === sub.id ? (
                                    <form onSubmit={handleUpdate} style={{ display: 'flex', gap: '10px', flex: 1 }}>
                                        <input value={editSubject.name} onChange={e => setEditSubject({...editSubject, name: e.target.value})} />
                                        <input value={editSubject.code} onChange={e => setEditSubject({...editSubject, code: e.target.value})} style={{ width: '60px' }} />
                                        <button type="submit">💾</button>
                                        <button type="button" onClick={() => setEditSubject(null)}>❌</button>
                                    </form>
                                ) : (
                                    <>
                                        <div>
                                            <strong>{sub.name}</strong> <span style={{ color: '#666', fontSize: '12px' }}>({sub.code})</span>
                                            <br/>
                                            <span style={{ fontSize: '11px', backgroundColor: '#eee', padding: '2px 5px', borderRadius: '3px' }}>{sub.department}</span>
                                            {sub.is_core && <span style={{ fontSize: '11px', backgroundColor: '#d1ecf1', color: '#0c5460', padding: '2px 5px', borderRadius: '3px', marginLeft: '5px' }}>Core</span>}
                                        </div>
                                        <div>
                                            <button onClick={() => setEditSubject(sub)} style={{ marginRight: '10px', border: 'none', background: 'none', cursor: 'pointer' }}>✏️</button>
                                            <button onClick={() => handleDelete(sub.id)} style={{ color: 'red', border: 'none', background: 'none', cursor: 'pointer' }}>🗑️</button>
                                        </div>
                                    </>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* TAB 2: ASSIGN */}
            {activeTab === 'assign' && (
                <div style={{ display: 'flex', gap: '20px' }}>
                    
                    {/* Step 1: Select Subject */}
                    <div style={{ flex: 1, backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <h4>1. Select Subject</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                            {subjects.map(sub => (
                                <button 
                                    key={sub.id} 
                                    onClick={() => handleSubjectSelect(sub.id)}
                                    style={{ 
                                        padding: '10px', textAlign: 'left', border: '1px solid #eee', borderRadius: '4px', cursor: 'pointer',
                                        backgroundColor: selectedSubjectId === sub.id ? '#e3f2fd' : 'white',
                                        borderColor: selectedSubjectId === sub.id ? '#2196f3' : '#eee'
                                    }}
                                >
                                    {sub.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Step 2: Check Classes */}
                    <div style={{ flex: 2, backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h4>2. Assign to Classes</h4>
                            {selectedSubjectId && (
                                <button onClick={saveAssignments} style={{ padding: '8px 20px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px' }}>
                                    Save Changes
                                </button>
                            )}
                        </div>

                        {!selectedSubjectId ? <p style={{ color: '#aaa' }}>Please select a subject from the left list.</p> : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px', marginTop: '15px' }}>
                                {allClasses.map(cls => (
                                    <label key={cls.id} style={{ 
                                        display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', 
                                        border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer',
                                        backgroundColor: selectedClassIds.includes(cls.id) ? '#d4edda' : 'white'
                                    }}>
                                        <input 
                                            type="checkbox" 
                                            checked={selectedClassIds.includes(cls.id)}
                                            onChange={() => toggleClass(cls.id)}
                                        />
                                        {cls.name}
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>

                </div>
            )}

            {/* TAB 3: TEACHER ALLOCATION */}
            {activeTab === 'teachers' && (
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
                    <h4>Assign Teachers to Subjects</h4>
                    <p style={{ color: '#666', marginBottom: '20px' }}>Select who teaches what for each class.</p>
                    
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f8f9fa', textAlign: 'left', borderBottom: '2px solid #eee' }}>
                                <th style={{ padding: '10px' }}>Class</th>
                                <th style={{ padding: '10px' }}>Subject</th>
                                <th style={{ padding: '10px' }}>Assigned Teacher</th>
                            </tr>
                        </thead>
                        <tbody>
                            {assignments.sort((a,b) => a.ClassLevel?.name.localeCompare(b.ClassLevel?.name)).map(link => (
                                <tr key={link.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '10px', fontWeight: 'bold' }}>{link.ClassLevel?.name}</td>
                                    <td style={{ padding: '10px' }}>{link.Subject?.name} <span style={{ color: '#888', fontSize: '12px' }}>({link.Subject?.code})</span></td>
                                    <td style={{ padding: '10px' }}>
                                        <select 
                                            value={link.teacher_id || ''} 
                                            onChange={(e) => handleAssignTeacher(link.id, e.target.value)}
                                            style={{ padding: '5px', borderRadius: '4px', border: '1px solid #ccc', minWidth: '200px' }}
                                        >
                                            <option value="">-- No Teacher --</option>
                                            {staffList.map(staff => (
                                                <option key={staff.id} value={staff.id}>{staff.username}</option>
                                            ))}
                                        </select>
                                    </td>
                                </tr>
                            ))}
                            {assignments.length === 0 && <tr><td colSpan="3" style={{ padding: '20px', textAlign: 'center' }}>No subjects assigned to classes yet.</td></tr>}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default Subjects;