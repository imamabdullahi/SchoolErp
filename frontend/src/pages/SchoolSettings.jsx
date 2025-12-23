// frontend/src/pages/SchoolSettings.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import api from '../services/api';

const SchoolSettings = () => {
    const [profile, setProfile] = useState({ name: '', address: '', email: '', phone: '' });
    const [logoFile, setLogoFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await api.get('/platform/my-profile');
            setProfile({
                name: res.data.name,
                address: res.data.address || '',
                email: res.data.contact_email,
                phone: res.data.contact_phone || '',
                logo_url: res.data.logo_url
            });
        } catch (error) {
            console.error(error);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        setLogoFile(file);
        setPreview(URL.createObjectURL(file));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setLoading(true);
        
        const formData = new FormData();
        formData.append('name', profile.name);
        formData.append('address', profile.address);
        formData.append('email', profile.email);
        formData.append('phone', profile.phone);
        if (logoFile) {
            formData.append('logo', logoFile);
        }

        try {
            // Note: We use 'api' instance but need to override content-type for multipart
            await api.post('/platform/update-profile', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            alert('School Profile Updated!');
            fetchProfile();
        } catch (error) {
            alert('Update Failed');
        }
        setLoading(false);
    };

    return (
        <div style={{ display: 'flex', gap: '30px' }}>
            {/* Form */}
            <div style={{ flex: 2, backgroundColor: 'white', padding: '20px', borderRadius: '5px' }}>
                <h3>🏫 School Configuration</h3>
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <label>School Name:</label>
                    <input value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})} required style={{ padding: '8px' }} />

                    <label>Official Address:</label>
                    <textarea value={profile.address} onChange={e => setProfile({...profile, address: e.target.value})} rows="3" style={{ padding: '8px' }} />

                    <label>Contact Email:</label>
                    <input value={profile.email} onChange={e => setProfile({...profile, email: e.target.value})} type="email" required style={{ padding: '8px' }} />

                    <label>Contact Phone:</label>
                    <input value={profile.phone} onChange={e => setProfile({...profile, phone: e.target.value})} style={{ padding: '8px' }} />

                    <label>School Logo:</label>
                    <input type="file" accept="image/*" onChange={handleFileChange} />

                    <button disabled={loading} type="submit" style={{ padding: '12px', backgroundColor: '#007BFF', color: 'white', border: 'none', cursor: 'pointer' }}>
                        {loading ? 'Saving...' : 'Save Configuration'}
                    </button>
                </form>
            </div>

            {/* Preview */}
            <div style={{ flex: 1, backgroundColor: 'white', padding: '20px', borderRadius: '5px', textAlign: 'center' }}>
                <h4>Logo Preview</h4>
                {preview ? (
                    <img src={preview} alt="New Logo" style={{ maxWidth: '100%', maxHeight: '200px' }} />
                ) : profile.logo_url ? (
                    <img src={`http://localhost:3000${profile.logo_url}`} alt="Current Logo" style={{ maxWidth: '100%', maxHeight: '200px' }} />
                ) : (
                    <div style={{ width: '100%', height: '150px', backgroundColor: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        No Logo Set
                    </div>
                )}
            </div>
        </div>
    );
};

export default SchoolSettings;