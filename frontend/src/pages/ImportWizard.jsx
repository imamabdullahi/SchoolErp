// frontend/src/pages/ImportWizard.jsx
// FULL FILE CONTENT

import React, { useState } from 'react';
import Papa from 'papaparse';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

const ImportWizard = () => {
    const [fileData, setFileData] = useState([]);
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(1); // 1=Upload, 2=Review
    const navigate = useNavigate();

    // 1. Handle File Selection and Parsing
    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        Papa.parse(file, {
            header: true, // Expects headers like first_name, last_name
            skipEmptyLines: true,
            complete: (results) => {
                setFileData(results.data);
                validateOnServer(results.data);
            }
        });
    };

    // 2. Send to Server for "Dry Run"
    const validateOnServer = async (data) => {
        setLoading(true);
        try {
            const response = await api.post('/students/bulk', {
                students: data,
                dryRun: true // Tell server: "Don't save yet, just check"
            });
            setReport(response.data.report);
            setStep(2);
        } catch (error) {
            alert('Validation Error: ' + error.message);
        }
        setLoading(false);
    };

    // 3. Commit (Save for Real)
    const handleCommit = async () => {
        setLoading(true);
        try {
            await api.post('/students/bulk', {
                students: fileData,
                dryRun: false // Tell server: "Save it now!"
            });
            alert('Import Successful!');
            navigate('/dashboard/students');
        } catch (error) {
            alert('Save Failed: ' + error.message);
        }
        setLoading(false);
    };

    return (
        <div style={{ maxWidth: '800px' }}>
            <h2>Import Wizard (Bulk Upload)</h2>
            <p style={{ color: 'gray' }}>
                Upload a CSV with headers: <strong>admission_number, first_name, last_name</strong>
            </p>

            {/* STEP 1: Upload */}
            {step === 1 && (
                <div style={{ padding: '20px', border: '2px dashed #ccc', textAlign: 'center' }}>
                    <input type="file" accept=".csv" onChange={handleFileUpload} />
                    {loading && <p>Analyzing file...</p>}
                </div>
            )}

            {/* STEP 2: Review Report */}
            {step === 2 && report && (
                <div>
                    <div style={{ display: 'flex', gap: '20px', margin: '20px 0' }}>
                        <div style={{ padding: '15px', backgroundColor: '#d4edda', flex: 1 }}>
                            <h4>Valid Rows: {report.validCount}</h4>
                        </div>
                        <div style={{ padding: '15px', backgroundColor: '#f8d7da', flex: 1 }}>
                            <h4>Errors: {report.invalidCount}</h4>
                        </div>
                    </div>

                    {/* Error List */}
                    {report.errors.length > 0 && (
                        <div style={{ marginBottom: '20px' }}>
                            <h4>Issues Found:</h4>
                            <ul style={{ color: '#721c24' }}>
                                {report.errors.map((err, idx) => (
                                    <li key={idx}>
                                        <strong>Row {err.rowIndex}:</strong> {err.errors.join(', ')}
                                    </li>
                                ))}
                            </ul>
                            <p style={{ fontWeight: 'bold' }}>Please fix the CSV and re-upload.</p>
                            <button onClick={() => setStep(1)} style={{ padding: '10px' }}>Try Again</button>
                        </div>
                    )}

                    {/* Success Button */}
                    {report.invalidCount === 0 && (
                        <div>
                            <p style={{ color: 'green' }}>All checks passed!</p>
                            <button 
                                onClick={handleCommit} 
                                disabled={loading}
                                style={{ padding: '15px 30px', backgroundColor: '#28a745', color: 'white', border: 'none', cursor: 'pointer' }}
                            >
                                {loading ? 'Saving...' : 'Confirm & Save Data'}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ImportWizard;