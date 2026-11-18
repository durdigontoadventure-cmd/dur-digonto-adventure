import { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Plus, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminHotels() {
  const [form, setForm] = useState({
    name: '', type: 'Hotel', stayType: 'Single Room', budget: 'Mid-range',
    district: '', area: '', price: '', rating: '4.0',
    image: '', description: '', contact: '', whatsapp: '', lat: '', lng: '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addDoc(collection(db, 'hotels'), {
        ...form,
        price: Number(form.price),
        rating: Number(form.rating),
        lat: Number(form.lat),
        lng: Number(form.lng),
        gallery: [form.image],
        amenities: [],
        roomTypes: [form.stayType],
        verified: false,
        createdAt: serverTimestamp(),
      });
      toast.success('হোটেল যোগ হয়েছে');
      setForm({ ...form, name: '', district: '', area: '', price: '', image: '', description: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-bold">Add Hotel (Admin)</h1>
      <form onSubmit={handleSubmit} className="card p-5 space-y-3">
        <input className="input" placeholder="Hotel Name" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} required />
        <input className="input" placeholder="District" value={form.district} onChange={(e) => setForm({...form, district: e.target.value})} required />
        <input className="input" placeholder="Area" value={form.area} onChange={(e) => setForm({...form, area: e.target.value})} />
        <input className="input" placeholder="Price (৳)" type="number" value={form.price} onChange={(e) => setForm({...form, price: e.target.value})} required />
        <input className="input" placeholder="Image URL" value={form.image} onChange={(e) => setForm({...form, image: e.target.value})} />
        <textarea className="input" placeholder="Description" value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} />
        <input className="input" placeholder="Contact Phone" value={form.contact} onChange={(e) => setForm({...form, contact: e.target.value})} />
        <input className="input" placeholder="WhatsApp (8801...)" value={form.whatsapp} onChange={(e) => setForm({...form, whatsapp: e.target.value})} />
        <div className="grid grid-cols-2 gap-2">
          <input className="input" placeholder="Latitude" value={form.lat} onChange={(e) => setForm({...form, lat: e.target.value})} />
          <input className="input" placeholder="Longitude" value={form.lng} onChange={(e) => setForm({...form, lng: e.target.value})} />
        </div>
        <button type="submit" disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
          {saving && <Loader2 className="animate-spin" size={16} />}
          {saving ? 'সেভ হচ্ছে...' : 'হোটেল যোগ করুন'}
        </button>
      </form>
    </div>
  );
}