import React, { useState } from 'react';
import axios from 'axios';

const AddProduct = () => {
  const [form, setForm] = useState({
    name: '',
    karat: '',
    weight: '',
    pricePerGram: '',
    image: '',
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    try {
      const res = await axios.post('/api/products', {
        ...form,
        weight: parseFloat(form.weight),
        pricePerGram: parseFloat(form.pricePerGram),
      });
      alert('Product added!');
      setForm({ name: '', karat: '', weight: '', pricePerGram: '', image: '' });
    } catch (err) {
      alert('Failed to save product');
      console.error(err);
    }
  };

  return (
    <div className="p-6 max-w-md mx-auto">
      <h2 className="text-xl font-bold mb-4">Add Jewellery Product</h2>
      <div className="space-y-3">
        <input name="name" value={form.name} onChange={handleChange} placeholder="Name" className="w-full border px-3 py-2" />
        <input name="karat" value={form.karat} onChange={handleChange} placeholder="Karat (22K/24K)" className="w-full border px-3 py-2" />
        <input name="weight" value={form.weight} onChange={handleChange} placeholder="Weight (g)" className="w-full border px-3 py-2" />
        <input name="pricePerGram" value={form.pricePerGram} onChange={handleChange} placeholder="Price per gram" className="w-full border px-3 py-2" />
        <input name="image" value={form.image} onChange={handleChange} placeholder="Image URL (optional)" className="w-full border px-3 py-2" />
        <button onClick={handleSubmit} className="bg-green-600 text-white px-4 py-2 rounded">Save</button>
      </div>
    </div>
  );
};

export default AddProduct;
