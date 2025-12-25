// frontend/src/pages/AssessmentSetup.jsx
// FULL FILE CONTENT
import React, { useEffect, useState } from 'react';
import api from '../services/api';

const AssessmentSetup = () => {
    const [sections, setSections] = useState([]);
    const [selectedSection, setSelectedSection] = useState('');
    const [loading, setLoading] = useState(false);

    // CONFIG STATE
    const [components, setComponents] = useState([{ name: 'CA', max: 40 }, { name: 'Exam', max: 60 }]);
    const [totalMax, setTotalMax] = useState(100);
    
    // GRADING STATE (Fixed: matches DB columns min_score/max_score)
    const [grades, setGrades] = useState([
        { grade: 'A', min_score: 70, max_score: 100, remark: 'Excellent' },
        { grade: 'B', min_score: 60, max_score: 69, remark: 'Very Good' },
        { grade: 'C', min_score: 50, max_score: 59, remark: 'Good' },
        { grade: 'D', min_score: 45, max_score: 49, remark: 'Fair' },
        { grade: 'F', min_score: 0, max_score: 44, remark: 'Fail' }
    ]);

    // BEHAVIOUR STATE
    const [traits, setTraits] = useState(['Punctuality', 'Neatness', 'Politeness']);

    useEffect(() => {
        fetchSections();
    }, []);

    const fetchSections = async () => {
        try {
            const res = await api.get('/structure');
            setSections(res.data.sections);
        } catch (e) { console.error(e); }
    };

    const loadConfig = async (sectionId) => {
        if (!sectionId) return;
        setLoading(true);
        try {
            const [confRes, gradeRes, behRes] = await Promise.all([
                api.get(`/assessment/config/${sectionId}`),
                api.get(`/assessment/grades/${sectionId}`),
                api.get(`/assessment/behaviour/${sectionId}`)
            ]);

            if (confRes.data && confRes.data.components) {
                setComponents(confRes.data.components);
                setTotalMax(confRes.data.total_max_score);
            }
            if (gradeRes.data.length > 0) setGrades(gradeRes.data);
            if (behRes.data.length > 0) setTraits(behRes.data.map(t => t.name));
            
        } catch (e) { console.error(e); }
        setLoading(false);
    };

    // --- HANDLERS ---
    const handleSectionChange = (e) => {
        const id = e.target.value;
        setSelectedSection(id);
        loadConfig(id);
    };

    const saveAll = async () => {
        if (!selectedSection) return alert("Select a Section first");
        
        // Validate Total
        const sum = components.reduce((a, b) => a + parseFloat(b.max || 0), 0);
        if (sum !== parseFloat(totalMax)) return alert(`Components sum (${sum}) must match Total Max (${totalMax})`);

        try {
            // Send requests
            await Promise.all([
                api.post('/assessment/config', { sectionId: selectedSection, components, totalMax }),
                api.post('/assessment/grades', { sectionId: selectedSection, grades }), // grades now has correct keys
                api.post('/assessment/behaviour', { sectionId: selectedSection, traits })
            ]);
            alert('Configuration Saved Successfully!');
        } catch (e) { 
            console.error("Save Error:", e);
            let msg = "Unknown Error";
            if (e.response) {
                if (e.response.data && e.response.data.error) {
                    msg = e.response.data.error; 
                } else {
                    msg = `Server Error (${e.response.status}): Check Backend Logs`;
                }
            } else {
                msg = e.message;
            }
            alert('Save Failed: ' + msg); 
        }
    };

    // --- DYNAMIC COMPONENT HELPERS ---
    const updateComponent = (idx, field, val) => {
        const newC = [...components];
        newC[idx][field] = val;
        setComponents(newC);
    };
    const addComponent = () => setComponents([...components, { name: 'New', max: 0 }]);
    const removeComponent = (idx) => setComponents(components.filter((_, i) => i !== idx));

    return (
        <div style={{ maxWidth: '800px', margin: '0 auto', paddingBottom: '50px' }}>
            <h2>🛠️ Assessment & Grading Setup</h2>
            <p>Define how marks are calculated for each section (e.g., Nursery vs Secondary).</p>

            <div style={{ marginBottom: '20px' }}>
                <label><strong>Select Section to Configure:</strong></label>
                <select value={selectedSection} onChange={handleSectionChange} style={{ marginLeft: '10px', padding: '5px' }}>
                    <option value="">-- Select Section --</option>
                    {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
            </div>

            {selectedSection && (
                <div>
                    {/* 1. MARKING SCHEME */}
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
                        <h4>1. Marking Scheme (Components)</h4>
                        {components.map((c, idx) => (
                            <div key={idx} style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                                <input value={c.name} onChange={e => updateComponent(idx, 'name', e.target.value)} placeholder="Name (e.g. CA)" />
                                <input type="number" value={c.max} onChange={e => updateComponent(idx, 'max', e.target.value)} placeholder="Max Score" style={{ width: '80px' }} />
                                <button onClick={() => removeComponent(idx)} style={{ color: 'red', cursor: 'pointer' }}>×</button>
                            </div>
                        ))}
                        <button onClick={addComponent}>+ Add Component</button>
                        <div style={{ marginTop: '10px', fontWeight: 'bold' }}>
                            Target Total: <input type="number" value={totalMax} onChange={e => setTotalMax(e.target.value)} style={{ width: '60px' }} />
                        </div>
                    </div>

                    {/* 2. GRADING SCALE */}
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
                        <h4>2. Grading Scale</h4>
                        <table style={{ width: '100%' }}>
                            <thead>
                                <tr style={{textAlign: 'left'}}>
                                    <th>Grade</th>
                                    <th>Min Score</th>
                                    <th>Max Score</th>
                                    <th>Remark</th>
                                </tr>
                            </thead>
                            <tbody>
                                {grades.map((g, idx) => (
                                    <tr key={idx}>
                                        <td>
                                            <input 
                                                value={g.grade} 
                                                onChange={e => {const n=[...grades]; n[idx].grade=e.target.value; setGrades(n)}} 
                                                style={{ width: '50px' }}
                                            />
                                        </td>
                                        <td>
                                            <input 
                                                type="number" 
                                                value={g.min_score} 
                                                onChange={e => {const n=[...grades]; n[idx].min_score=e.target.value; setGrades(n)}} 
                                                style={{ width: '60px' }}
                                            />
                                        </td>
                                        <td>
                                            <input 
                                                type="number" 
                                                value={g.max_score} 
                                                onChange={e => {const n=[...grades]; n[idx].max_score=e.target.value; setGrades(n)}} 
                                                style={{ width: '60px' }}
                                            />
                                        </td>
                                        <td>
                                            <input 
                                                value={g.remark} 
                                                onChange={e => {const n=[...grades]; n[idx].remark=e.target.value; setGrades(n)}}
                                                style={{ width: '100%' }}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* 3. BEHAVIOUR TRAITS */}
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
                        <h4>3. Behaviour Traits</h4>
                        <p style={{fontSize: '12px', color: '#666'}}>Enter comma separated values or add one by one.</p>
                        {traits.map((t, idx) => (
                            <div key={idx} style={{ marginBottom: '5px', display: 'flex', gap: '10px' }}>
                                <input 
                                    value={t} 
                                    onChange={e => {const n=[...traits]; n[idx]=e.target.value; setTraits(n)}} 
                                    style={{ width: '200px' }}
                                />
                                <button onClick={() => setTraits(traits.filter((_, i) => i !== idx))} style={{ color: 'red', cursor: 'pointer' }}>×</button>
                            </div>
                        ))}
                        <button onClick={() => setTraits([...traits, 'New Trait'])}>+ Add Trait</button>
                    </div>

                    <button onClick={saveAll} style={{ width: '100%', padding: '15px', backgroundColor: '#28a745', color: 'white', border: 'none', fontSize: '16px', cursor: 'pointer', borderRadius: '4px' }}>
                        💾 Save Configuration for {sections.find(s => s.id == selectedSection)?.name}
                    </button>
                </div>
            )}
        </div>
    );
};

export default AssessmentSetup;