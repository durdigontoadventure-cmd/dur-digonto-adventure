import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Phone, Plus, Trash2, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

export default function EmergencyContacts() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const contacts = profile?.emergencyContacts || [];

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return toast.error('নাম এবং ফোন নম্বর দিন');
    
    const newContact = { id: Date.now().toString(), name: name.trim(), phone: phone.trim() };
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        emergencyContacts: arrayUnion(newContact)
      });
      setName('');
      setPhone('');
      toast.success('জরুরি নম্বর সেভ হয়েছে');
    } catch (err) {
      toast.error('সেভ করতে সমস্যা হয়েছে');
    }
  };

  const handleDelete = async (contact) => {
    if (!window.confirm('নম্বরটি ডিলিট করবেন?')) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        emergencyContacts: arrayRemove(contact)
      });
      toast.success('ডিলিট হয়েছে');
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6 pb-20">
      <button onClick={() => navigate('/settings')} className="flex items-center gap-2 text-sm text-brand-stone hover:text-brand-green">
        <ArrowLeft size={16} /> সেটিংসে ফিরে যান
      </button>

      <div className="text-center space-y-2">
        <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full mx-auto flex items-center justify-center">
          <ShieldAlert className="text-red-500" size={32} />
        </div>
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">Emergency Contacts</h1>
        <p className="text-sm text-brand-stone">SOS চাপলে এই নম্বরগুলোতে আপনার লোকেশন যাবে।</p>
      </div>

      {/* Add Form */}
      <form onSubmit={handleAdd} className="card p-4 flex flex-col sm:flex-row gap-3">
        <input type="text" placeholder="নাম (যেমন: বাবা)" value={name} onChange={e => setName(e.target.value)} className="input flex-1" />
        <input type="tel" placeholder="ফোন নম্বর" value={phone} onChange={e => setPhone(e.target.value)} className="input flex-1" />
        <button type="submit" className="btn-primary px-6 flex items-center justify-center gap-1"><Plus size={16}/> Add</button>
      </form>

      {/* Contact List */}
      <div className="space-y-3">
        {contacts.map(c => (
          <div key={c.id} className="card p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-brand-cloud dark:bg-gray-800 rounded-full"><Phone size={18} className="text-brand-green" /></div>
              <div>
                <p className="font-bold text-brand-charcoal dark:text-white">{c.name}</p>
                <p className="text-sm text-brand-stone">{c.phone}</p>
              </div>
            </div>
            <button onClick={() => handleDelete(c)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg">
              <Trash2 size={18} />
            </button>
          </div>
        ))}
        {contacts.length === 0 && <p className="text-center text-gray-500 py-4">কোনো নম্বর সেভ করা নেই।</p>}
      </div>
    </div>
  );
}