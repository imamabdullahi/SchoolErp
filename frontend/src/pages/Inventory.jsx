// frontend/src/pages/Inventory.jsx
// FULL FILE CONTENT

import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Inventory = () => {
    const [items, setItems] = useState([]);
    const [newItem, setNewItem] = useState({ name: '', sku: '', price: '', quantity: '' });
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');

    useEffect(() => {
        fetchInventory();
    }, []);

    const fetchInventory = async () => {
        try {
            const res = await api.get('/finance/inventory');
            setItems(res.data);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    const handleAddItem = async (e) => {
        e.preventDefault();
        try {
            await api.post('/finance/inventory', newItem);
            setMessage('Item added successfully!');
            setNewItem({ name: '', sku: '', price: '', quantity: '' });
            fetchInventory(); // Refresh list
        } catch (error) {
            setMessage('Error adding item');
        }
    };

    return (
        <div>
            <h2>Inventory Management</h2>
            
            {/* Add New Item Form */}
            <div style={{ padding: '20px', backgroundColor: 'white', marginBottom: '20px', borderRadius: '5px' }}>
                <h4>Add New Stock</h4>
                <form onSubmit={handleAddItem} style={{ display: 'flex', gap: '10px' }}>
                    <input 
                        type="text" placeholder="Item Name" required 
                        value={newItem.name} onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                    />
                    <input 
                        type="text" placeholder="SKU/Code" required 
                        value={newItem.sku} onChange={(e) => setNewItem({...newItem, sku: e.target.value})}
                    />
                    <input 
                        type="number" placeholder="Price" required 
                        value={newItem.price} onChange={(e) => setNewItem({...newItem, price: e.target.value})}
                    />
                    <input 
                        type="number" placeholder="Quantity" required 
                        value={newItem.quantity} onChange={(e) => setNewItem({...newItem, quantity: e.target.value})}
                    />
                    <button type="submit" style={{ backgroundColor: '#28a745', color: 'white', border: 'none', padding: '10px' }}>
                        Add Item
                    </button>
                </form>
                {message && <p style={{ color: 'green' }}>{message}</p>}
            </div>

            {/* Inventory List */}
            {loading ? <p>Loading...</p> : (
                <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white' }}>
                    <thead>
                        <tr style={{ backgroundColor: '#f8f9fa', textAlign: 'left' }}>
                            <th style={{ padding: '10px' }}>SKU</th>
                            <th style={{ padding: '10px' }}>Item Name</th>
                            <th style={{ padding: '10px' }}>Price</th>
                            <th style={{ padding: '10px' }}>Stock</th>
                            <th style={{ padding: '10px' }}>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map(item => (
                            <tr key={item.id} style={{ borderBottom: '1px solid #dee2e6' }}>
                                <td style={{ padding: '10px' }}>{item.sku}</td>
                                <td style={{ padding: '10px' }}>{item.name}</td>
                                <td style={{ padding: '10px' }}>{item.unit_price}</td>
                                <td style={{ padding: '10px' }}>{item.stock_quantity}</td>
                                <td style={{ padding: '10px' }}>
                                    {item.stock_quantity < 5 ? 
                                        <span style={{ color: 'red', fontWeight: 'bold' }}>Low Stock</span> : 
                                        <span style={{ color: 'green' }}>OK</span>
                                    }
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default Inventory;