import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, where, orderBy, onSnapshot, addDoc, deleteDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../lib/cloudinary';
import { 
  Plus, Heart, MapPin, Calendar, Loader2, Search, Download, X, 
  Bus, Hotel, Utensils, Ticket, Wallet, Calculator, MoreHorizontal 
} from 'lucide-react';
import { formatDate } from '../lib/dateUtils';
import toast from 'react-hot-toast';

export default function Journal() {
  const { user } = useAuth();
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [saving, setSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    title: '', place: '', startDate: '', endDate: '', tripType: 'Adventure',
    story: '', routeFrom: '', routeTo: '', transport: 'বাস', distance: '',
    companions: '', budget: '', transportCost: '', hotelCost: '', foodCost: '',
    ticketCost: '', otherCost: '', highlights: '', rating: 5, visibility: 'private'
  });
  
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryPreviews, setGalleryPreviews] = useState([]);
  const [days, setDays] = useState([{ date: '', story: '' }]);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'journals'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setJournals(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });
    return unsub;
  }, [user]);

  const totalCost = (j) => {
    return (Number(j.transportCost)||0) + (Number(j.hotelCost)||0) + 
           (Number(j.foodCost)||0) + (Number(j.ticketCost)||0) + (Number(j.otherCost)||0);
  };

  const totalExpenseAll = journals.reduce((sum, j) => sum + totalCost(j), 0);
  const uniquePlaces = new Set(journals.map(j => j.place?.toLowerCase() || '')).size;

  let filtered = journals.filter(j => {
    const searchable = [j.title, j.place, j.story, j.tripType, j.companions, j.highlights].join(" ").toLowerCase();
    return searchable.includes(search.toLowerCase()) && (!favoritesOnly || j.favorite);
  });

  if (sortBy === 'oldest') filtered.sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
  else if (sortBy === 'cost') filtered.sort((a, b) => totalCost(b) - totalCost(a));
  else if (sortBy === 'title') filtered.sort((a, b) => a.title.localeCompare(b.title));
  else filtered.sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));

  const handleCover = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleGallery = (e) => {
    const files = Array.from(e.target.files || []);
    if (galleryFiles.length + files.length > 8) return toast.error('সর্বোচ্চ ৮টি ছবি');
    setGalleryFiles([...galleryFiles, ...files]);
    setGalleryPreviews([...galleryPreviews, ...files.map(f => URL.createObjectURL(f))]);
  };

  const addDay = () => setDays([...days, { date: '', story: '' }]);
  const removeDay = (index) => setDays(days.filter((_, i) => i !== index));
  const updateDay = (index, field, value) => {
    const newDays = [...days];
    newDays[index][field] = value;
    setDays(newDays);
  };

  const resetForm = () => {
    setForm({ title: '', place: '', startDate: '', endDate: '', tripType: 'Adventure', story: '', routeFrom: '', routeTo: '', transport: 'বাস', distance: '', companions: '', budget: '', transportCost: '', hotelCost: '', foodCost: '', ticketCost: '', otherCost: '', highlights: '', rating: 5, visibility: 'private' });
    setCoverFile(null);
    setCoverPreview(null);
    setGalleryFiles([]);
    setGalleryPreviews([]);
    setDays([{ date: '', story: '' }]);
    setEditingId(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title || !form.place || !form.startDate || !form.story) return toast.error('সব প্রয়োজনীয় ঘর পূরণ করুন');

    setSaving(true);
    try {
      let coverUrl = '';
      if (coverFile) {
        const res = await uploadToCloudinary(coverFile);
        coverUrl = res.url;
      }
      
      const galleryUrls = [];
      for (const file of galleryFiles) {
        const res = await uploadToCloudinary(file);
        galleryUrls.push(res.url);
      }

      const data = {
        ...form,
        userId: user.uid,
        cover: coverUrl,
        gallery: galleryUrls,
        days: days.filter(d => d.date || d.story),
        favorite: false,
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(doc(db, 'journals', editingId), data);
        toast.success('জার্নাল আপডেট হয়েছে!');
      } else {
        await addDoc(collection(db, 'journals'), { ...data, createdAt: serverTimestamp() });
        toast.success('জার্নাল সেভ হয়েছে!');
      }

      setShowModal(false);
      resetForm();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (e, j) => {
    e.preventDefault();
    e.stopPropagation();
    setForm({ 
      ...j, 
      budget: j.budget || '', transportCost: j.transportCost || '', hotelCost: j.hotelCost || '', 
      foodCost: j.foodCost || '', ticketCost: j.ticketCost || '', otherCost: j.otherCost || '' 
    });
    setCoverPreview(j.cover || null);
    setGalleryPreviews(j.gallery || []);
    setDays(j.days?.length ? j.days : [{ date: '', story: '' }]);
    setEditingId(j.id);
    setShowModal(true);
  };

  const handleDelete = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('জার্নালটি ডিলিট করবেন?')) return;
    await deleteDoc(doc(db, 'journals', id));
    toast.success('ডিলিট হয়েছে');
  };

  const toggleFavorite = async (e, id, current) => {
    e.preventDefault();
    e.stopPropagation();
    await updateDoc(doc(db, 'journals', id), { favorite: !current });
  };

  // ✅ ফর্মের ভেতরের মোট খরচ হিসাব (লাইভ)
  const liveTotalCost = 
    (Number(form.transportCost) || 0) + 
    (Number(form.hotelCost) || 0) + 
    (Number(form.foodCost) || 0) + 
    (Number(form.ticketCost) || 0) + 
    (Number(form.otherCost) || 0);

  return (
    <div className="bg-[#f5f8f5] dark:bg-brand-navy min-h-screen pb-20">
      
      {/* Header */}
      <header className="bg-gradient-to-r from-[#064b2b] to-[#168534] text-white px-5 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold">Dur Digonto <span className="text-[#b7f49d] text-xs tracking-[0.3em] block uppercase">Adventure</span></h1>
            </div>
            <button onClick={() => toast.success('ব্যাকআপ ফিচার শীঘ্রই আসছে')} className="bg-white/10 border border-white/20 px-4 py-2 rounded-lg text-sm flex items-center gap-2">
              <Download size={14} /> Export Backup
            </button>
          </div>
          <div className="mb-6">
            <p className="text-[#b7f49d] text-xs font-bold tracking-widest uppercase mb-2">Explore More • Live More</p>
            <h2 className="text-3xl md:text-5xl font-bold mb-3">My Travel Journal 🌿</h2>
            <p className="text-green-100 max-w-lg">তোমার প্রতিটি ভ্রমণের গল্প, ছবি, খরচ ও স্মৃতি এক জায়গায় সংরক্ষণ করো।</p>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 -mt-6 relative z-10 mb-8">
          <div className="bg-white dark:bg-gray-900 p-4 rounded-xl shadow-sm border border-green-100 dark:border-gray-800">
            <p className="text-xs text-gray-500">মোট ভ্রমণ</p>
            <p className="text-2xl font-bold text-brand-green">{journals.length}</p>
          </div>
          <div className="bg-white dark:bg-gray-900 p-4 rounded-xl shadow-sm border border-green-100 dark:border-gray-800">
            <p className="text-xs text-gray-500">ভ্রমণ করা স্থান</p>
            <p className="text-2xl font-bold text-brand-green">{uniquePlaces}</p>
          </div>
          <div className="bg-white dark:bg-gray-900 p-4 rounded-xl shadow-sm border border-green-100 dark:border-gray-800">
            <p className="text-xs text-gray-500">মোট খরচ</p>
            <p className="text-2xl font-bold text-brand-green">৳{totalExpenseAll}</p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <h2 className="text-xl font-bold text-brand-charcoal dark:text-white">{favoritesOnly ? 'পছন্দের ভ্রমণ' : 'আমার ভ্রমণের গল্প'}</h2>
          <div className="flex gap-2">
            <button onClick={() => setFavoritesOnly(!favoritesOnly)} className={`px-4 py-2 rounded-lg border text-sm font-semibold transition ${favoritesOnly ? 'bg-red-50 text-red-500 border-red-200' : 'bg-white border-gray-200'}`}>
              {favoritesOnly ? '♥ সব জার্নাল' : '♡ Favorites'}
            </button>
            <button onClick={() => { resetForm(); setShowModal(true); }} className="btn-primary flex items-center gap-1 text-sm">
              <Plus size={16} /> নতুন জার্নাল
            </button>
          </div>
        </div>

        {/* Search & Sort */}
        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" placeholder="ভ্রমণের নাম বা স্থান খুঁজো..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
          </div>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input md:w-48">
            <option value="newest">সর্বশেষ ভ্রমণ</option>
            <option value="oldest">সবচেয়ে পুরোনো</option>
            <option value="cost">খরচ: বেশি থেকে কম</option>
            <option value="title">নাম অনুযায়ী</option>
          </select>
        </div>

        {/* Grid */}
        {loading ? <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-green" size={32} /></div> : filtered.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(j => (
              <Link to={`/journal/${j.id}`} key={j.id} className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 hover:-translate-y-1 transition duration-300 animate-fade-in">
                <div className="h-48 relative bg-green-100">
                  {j.cover ? <img src={j.cover} className="w-full h-full object-cover" alt={j.title} /> : <div className="w-full h-full flex items-center justify-center text-4xl">🌿</div>}
                  <button onClick={(e) => toggleFavorite(e, j.id, j.favorite)} className="absolute top-3 right-3 w-9 h-9 bg-white rounded-full flex items-center justify-center shadow">
                    <Heart size={18} className={j.favorite ? 'fill-red-500 text-red-500' : 'text-gray-400'} />
                  </button>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-lg mb-1 text-brand-charcoal dark:text-white">{j.title}</h3>
                  <p className="text-sm text-gray-500 flex items-center gap-1"><MapPin size={12} /> {j.place}</p>
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-1"><Calendar size={12} /> {formatDate(j.startDate)} {j.endDate && `- ${formatDate(j.endDate)}`}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 line-clamp-2">{j.story}</p>
                  <div className="mt-4 pt-3 border-t dark:border-gray-800 flex justify-between items-center">
                    <p className="text-xs text-gray-500">মোট খরচ: <span className="font-bold text-brand-green">৳{totalCost(j)}</span></p>
                    <div className="flex gap-2">
                      <button onClick={(e) => handleEdit(e, j)} className="text-xs text-blue-500 hover:underline">Edit</button>
                      <button onClick={(e) => handleDelete(e, j.id)} className="text-xs text-red-500 hover:underline">Delete</button>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card p-12 text-center">
            <div className="text-5xl mb-4">📖</div>
            <h3 className="text-xl font-bold mb-2 text-brand-charcoal dark:text-white">এখনো কোনো Travel Journal নেই</h3>
            <p className="text-sm text-gray-500 mb-4">তোমার প্রথম ভ্রমণের গল্পটি আজই লিখে রাখো।</p>
            <button onClick={() => { resetForm(); setShowModal(true); }} className="btn-primary">প্রথম জার্নাল তৈরি করো</button>
          </div>
        )}
      </main>

      {/* ✅ Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-2xl my-8">
            <div className="bg-[#07512e] text-white p-4 rounded-t-2xl flex justify-between items-center sticky top-0 z-10">
              <h2 className="font-bold">{editingId ? 'জার্নাল সম্পাদনা' : 'নতুন Travel Journal'}</h2>
              <button onClick={() => setShowModal(false)} className="text-2xl"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="text-xs text-gray-500 font-semibold">ভ্রমণের নাম *</label>
                  <input required className="input mt-1" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="যেমন: আমার রাঙামাটি ভ্রমণ" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 font-semibold">ভ্রমণের স্থান *</label>
                  <input required className="input mt-1" value={form.place} onChange={e => setForm({...form, place: e.target.value})} placeholder="রাঙামাটি" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 font-semibold">শুরুর তারিখ *</label>
                  <input type="date" required className="input mt-1" value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs text-gray-500 font-semibold">শেষের তারিখ</label>
                  <input type="date" className="input mt-1" value={form.endDate} onChange={e => setForm({...form, endDate: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs text-gray-500 font-semibold">ভ্রমণের ধরন</label>
                  <select className="input mt-1" value={form.tripType} onChange={e => setForm({...form, tripType: e.target.value})}>
                    <option>Adventure</option><option>Nature</option><option>Sea Beach</option><option>Hill & Mountains</option><option>Family Trip</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs text-gray-500 font-semibold">কভার ছবি</label>
                  <div className="relative h-32 rounded-xl overflow-hidden bg-gray-100 mt-1 border-2 border-dashed">
                    {coverPreview ? <img src={coverPreview} className="w-full h-full object-cover" /> : <div className="flex items-center justify-center h-full text-gray-400 text-sm">ছবি দিন</div>}
                    <input type="file" accept="image/*" onChange={handleCover} className="absolute inset-0 opacity-0 cursor-pointer" />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs text-gray-500 font-semibold">অতিরিক্ত ছবি (সর্বোচ্চ ৮টি)</label>
                  <div className="flex gap-2 flex-wrap mt-1">
                    {galleryPreviews.map((p, i) => (
                      <div key={i} className="w-20 h-20 rounded-lg overflow-hidden relative">
                        <img src={p} className="w-full h-full object-cover" />
                      </div>
                    ))}
                    <label className="w-20 h-20 border-2 border-dashed rounded-lg flex items-center justify-center cursor-pointer text-gray-400">
                      <Plus size={20} />
                      <input type="file" accept="image/*" multiple onChange={handleGallery} className="hidden" />
                    </label>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs text-gray-500 font-semibold">ভ্রমণের গল্প *</label>
                  <textarea required className="input mt-1 min-h-[100px]" value={form.story} onChange={e => setForm({...form, story: e.target.value})} placeholder="কোথায় গিয়েছিলে, কী দেখলে..." />
                </div>
              </div>

              <h3 className="font-bold text-brand-green border-t pt-4 mt-4 dark:border-gray-800">🗺️ Route & Companions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input className="input" placeholder="যাত্রার শুরু (ঢাকা)" value={form.routeFrom} onChange={e => setForm({...form, routeFrom: e.target.value})} />
                <input className="input" placeholder="গন্তব্য (রাঙামাটি)" value={form.routeTo} onChange={e => setForm({...form, routeTo: e.target.value})} />
                <input className="input" placeholder="যাতায়াতের মাধ্যম" value={form.transport} onChange={e => setForm({...form, transport: e.target.value})} />
                <input className="input" placeholder="মোট দূরত্ব (কিমি)" type="number" value={form.distance} onChange={e => setForm({...form, distance: e.target.value})} />
                <input className="input md:col-span-2" placeholder="ভ্রমণসঙ্গী" value={form.companions} onChange={e => setForm({...form, companions: e.target.value})} />
              </div>

              {/* ✅ নতুন আপডেট করা Travel Expense সেকশন */}
              <h3 className="font-bold text-brand-green border-t pt-4 mt-4 dark:border-gray-800 flex items-center gap-2">
                <Wallet size={18} /> Travel Expense
              </h3>
              
              <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700 space-y-4">
                
                {/* বাজেট (Budget) */}
                <div>
                  <label className="text-xs text-gray-500 font-semibold flex items-center gap-1 mb-1"><Calculator size={14}/> পরিকল্পিত বাজেট</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">৳</span>
                    <input className="input pl-8 w-full font-semibold text-lg text-brand-blue" type="number" placeholder="0" value={form.budget} onChange={e => setForm({...form, budget: e.target.value})} />
                  </div>
                </div>

                <div className="h-px bg-gray-200 dark:bg-gray-700 my-2"></div>

                {/* খরচের খাতসমূহ (Actual Expenses) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-500 font-semibold flex items-center gap-1 mb-1"><Bus size={14} className="text-blue-500"/> যাতায়াত খরচ</label>
                    <input className="input w-full" type="number" placeholder="0" value={form.transportCost} onChange={e => setForm({...form, transportCost: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 font-semibold flex items-center gap-1 mb-1"><Hotel size={14} className="text-purple-500"/> হোটেল / থাকা</label>
                    <input className="input w-full" type="number" placeholder="0" value={form.hotelCost} onChange={e => setForm({...form, hotelCost: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 font-semibold flex items-center gap-1 mb-1"><Utensils size={14} className="text-orange-500"/> খাবার</label>
                    <input className="input w-full" type="number" placeholder="0" value={form.foodCost} onChange={e => setForm({...form, foodCost: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 font-semibold flex items-center gap-1 mb-1"><Ticket size={14} className="text-green-500"/> টিকিট / এন্ট্রি ফি</label>
                    <input className="input w-full" type="number" placeholder="0" value={form.ticketCost} onChange={e => setForm({...form, ticketCost: e.target.value})} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs text-gray-500 font-semibold flex items-center gap-1 mb-1"><MoreHorizontal size={14} className="text-gray-500"/> অন্যান্য খরচ</label>
                    <input className="input w-full" type="number" placeholder="0" value={form.otherCost} onChange={e => setForm({...form, otherCost: e.target.value})} />
                  </div>
                </div>

                {/* ✅ লাইভ মোট খরচের হিসাব */}
                <div className="pt-3 border-t dark:border-gray-700 flex justify-between items-center bg-white dark:bg-gray-900 p-3 rounded-lg shadow-sm">
                  <span className="font-bold text-sm text-brand-charcoal dark:text-white">মোট আসল খরচ:</span>
                  <div className="text-right">
                    <span className="font-extrabold text-xl text-brand-green">৳ {liveTotalCost}</span>
                    {Number(form.budget) > 0 && liveTotalCost > Number(form.budget) && (
                      <p className="text-[10px] text-red-500 font-bold mt-0.5">বাজেট ছাড়িয়েছে! (৳{liveTotalCost - Number(form.budget)} বেশি)</p>
                    )}
                  </div>
                </div>
              </div>

              <h3 className="font-bold text-brand-green border-t pt-4 mt-4 dark:border-gray-800">📅 Day-by-Day Diary</h3>
              <div className="space-y-2">
                {days.map((day, i) => (
                  <div key={i} className="flex gap-2 items-start">
                    <input type="date" className="input w-36 md:w-40" value={day.date} onChange={e => updateDay(i, 'date', e.target.value)} />
                    <textarea className="input flex-1 min-h-[60px]" placeholder="আজ কোথায় গেলে..." value={day.story} onChange={e => updateDay(i, 'story', e.target.value)} />
                    <button type="button" onClick={() => removeDay(i)} className="text-red-500 p-2 mt-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg">×</button>
                  </div>
                ))}
                <button type="button" onClick={addDay} className="text-brand-green font-semibold text-sm flex items-center gap-1 hover:underline">
                  <Plus size={14}/> দিনের বিবরণ যোগ করো
                </button>
              </div>

              <h3 className="font-bold text-brand-green border-t pt-4 mt-4 dark:border-gray-800">⭐ Highlights & Privacy</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select className="input" value={form.rating} onChange={e => setForm({...form, rating: e.target.value})}>
                  <option value="5">★★★★★ (5/5)</option>
                  <option value="4">★★★★☆ (4/5)</option>
                  <option value="3">★★★☆☆ (3/5)</option>
                  <option value="2">★★☆☆☆ (2/5)</option>
                  <option value="1">★☆☆☆☆ (1/5)</option>
                </select>
                <select className="input" value={form.visibility} onChange={e => setForm({...form, visibility: e.target.value})}>
                  <option value="private">Private</option>
                  <option value="public">Public</option>
                </select>
              </div>
              <textarea className="input min-h-[80px]" value={form.highlights} onChange={e => setForm({...form, highlights: e.target.value})} placeholder="সেরা মুহূর্ত..." />

              <div className="flex justify-end gap-2 pt-4 sticky bottom-0 bg-white dark:bg-gray-900 pb-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-outline">বাতিল</button>
                <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2 px-8">
                  {saving && <Loader2 className="animate-spin" size={16} />} সেভ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}