import { useState, useEffect } from 'react';
// ✅ Link ইমপোর্ট করা হলো
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Calculator, Users, Calendar, Bus, 
  Utensils, Hotel, PlusCircle, CheckCircle2, Wallet, TrendingUp 
} from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function TripCost() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [form, setForm] = useState({
    tripName: '',
    destination: '',
    startDate: '',
    endDate: '',
    people: '1',
    days: '1',
    transport: '',
    hotelPerNight: '',
    foodPerDay: '',
    activities: '',
    others: '',
  });

  const [saving, setSaving] = useState(false);
  const [savedBudget, setSavedBudget] = useState(null);

  // ✅ তারিখ পরিবর্তন হলে অটোমেটিক দিন হিসাব হবে
  useEffect(() => {
    if (form.startDate && form.endDate) {
      const start = new Date(form.startDate);
      const end = new Date(form.endDate);
      
      if (end >= start) {
        const diffTime = Math.abs(end - start);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 কারণ শুরুর দিনটাও ধরা হয়
        setForm(prev => ({ ...prev, days: diffDays.toString() }));
      } else {
        setForm(prev => ({ ...prev, days: '1' }));
      }
    }
  }, [form.startDate, form.endDate]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    
    // সংখ্যার ফিল্ডে নেগেটিভ ভ্যালু ব্লক করা
    if (type === 'number' && value < 0) return;

    setForm({ ...form, [name]: value });
  };

  // ✅ ক্যালকুলেশন (Number ব্যবহার করে সেফটি নিশ্চিত করা)
  const people = Math.max(1, Number(form.people) || 1);
  const days = Math.max(1, Number(form.days) || 1);
  const transportCost = Math.max(0, Number(form.transport) || 0);
  const hotelCost = Math.max(0, Number(form.hotelPerNight) || 0) * days;
  const foodCost = Math.max(0, Number(form.foodPerDay) || 0) * days * people;
  const activitiesCost = Math.max(0, Number(form.activities) || 0);
  const othersCost = Math.max(0, Number(form.others) || 0);

  const totalCost = transportCost + hotelCost + foodCost + activitiesCost + othersCost;
  const perPersonCost = totalCost / people;

  const saveBudget = async () => {
    if (!user) return toast.error('লগইন করুন');
    if (!form.tripName.trim()) return toast.error('ভ্রমণের নাম দিন');
    if (!form.destination.trim()) return toast.error('গন্তব্যের নাম দিন');
    if (form.startDate && form.endDate && new Date(form.endDate) < new Date(form.startDate)) {
      return toast.error('ফেরার তারিখ যাত্রার তারিখের আগে হতে পারবে না!');
    }

    setSaving(true);
    try {
      const docRef = await addDoc(collection(db, 'tripBudgets'), {
        uid: user.uid,
        tripName: form.tripName,
        destination: form.destination,
        startDate: form.startDate,
        endDate: form.endDate,
        people,
        days,
        transportCost,
        hotelCost,
        foodCost,
        activitiesCost,
        othersCost,
        totalCost,
        perPersonCost,
        createdAt: serverTimestamp(),
        status: 'planned',
      });
      toast.success('বাজেট সেভ হয়েছে!');
      setSavedBudget(docRef.id);
      
      // ২ সেকেন্ড পর My Budgets পেজে রিডাইরেক্ট করবে
      setTimeout(() => navigate('/trip-cost/budgets'), 2000);
      
    } catch (error) {
      toast.error(error.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-24 px-4 font-sans">
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* ✅ Top Bar with Back and My Budgets Button */}
        <div className="flex justify-between items-center">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-green transition">
            <ArrowLeft size={16} /> ফিরে যান
          </button>
          <Link to="/trip-cost/budgets" className="text-sm font-bold text-brand-green bg-green-50 dark:bg-green-900/20 px-4 py-2 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/40 transition">
            My Saved Budgets
          </Link>
        </div>

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-brand-green/10 rounded-full mx-auto flex items-center justify-center">
            <Calculator className="text-brand-green" size={32} />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Trip Cost Calculator</h1>
          <p className="text-sm text-gray-500">আপনার ভ্রমণের বাজেট পরিকল্পনা করুন</p>
        </div>

        {/* Trip Info Card */}
        <div className="bg-white dark:bg-gray-900 p-5 md:p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 space-y-4">
          <h2 className="font-bold text-lg text-gray-800 dark:text-white border-b pb-2 dark:border-gray-700">ভ্রমণের তথ্য</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">ভ্রমণের নাম *</label>
              <input type="text" name="tripName" value={form.tripName} onChange={handleChange} placeholder="যেমন: সাজেক ট্রিপ" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">গন্তব্য *</label>
              <input type="text" name="destination" value={form.destination} onChange={handleChange} placeholder="যেমন: রাঙ্গামাটি" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="col-span-2 md:col-span-1">
              <label className="text-xs text-gray-500 flex items-center gap-1 mb-1"><Calendar size={12}/> যাত্রার তারিখ</label>
              <input type="date" name="startDate" value={form.startDate} onChange={handleChange} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="text-xs text-gray-500 flex items-center gap-1 mb-1"><Calendar size={12}/> ফেরার তারিখ</label>
              <input type="date" name="endDate" value={form.endDate} onChange={handleChange} min={form.startDate} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
            </div>
            <div>
              <label className="text-xs text-gray-500 flex items-center gap-1 mb-1"><Users size={12}/> জনসংখ্যা</label>
              <input type="number" name="people" value={form.people} onChange={handleChange} min="1" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
            </div>
            <div>
              <label className="text-xs text-gray-500 flex items-center gap-1 mb-1"><Calendar size={12}/> মোট দিন</label>
              <input type="number" name="days" value={form.days} onChange={handleChange} min="1" readOnly={!!(form.startDate && form.endDate)} className={`w-full px-4 py-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white ${form.startDate && form.endDate ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed text-gray-500' : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'}`} />
            </div>
          </div>
        </div>

        {/* Cost Breakdown Card */}
        <div className="bg-white dark:bg-gray-900 p-5 md:p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 space-y-4">
          <h2 className="font-bold text-lg text-gray-800 dark:text-white border-b pb-2 dark:border-gray-700">খরচের বিবরণ</h2>

          <div>
            <label className="text-xs text-gray-500 flex items-center gap-1 mb-1"><Bus size={12}/> যাতায়াত খরচ (মোট)</label>
            <input type="number" name="transport" value={form.transport} onChange={handleChange} placeholder="৳" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-500 flex items-center gap-1 mb-1"><Hotel size={12}/> হোটেল খরচ (প্রতি রাত)</label>
              <input type="number" name="hotelPerNight" value={form.hotelPerNight} onChange={handleChange} placeholder="৳" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
            </div>
            <div>
              <label className="text-xs text-gray-500 flex items-center gap-1 mb-1"><Utensils size={12}/> খাবার (প্রতিদিন প্রতি জন)</label>
              <input type="number" name="foodPerDay" value={form.foodPerDay} onChange={handleChange} placeholder="৳" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-500 flex items-center gap-1 mb-1"><CheckCircle2 size={12}/> টিকিট, গাইড ও অ্যাক্টিভিটি</label>
              <input type="number" name="activities" value={form.activities} onChange={handleChange} placeholder="৳" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
            </div>
            <div>
              <label className="text-xs text-gray-500 flex items-center gap-1 mb-1"><Wallet size={12}/> অন্যান্য ও জরুরি খরচ</label>
              <input type="number" name="others" value={form.others} onChange={handleChange} placeholder="৳" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
            </div>
          </div>
        </div>

        {/* Result Card */}
        <div className="bg-gradient-to-br from-brand-green to-green-800 p-6 rounded-2xl shadow-lg text-white">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <div>
              <p className="text-sm text-green-100 font-medium">আনুমানিক মোট খরচ</p>
              <h2 className="text-4xl font-extrabold">৳ {totalCost.toLocaleString('en-IN')}</h2>
            </div>
            <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl text-left md:text-right border border-white/20">
              <p className="text-xs text-green-100">জনপ্রতি খরচ</p>
              <h3 className="text-2xl font-bold">৳ {perPersonCost.toLocaleString('en-IN')}</h3>
            </div>
          </div>
          
          <div className="grid grid-cols-4 gap-2 pt-4 border-t border-white/20 text-xs text-center">
            <div><p className="text-green-200 mb-1">যাতায়াত</p><p className="font-semibold text-sm">৳{transportCost.toLocaleString('en-IN')}</p></div>
            <div><p className="text-green-200 mb-1">হোটেল</p><p className="font-semibold text-sm">৳{hotelCost.toLocaleString('en-IN')}</p></div>
            <div><p className="text-green-200 mb-1">খাবার</p><p className="font-semibold text-sm">৳{foodCost.toLocaleString('en-IN')}</p></div>
            <div><p className="text-green-200 mb-1">অন্যান্য</p><p className="font-semibold text-sm">৳{(activitiesCost + othersCost).toLocaleString('en-IN')}</p></div>
          </div>
        </div>

        {/* Save Button */}
        <button 
          onClick={saveBudget} 
          disabled={saving || savedBudget} 
          className="w-full bg-brand-green text-white flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold hover:bg-green-800 transition shadow-md disabled:opacity-70"
        >
          {saving ? 'সেভ হচ্ছে...' : savedBudget ? 'সেভ হয়েছে ✓' : 'বাজেট সেভ করুন'}
        </button>

        {savedBudget && (
          <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-200 dark:border-green-800/30 text-center animate-in fade-in">
            <p className="text-brand-green font-bold text-sm flex items-center justify-center gap-1">
              <CheckCircle2 size={16}/> বাজেট সফলভাবে সেভ হয়েছে!
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">আপনাকে "My Budgets" পেজে নিয়ে যাওয়া হচ্ছে...</p>
          </div>
        )}
      </div>
    </div>
  );
}