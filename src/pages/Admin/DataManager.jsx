import { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Plus, Trash2, Edit, MapPin, Upload, Image as ImageIcon, Loader2 } from 'lucide-react';
import { uploadToCloudinary } from '../../lib/cloudinary';
import toast from 'react-hot-toast';

export default function DataManager() {
  const [activeTab, setActiveTab] = useState('destinations');

  return (
    <div className="max-w-6xl mx-auto p-4 pt-20 pb-24 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">Data Manager</h1>
        <p className="text-sm text-brand-stone mt-1">ওয়েবসাইটের সব ডাটা এখান থেকে অ্যাড এবং ডিলিট করুন</p>
      </div>

      <div className="flex overflow-x-auto hide-scrollbar gap-2 border-b border-gray-200 dark:border-gray-800 pb-2">
        {[
          { id: 'destinations', label: 'Destinations (জেলা)' },
          { id: 'places', label: 'Places (দর্শনীয়)' },
          { id: 'home', label: 'Home Sections (হোম)' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold transition ${activeTab === tab.id ? 'bg-brand-green text-white' : 'bg-white dark:bg-gray-900 text-gray-600 border border-gray-200 dark:border-gray-700'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
        {activeTab === 'destinations' && <DestinationManager />}
        {activeTab === 'places' && <PlaceManager />}
        {activeTab === 'home' && <HomeSectionManager />}
      </div>
    </div>
  );
}

// 📌 ১. Destination Manager (Home Page / Destinations Page)
function DestinationManager() {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', division: '', desc: '', cover: '', rating: '4.5' });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchDestinations();
  }, []);

  const fetchDestinations = async () => {
    setLoading(true);
    const snap = await getDocs(collection(db, 'destinations'));
    setDestinations(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    setLoading(false);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadToCloudinary(file, null, 'dda/destinations');
      setForm({ ...form, cover: res.url });
      toast.success('ছবি আপলোড হয়েছে!');
    } catch (err) {
      toast.error('ছবি আপলোডে সমস্যা');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.division) return toast.error('নাম ও বিভাগ দিন');
    await addDoc(collection(db, 'destinations'), {
      ...form,
      rating: Number(form.rating),
      createdAt: serverTimestamp()
    });
    toast.success('ডেস্টিনেশন যোগ হয়েছে!');
    setForm({ name: '', division: '', desc: '', cover: '', rating: '4.5' });
    fetchDestinations();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('ডিলিট করবেন?')) return;
    await deleteDoc(doc(db, 'destinations', id));
    toast.success('ডিলিট হয়েছে');
    fetchDestinations();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-800 p-4 rounded-xl border dark:border-gray-700">
        <input className="input" placeholder="নাম (যেমন: সাজেক ভ্যালি)" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
        <input className="input" placeholder="বিভাগ (যেমন: রাঙ্গামাটি)" value={form.division} onChange={e => setForm({...form, division: e.target.value})} />
        <textarea className="input md:col-span-2" placeholder="বর্ণনা..." value={form.desc} onChange={e => setForm({...form, desc: e.target.value})} />
        
        <div className="flex items-center gap-2">
          <label className="bg-brand-green text-white px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 cursor-pointer">
            {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImageIcon size={18} />} কভার ছবি
            <input type="file" hidden accept="image/*" onChange={handleImageUpload} disabled={uploading} />
          </label>
          {form.cover && <img src={form.cover} className="w-12 h-12 rounded object-cover" alt="preview" />}
        </div>

        <button type="submit" className="bg-brand-orange text-white px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2"><Plus size={18}/> যোগ করুন</button>
      </form>

      <div className="space-y-2">
        {destinations.map(d => (
          <div key={d.id} className="flex justify-between items-center p-3 bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl">
            <div className="flex items-center gap-3">
              <img src={d.cover} className="w-10 h-10 rounded object-cover" alt="" />
              <div>
                <p className="font-bold text-sm text-brand-charcoal dark:text-white">{d.name}</p>
                <p className="text-xs text-gray-500">{d.division}</p>
              </div>
            </div>
            <button onClick={() => handleDelete(d.id)} className="text-red-500 p-2 hover:bg-red-50 rounded-lg"><Trash2 size={16}/></button>
          </div>
        ))}
      </div>
    </div>
  );
}

// 📌 ২. Place Manager (Places Page)
function PlaceManager() {
  const [places, setPlaces] = useState([]);
  const [form, setForm] = useState({ name: '', district: '', category: 'all', cover: '' });
  const [uploading, setUploading] = useState(false);

  useEffect(() => { fetchPlaces(); }, []);

  const fetchPlaces = async () => {
    const snap = await getDocs(collection(db, 'places'));
    setPlaces(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadToCloudinary(file, null, 'dda/places');
      setForm({ ...form, cover: res.url });
    } catch (err) { toast.error('ছবি আপলোডে সমস্যা'); }
    finally { setUploading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name) return toast.error('নাম দিন');
    await addDoc(collection(db, 'places'), { ...form, createdAt: serverTimestamp() });
    toast.success('প্লেস যোগ হয়েছে!');
    setForm({ name: '', district: '', category: 'all', cover: '' });
    fetchPlaces();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('ডিলিট করবেন?')) return;
    await deleteDoc(doc(db, 'places', id));
    fetchPlaces();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-800 p-4 rounded-xl border dark:border-gray-700">
        <input className="input" placeholder="নাম (যেমন: কক্সবাজার)" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
        <input className="input" placeholder="জেলা (যেমন: কক্সবাজার)" value={form.district} onChange={e => setForm({...form, district: e.target.value})} />
        <select className="input" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
          <option value="all">ক্যাটাগরি সিলেক্ট করুন</option>
          <option value="sea">Sea Beach</option>
          <option value="hill">Hill & Mountains</option>
          <option value="waterfall">Waterfalls</option>
        </select>
        <div className="flex items-center gap-2">
          <label className="bg-brand-green text-white px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 cursor-pointer">
            {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImageIcon size={18} />} ছবি
            <input type="file" hidden accept="image/*" onChange={handleImageUpload} disabled={uploading} />
          </label>
          {form.cover && <img src={form.cover} className="w-12 h-12 rounded object-cover" alt="" />}
        </div>
        <button type="submit" className="bg-brand-orange text-white px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2"><Plus size={18}/> যোগ করুন</button>
      </form>

      <div className="space-y-2">
        {places.map(p => (
          <div key={p.id} className="flex justify-between items-center p-3 bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl">
            <div className="flex items-center gap-3">
              <img src={p.cover} className="w-10 h-10 rounded object-cover" alt="" />
              <div>
                <p className="font-bold text-sm text-brand-charcoal dark:text-white">{p.name}</p>
                <p className="text-xs text-gray-500">{p.district}</p>
              </div>
            </div>
            <button onClick={() => handleDelete(p.id)} className="text-red-500 p-2 hover:bg-red-50 rounded-lg"><Trash2 size={16}/></button>
          </div>
        ))}
      </div>
    </div>
  );
}

