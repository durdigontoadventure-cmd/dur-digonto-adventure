import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Settings, Loader2, Save, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminSettings() {
  const [maintenance, setMaintenance] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'system'));
        if (snap.exists()) {
          setMaintenance(snap.data().maintenanceMode || false);
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
        toast.error('সেটিংস লোড করতে সমস্যা হয়েছে (Permission Issue)');
      } finally {
        // ✅ এরর হোক বা না হোক, লোডিং অবশ্যই বন্ধ হবে
        setLoading(false); 
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'system'), { maintenanceMode: maintenance }, { merge: true });
      toast.success(maintenance ? 'মেইনটেন্যান্স মোড চালু হয়েছে!' : 'মেইনটেন্যান্স মোড বন্ধ হয়েছে!');
    } catch (error) {
      console.error(error);
      toast.error('সেটিংস আপডেট করতে সমস্যা হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  // ✅ লোডিং স্পিনারটি স্ক্রিনের একদম মাঝখানে বসানোর জন্য ফিক্স
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-brand-green" size={40} />
          <p className="text-sm text-brand-stone font-medium">লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4 pt-20 pb-24 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
          <Settings className="text-brand-green" size={28} /> System Settings
        </h1>
        <p className="text-sm text-brand-stone mt-1">অ্যাপের গ্লোবাল সেটিংস কন্ট্রোল করুন</p>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm space-y-6">
        
        {/* Maintenance Mode Toggle */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/30">
          <div>
            <h3 className="font-bold text-lg text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle size={20} /> Maintenance Mode
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 max-w-md">
              এটি চালু করলে সাধারণ ইউজাররা অ্যাপে ঢুকলে "Under Maintenance" মেসেজ দেখবে। (আপনি অ্যাডমিন হিসেবে সবকিছু দেখতে পাবেন)।
            </p>
          </div>
          <button
            onClick={() => setMaintenance(!maintenance)}
            className={`w-16 h-8 rounded-full transition-all relative flex-shrink-0 ${maintenance ? 'bg-red-500' : 'bg-gray-300 dark:bg-gray-700'}`}
          >
            <span className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all shadow-md ${maintenance ? 'left-9' : 'left-1'}`} />
          </button>
        </div>

        {/* Save Button */}
        <button 
          onClick={handleSave} 
          disabled={saving} 
          className={`w-full py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition shadow-md disabled:opacity-50 ${
            maintenance ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-brand-green hover:bg-green-800 text-white'
          }`}
        >
          {saving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />} 
          {saving ? 'সেভ হচ্ছে...' : 'সেটিংস সেভ করুন'}
        </button>
      </div>
    </div>
  );
}