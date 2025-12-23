// frontend/src/pages/Structure.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Structure = () => {
    const [hierarchy, setHierarchy] = useState({ sections: [], orphanClasses: [] });
    const [loading, setLoading] = useState(true);

    // Form States
    const [newSection, setNewSection] = useState('');
    const [newClass, setNewClass] = useState({ name: '', sectionId: '' });
    const [newArm, setNewArm] = useState({ name: '', classId: '' });

    // Editing State
    const [editingItem, setEditingItem] = useState(null);

    useEffect(() => {
        fetchStructure();
    }, []);

    const fetchStructure = async () => {
        try {
            const res = await api.get('/structure');
            setHierarchy(res.data);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    // --- HELPER: Fix URL Pluralization ---
    const getEndpoint = (type) => {
        if (type === 'class') return 'classes'; // Fixes the "classs" bug
        return type + 's'; // sections, arms
    };

    // --- CREATE HANDLERS ---
    const handleCreateSection = async (e) => {
        e.preventDefault();
        try {
            await api.post('/sections', { name: newSection });
            setNewSection('');
            fetchStructure();
        } catch (error) { alert('Failed to create section'); }
    };

    const handleCreateClass = async (e) => {
        e.preventDefault();
        try {
            await api.post('/classes', newClass);
            setNewClass({ name: '', sectionId: '' });
            fetchStructure();
        } catch (error) { alert('Failed to create class'); }
    };

    const handleCreateArm = async (e) => {
        e.preventDefault();
        try {
            await api.post('/arms', { name: newArm.name, classLevelId: newArm.classId });
            setNewArm({ name: '', classId: '' });
            fetchStructure();
        } catch (error) { alert('Failed to create arm'); }
    };

    // --- UPDATE HANDLERS ---
    const startEditing = (type, id, currentName) => {
        setEditingItem({ type, id, name: currentName });
    };

    const saveEdit = async () => {
        if (!editingItem) return;
        try {
            const endpoint = getEndpoint(editingItem.type);
            await api.put(`/${endpoint}/${editingItem.id}`, { name: editingItem.name });
            setEditingItem(null);
            fetchStructure();
        } catch (error) {
            alert('Update Failed: ' + (error.response?.data?.error || error.message));
        }
    };

    const cancelEdit = () => {
        setEditingItem(null);
    };

    // --- DELETE HANDLERS ---
    const handleDelete = async (type, id) => {
        if (!window.confirm(`Are you sure you want to delete this ${type}?`)) return;
        try {
            const endpoint = getEndpoint(type);
            await api.delete(`/${endpoint}/${id}`);
            fetchStructure();
        } catch (error) {
            alert('Delete Failed: ' + (error.response?.data?.error || error.message));
        }
    };

    return (
        <div>
            <h2>🏗️ School Structure</h2>
            <p>Define Sections (e.g. Primary), Classes (e.g. Grade 1), and Arms (e.g. Blue).</p>

            {/* FORMS CONTAINER */}
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '30px' }}>
                
                {/* 1. Add Section */}
                <div style={{ flex: 1, backgroundColor: 'white', padding: '15px', borderRadius: '8px', minWidth: '250px' }}>
                    <h4>1. Add Section</h4>
                    <form onSubmit={handleCreateSection} style={{ display: 'flex', gap: '10px' }}>
                        <input 
                            placeholder="e.g. Junior Secondary" required 
                            value={newSection} onChange={e => setNewSection(e.target.value)}
                            style={{ flex: 1, padding: '8px', border: '1px solid #ddd' }}
                        />
                        <button type="submit" style={{ backgroundColor: '#28a745', color: 'white', border: 'none', padding: '8px' }}>Add</button>
                    </form>
                </div>

                {/* 2. Add Class */}
                <div style={{ flex: 1, backgroundColor: 'white', padding: '15px', borderRadius: '8px', minWidth: '250px' }}>
                    <h4>2. Add Class Level</h4>
                    <form onSubmit={handleCreateClass} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <select 
                            value={newClass.sectionId} onChange={e => setNewClass({...newClass, sectionId: e.target.value})}
                            style={{ padding: '8px', border: '1px solid #ddd' }}
                        >
                            <option value="">-- No Section (Global) --</option>
                            {hierarchy.sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <input 
                                placeholder="e.g. JSS 1" required 
                                value={newClass.name} onChange={e => setNewClass({...newClass, name: e.target.value})}
                                style={{ flex: 1, padding: '8px', border: '1px solid #ddd' }}
                            />
                            <button type="submit" style={{ backgroundColor: '#007BFF', color: 'white', border: 'none', padding: '8px' }}>Add</button>
                        </div>
                    </form>
                </div>

                {/* 3. Add Arm */}
                <div style={{ flex: 1, backgroundColor: 'white', padding: '15px', borderRadius: '8px', minWidth: '250px' }}>
                    <h4>3. Add Class Arm</h4>
                    <form onSubmit={handleCreateArm} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <select 
                            required value={newArm.classId} onChange={e => setNewArm({...newArm, classId: e.target.value})}
                            style={{ padding: '8px', border: '1px solid #ddd' }}
                        >
                            <option value="">-- Select Class --</option>
                            {hierarchy.sections.map(s => (
                                s.ClassLevels.map(c => <option key={c.id} value={c.id}>{s.name} - {c.name}</option>)
                            ))}
                            {hierarchy.orphanClasses.map(c => <option key={c.id} value={c.id}>Global - {c.name}</option>)}
                        </select>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <input 
                                placeholder="e.g. Gold" required 
                                value={newArm.name} onChange={e => setNewArm({...newArm, name: e.target.value})}
                                style={{ flex: 1, padding: '8px', border: '1px solid #ddd' }}
                            />
                            <button type="submit" style={{ backgroundColor: '#17a2b8', color: 'white', border: 'none', padding: '8px' }}>Add</button>
                        </div>
                    </form>
                </div>
            </div>

            {/* VISUAL TREE */}
            <h3>Current Structure</h3>
            {loading ? <p>Loading...</p> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    
                    {/* SECTIONS */}
                    {hierarchy.sections.map(section => (
                        <div key={section.id} style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', borderLeft: '5px solid #007BFF' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                
                                {editingItem?.type === 'section' && editingItem.id === section.id ? (
                                    <div style={{ display: 'flex', gap: '5px' }}>
                                        <input value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} />
                                        <button onClick={saveEdit}>💾</button>
                                        <button onClick={cancelEdit}>❌</button>
                                    </div>
                                ) : (
                                    <h4 style={{ margin: 0, color: '#007BFF' }}>
                                        📁 {section.name} 
                                        <button onClick={() => startEditing('section', section.id, section.name)} style={{ marginLeft: '10px', border: 'none', background: 'none', cursor: 'pointer' }}>✏️</button>
                                    </h4>
                                )}

                                <button onClick={() => handleDelete('section', section.id)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>🗑️</button>
                            </div>
                            
                            <div style={{ marginLeft: '20px', marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {section.ClassLevels.map(cls => (
                                    <div key={cls.id} style={{ padding: '10px', border: '1px solid #eee', borderRadius: '4px', backgroundColor: '#f9f9f9' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            
                                            {editingItem?.type === 'class' && editingItem.id === cls.id ? (
                                                <div style={{ display: 'flex', gap: '5px' }}>
                                                    <input value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} />
                                                    <button onClick={saveEdit}>💾</button>
                                                    <button onClick={cancelEdit}>❌</button>
                                                </div>
                                            ) : (
                                                <div>
                                                    <strong>🎓 {cls.name}</strong>
                                                    <button onClick={() => startEditing('class', cls.id, cls.name)} style={{ marginLeft: '5px', border: 'none', background: 'none', cursor: 'pointer', fontSize: '12px' }}>✏️</button>
                                                </div>
                                            )}

                                            <button onClick={() => handleDelete('class', cls.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px' }}>🗑️</button>
                                        </div>
                                        
                                        <div style={{ marginTop: '5px', display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                                            {cls.ClassArms.map(arm => (
                                                <div key={arm.id} style={{ fontSize: '12px', backgroundColor: '#ddd', padding: '2px 8px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    
                                                    {editingItem?.type === 'arm' && editingItem.id === arm.id ? (
                                                        <div style={{ display: 'flex', gap: '2px' }}>
                                                            <input value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} style={{ width: '50px' }} />
                                                            <span onClick={saveEdit} style={{ cursor: 'pointer' }}>💾</span>
                                                            <span onClick={cancelEdit} style={{ cursor: 'pointer' }}>❌</span>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            {arm.name}
                                                            <span onClick={() => startEditing('arm', arm.id, arm.name)} style={{ cursor: 'pointer', marginLeft: '5px' }}>✏️</span>
                                                            <span onClick={() => handleDelete('arm', arm.id)} style={{ cursor: 'pointer', color: '#dc3545', fontWeight: 'bold' }}>×</span>
                                                        </>
                                                    )}

                                                </div>
                                            ))}
                                            {cls.ClassArms.length === 0 && <span style={{ fontSize: '12px', color: '#aaa' }}>No Arms</span>}
                                        </div>
                                    </div>
                                ))}
                                {section.ClassLevels.length === 0 && <span style={{ color: '#aaa', fontStyle: 'italic' }}>No classes in this section.</span>}
                            </div>
                        </div>
                    ))}

                    {/* ORPHANS (UNCATEGORIZED) */}
                    {hierarchy.orphanClasses.length > 0 && (
                        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', borderLeft: '5px solid #6c757d' }}>
                            <h4 style={{ margin: 0, color: '#6c757d' }}>📂 Uncategorized Classes</h4>
                            <div style={{ marginLeft: '20px', marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {hierarchy.orphanClasses.map(cls => (
                                    <div key={cls.id} style={{ padding: '10px', border: '1px solid #eee', borderRadius: '4px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            
                                            {editingItem?.type === 'class' && editingItem.id === cls.id ? (
                                                <div style={{ display: 'flex', gap: '5px' }}>
                                                    <input value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} />
                                                    <button onClick={saveEdit}>💾</button>
                                                    <button onClick={cancelEdit}>❌</button>
                                                </div>
                                            ) : (
                                                <div>
                                                    <strong>🎓 {cls.name}</strong>
                                                    <button onClick={() => startEditing('class', cls.id, cls.name)} style={{ marginLeft: '5px', border: 'none', background: 'none', cursor: 'pointer', fontSize: '12px' }}>✏️</button>
                                                </div>
                                            )}

                                            <button onClick={() => handleDelete('class', cls.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px' }}>🗑️</button>
                                        </div>
                                        <div style={{ marginTop: '5px', display: 'flex', gap: '5px' }}>
                                            {cls.ClassArms.map(arm => (
                                                <div key={arm.id} style={{ fontSize: '12px', backgroundColor: '#ddd', padding: '2px 8px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    {editingItem?.type === 'arm' && editingItem.id === arm.id ? (
                                                        <div style={{ display: 'flex', gap: '2px' }}>
                                                            <input value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} style={{ width: '50px' }} />
                                                            <span onClick={saveEdit} style={{ cursor: 'pointer' }}>💾</span>
                                                            <span onClick={cancelEdit} style={{ cursor: 'pointer' }}>❌</span>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            {arm.name}
                                                            <span onClick={() => startEditing('arm', arm.id, arm.name)} style={{ cursor: 'pointer', marginLeft: '5px' }}>✏️</span>
                                                            <span onClick={() => handleDelete('arm', arm.id)} style={{ cursor: 'pointer', color: '#dc3545', fontWeight: 'bold' }}>×</span>
                                                        </>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Structure;