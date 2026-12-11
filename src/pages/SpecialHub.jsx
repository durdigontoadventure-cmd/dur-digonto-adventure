import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { 
  collection, query, where, getDocs, addDoc, serverTimestamp, 
  onSnapshot, orderBy, limit 
} from 'firebase/firestore';
import { 
  Sparkles, History, BrainCircuit, AlertTriangle, 
  Send, Loader2, MapPin, Calendar, Clock, AlertCircle, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { timeAgo } from '../lib/dateUtils';

// ✅ Alert Types with Expiry Hours
const ALERT_TYPES = {
  Traffic: { label: 'যানজট', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20', expiryHours: 4 },
  Accident: { label: 'দুর্ঘটনা', color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20', expiryHours: 8 },
  Landslide: { label: 'ল্যান্ডস্লাইড', color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20', expiryHours: 24 },
  Weather: { label: 'আবহাওয়া', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20', expiryHours: 12 },
  Flood: { label: 'বন্যা', color: 'text-teal-600', bg: 'bg-teal-50 dark:bg-teal-900/20', expiryHours: 48 },
};

// ✅ Dynamic AI Plan Generator
const generateDynamicPlan = (place, days, budget, vibe) => {
  const numDays = parseInt(days) || 3;
  const totalBudget = parseInt(budget) || 5000;
  const perDayBudget = Math.round(totalBudget / numDays);
  
  const vibeActivities = {
    Adventure: 'ট্রেকিং, হাইকিং, নৌকা ভ্রমণ',
    Relaxing: 'প্রকৃতি দর্শন, ক্যাফে, স্পা',
    Family: 'পার্ক, জাদুঘর, পরিবার-বান্ধব স্পট',
  };
  const activity = vibeActivities[vibe] || vibeActivities.Adventure;

  const plans = [];
  for (let i = 1; i <= numDays; i++) {
    if (i === 1) {
      plans.push({ 
        day: i, 
        title: 'আগমন ও চেক-ইন',
        morning: `${place} পৌঁছান`,
        afternoon: 'হোটেলে চেক-ইন ও বিশ্রাম',
        evening: 'স্থানীয় বাজার ও খাবার',
        cost: Math.round(perDayBudget * 0.8)
      });
    } else if (i === numDays) {
      plans.push({ 
        day: i, 
        title: 'বিদায় ও প্রত্যাবর্তন',
        morning: 'সকালের নাস্তা',
        afternoon: 'চেক-আউট ও শেষ মুহূর্তের কেনাকাটা',
        evening: 'নিজ গন্তব্যে ফিরে যান',
        cost: Math.round(perDayBudget * 0.6)
      });
    } else {
      plans.push({ 
        day: i, 
        title: `${vibe} দিন`,
        morning: `${activity.split(',')[0] || 'স্থানীয় দর্শনীয় স্থান'} ভ্রমণ`,
        afternoon: `দুপুরের খাবার (বাজেট: ৳${Math.round(perDayBudget * 0.3)})`,
        evening: `${activity.split(',')[1] || 'স্থানীয় সংস্কৃতি'} উপভোগ`,
        cost: perDayBudget
      });
    }
  }
  return plans;
};

export default function SpecialHub() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState('memory');

  // --- 1. MEMORY LANE STATE ---
  const [memories, setMemories] = useState([]);
  const [memoryLoading, setMemoryLoading] = useState(true);
  const [memoryError, setMemoryError] = useState(null);

  // --- 2. AI PLANNER STATE ---
  const [aiPrompt, setAiPrompt] = useState({ place: '', days: '3', budget: '5000', vibe: 'Adventure' });
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  // --- 3. ROAD ALERTS STATE ---
  const [alerts, setAlerts] = useState([]);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [alertsError, setAlertsError] = useState(null);
  const [newAlert, setNewAlert] = useState({ type: 'Traffic', location: '', description: '' });
  const [submittingAlert, setSubmittingAlert] = useState(false);

  // ✅ MEMORY LANE (Loading & Error Handling)
  useEffect(() => {
    if (!user) {
      setMemoryLoading(false);
      return;
    }
    
    const fetchMemories = async () => {
      setMemoryLoading(true);
      setMemoryError(null);
      try {
        const q = query(collection(db, 'journals'), where('userId', '==', user.uid), limit(20));
        const snap = await getDocs(q);
        const allJournals = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        
        const today = new Date();
        const todayMonthDay = `${today.getMonth() + 1}-${today.getDate()}`;

        const matched = allJournals.filter(j => {
          if (!j.startDate) return false;
          const jDate = j.startDate?.toDate?.() || new Date(j.startDate);
          const jMonthDay = `${jDate.getMonth() + 1}-${jDate.getDate()}`;
          return jMonthDay === todayMonthDay;
        });
        setMemories(matched);
      } catch (error) {
        console.error(error);
        setMemoryError('স্মৃতি লোড করতে সমস্যা হয়েছে');
      } finally {
        setMemoryLoading(false);
      }
    };
    fetchMemories();
  }, [user]);

  // ✅ ROAD ALERTS (Loading & Error Handling)
  useEffect(() => {
    setAlertsLoading(true);
    const q = query(collection(db, 'roadAlerts'), orderBy('createdAt', 'desc'), limit(20));
    const unsub = onSnapshot(q, (snap) => {
      setAlerts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setAlertsLoading(false);
    }, (err) => {
      console.error("Alert error:", err);
      setAlertsError('অ্যালার্ট লোড করতে সমস্যা হয়েছে');
      setAlertsLoading(false);
    });
    return unsub;
  }, []);

  // ✅ AI Plan Generate (Dynamic)
  const handleAIGenerate = (e) => {
    e.preventDefault();
    if (!aiPrompt.place.trim()) return toast.error('গন্তব্যের নাম লিখুন');
    if (Number(aiPrompt.budget) <= 0) return toast.error('সঠিক বাজেট দিন');
    
    setAiLoading(true);
    setTimeout(() => {
      const plan = generateDynamicPlan(aiPrompt.place, aiPrompt.days, aiPrompt.budget, aiPrompt.vibe);
      setAiResult(plan);
      setAiLoading(false);
      toast.success('ট্রিপ প্ল্যান তৈরি হয়েছে!');
    }, 1200);
  };

  // ✅ Submit Alert (Validation + Author ID)
  const submitAlert = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('অ্যালার্ট পোস্ট করতে লগইন করুন');
    
    const location = newAlert.location.trim();
    const description = newAlert.description.trim();
    
    if (!location || !description) return toast.error('সব ঘর পূরণ করুন');
    if (location.length > 150) return toast.error('লোকেশন ১৫০ অক্ষরের কম হতে হবে');
    if (description.length > 1000) return toast.error('বিবরণ ১০০০ অক্ষরের কম হতে হবে');
    
    setSubmittingAlert(true);
    try {
      const now = new Date();
      const expiryHours = ALERT_TYPES[newAlert.type]?.expiryHours || 4;
      const expiresAt = new Date(now.getTime() + expiryHours * 60 * 60 * 1000);
      
      await addDoc(collection(db, 'roadAlerts'), {
        authorId: user.uid,
        authorName: profile?.name || 'User',
        authorAvatar: profile?.avatar || '',
        type: newAlert.type,
        location,
        description,
        createdAt: serverTimestamp(),
        expiresAt: expiresAt,
        status: 'active',
        verified: false,
      });
      
      toast.success('অ্যালার্ট পোস্ট হয়েছে!');
      setNewAlert({ type: 'Traffic', location: '', description: '' });
    } catch (error) {
      toast.error('পোস্ট করতে সমস্যা হয়েছে');
    } finally {
      setSubmittingAlert(false);
    }
  };

  // ✅ Alert Expiry Check
  const activeAlerts = useMemo(() => {
    const now = new Date();
    return alerts.filter(a => {
      if (!a.expiresAt) return true;
      const expDate = a.expiresAt?.toDate?.() || new Date(a.expiresAt);
      return expDate > now;
    });
  }, [alerts]);

  return (
    <div className="max-w-4xl mx-auto p-4 pt-20 pb-24 space-y-6">
      
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-brand-charcoal dark:text-white flex items-center justify-center gap-2">
          <Sparkles className="text-brand-orange" size={32} /> Special Features
        </h1>
        <p className="text-sm text-brand-stone mt-1">আমাদের এক্সক্লুসিভ ফিচারগুলো এক্সপ্লোর করুন</p>
      </div>

      {/* Tabs */}
      <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl mb-6">
        <button onClick={() => setActiveTab('memory')} className={`flex-1 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition ${activeTab === 'memory' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}>
          <History size={16} /> Memory Lane
        </button>
        <button onClick={() => setActiveTab('ai')} className={`flex-1 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition ${activeTab === 'ai' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}>
          <BrainCircuit size={16} /> AI Planner
        </button>
        <button onClick={() => setActiveTab('alerts')} className={`flex-1 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition ${activeTab === 'alerts' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}>
          <AlertTriangle size={16} /> Road Alerts
        </button>
      </div>

      {/* --- 1. MEMORY LANE TAB --- */}
      {activeTab === 'memory' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl p-6 text-white shadow-md">
            <h2 className="text-xl font-bold mb-2">On This Day</h2>
            <p className="text-sm text-white/90">আজকের দিনে (গত বছরগুলোতে) আপনার ভ্রমণের স্মৃতিচারণ।</p>
          </div>
          
          {memoryLoading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-green" size={32} /></div>
          ) : memoryError ? (
            <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-2xl text-center">
              <p className="text-red-600 text-sm mb-2">{memoryError}</p>
              <button onClick={() => window.location.reload()} className="text-xs text-brand-green font-bold flex items-center gap-1 mx-auto">
                <RefreshCw size={12} /> আবার চেষ্টা করুন
              </button>
            </div>
          ) : memories.length > 0 ? (
            memories.map(m => (
              <div key={m.id} className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                <h3 className="font-bold text-brand-charcoal dark:text-white">{m.title}</h3>
                <p className="text-sm text-brand-stone mt-1 flex items-center gap-1"><MapPin size={12}/> {m.place}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 line-clamp-2">{m.story}</p>
                <p className="text-xs text-brand-green mt-2 font-semibold">আজকের দিনে</p>
              </div>
            ))
          ) : (
            <div className="text-center py-10 bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800">
              <History size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500">আজকের দিনে কোনো স্মৃতি নেই।</p>
            </div>
          )}
        </div>
      )}

      {/* --- 2. AI PLANNER TAB --- */}
      {activeTab === 'ai' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
            <h2 className="font-bold text-lg mb-4 flex items-center gap-2 text-brand-charcoal dark:text-white">
              <BrainCircuit className="text-brand-green" /> AI Trip Planner
            </h2>
            <form onSubmit={handleAIGenerate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-brand-stone">কোথায় যেতে চান?</label>
                <input className="input mt-1 w-full" placeholder="যেমন: সাজেক" value={aiPrompt.place} onChange={e => setAiPrompt({...aiPrompt, place: e.target.value})} />
              </div>
              <div>
                <label className="text-xs text-brand-stone">কত দিনের ট্রিপ?</label>
                <select className="input mt-1 w-full" value={aiPrompt.days} onChange={e => setAiPrompt({...aiPrompt, days: e.target.value})}>
                  <option value="1">১ দিন</option>
                  <option value="2">২ দিন</option>
                  <option value="3">৩ দিন</option>
                  <option value="5">৫ দিন</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-brand-stone">বাজেট (৳)</label>
                <input type="number" min="100" className="input mt-1 w-full" value={aiPrompt.budget} onChange={e => setAiPrompt({...aiPrompt, budget: e.target.value})} />
              </div>
              <div>
                <label className="text-xs text-brand-stone">ভ্রমণের ধরন</label>
                <select className="input mt-1 w-full" value={aiPrompt.vibe} onChange={e => setAiPrompt({...aiPrompt, vibe: e.target.value})}>
                  <option value="Adventure">Adventure</option>
                  <option value="Relaxing">Relaxing</option>
                  <option value="Family">Family</option>
                </select>
              </div>
              <button type="submit" disabled={aiLoading} className="md:col-span-2 bg-brand-green text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 mt-2 hover:bg-green-800 transition">
                {aiLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />} 
                {aiLoading ? 'তৈরি হচ্ছে...' : 'প্ল্যান তৈরি করুন'}
              </button>
            </form>
          </div>

          {aiResult && (
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-brand-green/30 shadow-sm">
              <h3 className="font-bold text-brand-green mb-4">আপনার কাস্টম ইটিনারারি</h3>
              <div className="space-y-4 relative border-l-2 border-brand-green/30 ml-2 pl-4">
                {aiResult.map((item, i) => (
                  <div key={i} className="relative">
                    <div className="absolute -left-[23px] top-1 w-3 h-3 bg-brand-green rounded-full border-2 border-white dark:border-gray-900"></div>
                    <p className="font-bold text-sm text-brand-charcoal dark:text-white">Day {item.day}: {item.title}</p>
                    <div className="mt-1 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                      <p>🌅 {item.morning}</p>
                      <p>☀️ {item.afternoon}</p>
                      <p>🌙 {item.evening}</p>
                      <p className="text-xs text-brand-green font-semibold">💰 আনুমানিক খরচ: ৳{item.cost}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* --- 3. ROAD ALERTS TAB --- */}
      {activeTab === 'alerts' && (
        <div className="grid md:grid-cols-2 gap-6 animate-in fade-in">
          {/* Form */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
            <h2 className="font-bold text-lg mb-4 text-brand-charcoal dark:text-white">নতুন অ্যালার্ট দিন</h2>
            <form onSubmit={submitAlert} className="space-y-4">
              <select className="input w-full" value={newAlert.type} onChange={e => setNewAlert({...newAlert, type: e.target.value})}>
                {Object.entries(ALERT_TYPES).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
              </select>
              <input className="input w-full" maxLength={150} placeholder="কোথায় ঘটেছে? (যেমন: রাঙ্গামাটি রোড)" value={newAlert.location} onChange={e => setNewAlert({...newAlert, location: e.target.value})} />
              <textarea className="input w-full min-h-[80px]" maxLength={1000} placeholder="বিস্তারিত লিখুন..." value={newAlert.description} onChange={e => setNewAlert({...newAlert, description: e.target.value})} />
              <button type="submit" disabled={submittingAlert} className="w-full bg-brand-orange text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                {submittingAlert ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} 
                {submittingAlert ? 'পোস্ট হচ্ছে...' : 'অ্যালার্ট পোস্ট করুন'}
              </button>
            </form>
          </div>

          {/* List */}
          <div className="space-y-3">
            <h2 className="font-bold text-lg text-brand-charcoal dark:text-white">লাইভ অ্যালার্ট ({activeAlerts.length})</h2>
            {alertsLoading ? (
              <div className="flex justify-center py-6"><Loader2 className="animate-spin text-brand-green" size={24} /></div>
            ) : alertsError ? (
              <p className="text-red-500 text-sm text-center">{alertsError}</p>
            ) : activeAlerts.length > 0 ? (
              activeAlerts.map(a => {
                const typeInfo = ALERT_TYPES[a.type] || ALERT_TYPES.Traffic;
                return (
                  <div key={a.id} className={`bg-white dark:bg-gray-900 rounded-xl p-4 border-l-4 shadow-sm ${typeInfo.bg}`}>
                    <div className="flex justify-between items-start">
                      <span className={`text-xs font-bold px-2 py-1 rounded ${typeInfo.color} ${typeInfo.bg}`}>{typeInfo.label}</span>
                      <span className="text-[10px] text-gray-400">{a.createdAt ? timeAgo(a.createdAt) : 'কিছুক্ষণ আগে'}</span>
                    </div>
                    <p className="font-bold text-sm text-brand-charcoal dark:text-white mt-2 flex items-center gap-1"><MapPin size={12}/> {a.location}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{a.description}</p>
                    <p className="text-xs text-brand-stone mt-2">রিপোর্ট: {a.authorName}</p>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-10 bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800">
                <p className="text-gray-500">কোনো সক্রিয় অ্যালার্ট নেই।</p>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}