// 📌 ৩. Home Section Manager (Trending Now, Story of the Week)
function HomeSectionManager() {
  const [homeData, setHomeData] = useState({
    storyTitle: '',
    storyDesc: '',
    storyImage: '',
    storyLink: '/explore'
  });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const fetchHome = async () => {
      const snap = await getDocs(collection(db, 'homeContent'));
      if (!snap.empty) {
        setHomeData(snap.docs[0].data());
      }
      setLoading(false);
    };
    fetchHome();
  }, []);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadToCloudinary(file, null, 'dda/home');
      setHomeData({ ...homeData, storyImage: res.url });
    } catch (err) { toast.error('ছবি আপলোডে সমস্যা'); }
    finally { setUploading(false); }
  };

  const handleSave = async () => {
    const snap = await getDocs(collection(db, 'homeContent'));
    if (snap.empty) {
      await addDoc(collection(db, 'homeContent'), homeData);
    } else {
      await updateDoc(doc(db, 'homeContent', snap.docs[0].id), homeData);
    }
    toast.success('Home Content সেভ হয়েছে!');
  };

  if (loading) return <Loader2 className="animate-spin text-brand-green mx-auto" />;

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-lg text-brand-charcoal dark:text-white">Story of the Week</h2>
      <div className="grid grid-cols-1 gap-4 bg-gray-50 dark:bg-gray-800 p-4 rounded-xl border dark:border-gray-700">
        <input className="input" placeholder="Story Title" value={homeData.storyTitle || ''} onChange={e => setHomeData({...homeData, storyTitle: e.target.value})} />
        <textarea className="input" placeholder="Story Description" value={homeData.storyDesc || ''} onChange={e => setHomeData({...homeData, storyDesc: e.target.value})} />
        <div className="flex items-center gap-2">
          <label className="bg-brand-green text-white px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 cursor-pointer">
            {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImageIcon size={18} />} ছবি
            <input type="file" hidden accept="image/*" onChange={handleImageUpload} disabled={uploading} />
          </label>
          {homeData.storyImage && <img src={homeData.storyImage} className="w-12 h-12 rounded object-cover" alt="" />}
        </div>
        <button onClick={handleSave} className="bg-brand-orange text-white px-4 py-2.5 rounded-xl font-bold">সেভ করুন</button>
      </div>
    </div>
  );
}