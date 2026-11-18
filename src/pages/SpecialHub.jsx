import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { 
  collection, query, where, getDocs, addDoc, serverTimestamp, 
  onSnapshot, orderBy, limit 
} from 'firebase/firestore';
import { 
  Sparkles, History, BrainCircuit, AlertTriangle, 
  Send, Loader2, MapPin, Calendar, Clock, ChevronRight 
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function SpecialHub() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState('memory');
  const [loading, setLoading] = useState(false);

  // --- 1. MEMORY LANE STATE ---
  const [memories, setMemories] = useState([]);

  // --- 2. AI PLANNER STATE ---
  const [aiPrompt, setAiPrompt] = useState({ place: '', days: '3', budget: '5000', vibe: 'Adventure' });
  const [aiResult, setAiResult] = useState(null);

  // --- 3. ROAD ALERTS STATE ---
  const [alerts, setAlerts] = useState([]);
  const [newAlert, setNewAlert] = useState({ type: 'Traffic', location: '', description: '' });

  // ✅ MEMORY LANE লজিক (আজকের তারিখের সাথে আগের জার্নাল ম্যাচ করা)
  useEffect(() => {
    if (!user) return;
    const fetchMemories = async () => {
      try {
        const q = query(collection(db, 'journals'), where('userId', '==', user.uid));
        const snap = await getDocs(q);
        const allJournals = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        
        const today = new Date();
        const todayMonthDay = `${today.getMonth() + 1}-${today.getDate()}`;

        // আগের বছরের একই দিনের জার্নাল ফিল্টার
        const matched = allJournals.filter(j => {
          if (!j.startDate) return false;
          const jDate = new Date(j.startDate);
          const jMonthDay = `${jDate.getMonth() + 1}-${jDate.getDate()}`;
          return jMonthDay === todayMonthDay;
        });
        setMemories(matched);
      } catch (error) {
        console.error(error);
      }
    };
    fetchMemories();
  }, [user]);

  // ✅ ROAD ALERTS লজিক (রিয়েল-টাইম লিসেনার)
  useEffect(() => {
    const q = query(collection(db, 'roadAlerts'), orderBy('createdAt', 'desc'), limit(10));
    const unsub = onSnapshot(q, (snap) => {
      setAlerts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, []);

  // ✅ AI জেনারেটর (ডেমো লজিক)
  const generateAIPlan = (e) => {
    e.preventDefault();
    if (!aiPrompt.place) return toast.error('গন্তব্যের নাম লিখুন');
    setLoading(true);
    
    setTimeout(() => {
      const itinerary = [
        { day: 1, plan: `${aiPrompt.place} পৌঁছে হোটেলে চেক-ইন করুন। বিকেলে স্থানীয় দর্শনীয় স্থান ঘুরে দেখুন। রাতে স্থানীয় খাবার উপভোগ করুন।` },
        { day: 2, plan: `সকালে ${aiPrompt.vibe} অ্যাক্টিভিটিজ (যেমন ট্রেকিং বা নৌকা ভ্রমণ) করুন। দুপুরে বাজেটের মধ্যে (৳${aiPrompt.budget / aiPrompt.days}) খাবার খান।` },
        { day: 3, plan: `সকালে কাছাকাছি বাজার বা স্পট ভিজিট করুন। দুপুরে চেক-আউট করে ঢাকার উদ্দেশ্যে রওনা দিন।` }
      ];
      setAiResult(itinerary);
      setLoading(false);
      toast.success('এআই ট্রিপ প্ল্যান তৈরি হয়েছে!');
    }, 1500);
  };

  // ✅ নতুন অ্যালার্ট পোস্ট করা
  const submitAlert = async (e) => {
    e.preventDefault();
    if (!newAlert.location || !newAlert.description) return toast.error('সব ঘর পূরণ করুন');
    try {
      await addDoc(collection(db, 'roadAlerts'), {
        ...newAlert,
        authorName: profile?.name || 'User',
        createdAt: serverTimestamp(),
      });
      toast.success('অ্যালার্ট পোস্ট হয়েছে!');
      setNewAlert({ type: 'Traffic', location: '', description: '' });
    } catch (error) {
      toast.error('পোস্ট করতে সমস্যা হয়েছে');
    }
  };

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
          
          {memories.length > 0 ? (
            memories.map(m => (
              <div key={m.id} className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                <h3 className="font-bold text-brand-charcoal dark:text-white">{m.title}</h3>
                <p className="text-sm text-brand-stone mt-1">📍 {m.place}</p>
                <p className="text-xs text-brand-green mt-2 font-semibold">১ বছর আগে আজকের দিনে</p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 line-clamp-2">{m.story}</p>
              </div>
            ))
          ) : (
            <div className="text-center py-10 bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800">
              <History size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500">আজকের দিনে গত বছরের কোনো ভ্রমণের স্মৃতি নেই।</p>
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
            <form onSubmit={generateAIPlan} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-brand-stone">কোথায় যেতে চান?</label>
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
                <input type="number" className="input mt-1 w-full" value={aiPrompt.budget} onChange={e => setAiPrompt({...aiPrompt, budget: e.target.value})} />
              </div>
              <div>
                <label className="text-xs text-brand-stone">ভ্রমণের ধরন</label>
                <select className="input mt-1 w-full" value={aiPrompt.vibe} onChange={e => setAiPrompt({...aiPrompt, vibe: e.target.value})}>
                  <option value="Adventure">Adventure</option>
                  <option value="Relaxing">Relaxing</option>
                  <option value="Family">Family</option>
                </select>
              </div>
              <button type="submit" disabled={loading} className="md:col-span-2 bg-brand-green text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 mt-2 hover:bg-green-800 transition">
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />} প্ল্যান তৈরি করুন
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
                    <p className="font-bold text-sm text-brand-charcoal dark:text-white">Day {item.day}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{item.plan}</p>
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
          {/* পোস্ট ফর্ম */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm">
            <h2 className="font-bold text-lg mb-4 text-brand-charcoal dark:text-white">নতুন অ্যালার্ট দিন</h2>
            <form onSubmit={submitAlert} className="space-y-4">
              <select className="input w-full" value={newAlert.type} onChange={e => setNewAlert({...newAlert, type: e.target.value})}>
                <option value="Traffic">যানজট (Traffic)</option>
                <option value="Landslide">ল্যান্ডস্লাইড</option>
                <option value="Accident">দুর্ঘটনা</option>
                <option value="Weather">খারাপ আবহাওয়া</option>
              </select>
              <input className="input w-full" placeholder="কোথায় ঘটেছে? (যেমন: রাঙ্গামাটি রোড)" value={newAlert.location} onChange={e => setNewAlert({...newAlert, location: e.target.value})} />
              <textarea className="input w-full min-h-[80px]" placeholder="বিস্তারিত লিখুন..." value={newAlert.description} onChange={e => setNewAlert({...newAlert, description: e.target.value})} />
              <button type="submit" className="w-full bg-brand-orange text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2">
                <Send size={16} /> অ্যালার্ট পোস্ট করুন
              </button>
            </form>
          </div>

          {/* অ্যালার্ট লিস্ট */}
          <div className="space-y-3">
            <h2 className="font-bold text-lg text-brand-charcoal dark:text-white">লাইভ অ্যালার্ট</h2>
            {alerts.length > 0 ? alerts.map(a => (
              <div key={a.id} className="bg-white dark:bg-gray-900 rounded-xl p-4 border-l-4 border-l-red-500 shadow-sm">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-bold text-red-500 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded">{a.type}</span>
                  <span className="text-[10px] text-gray-400">কিছুক্ষণ আগে</span>
                </div>
                <p className="font-bold text-sm text-brand-charcoal dark:text-white mt-2 flex items-center gap-1"><MapPin size={12}/> {a.location}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{a.description}</p>
                <p className="text-xs text-brand-stone mt-2">রিপোর্ট করেছেন: {a.authorName}</p>
              </div>
            )) : (
              <div className="text-center py-10 bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800">
                <p className="text-gray-500">কোনো অ্যালার্ট নেই।</p>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}