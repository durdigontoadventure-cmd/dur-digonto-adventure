import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { Wrench } from 'lucide-react';

import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import BottomNav from '../components/BottomNav';
import SOSButton from '../components/SOSButton';

export default function MainLayout() {
  const { profile } = useAuth(); // user প্রয়োজন নেই, শুধু profile দিয়েই রোল চেক করা যাবে
  const [maintenance, setMaintenance] = useState(false);

  // ✅ Firebase থেকে Maintenance Mode স্ট্যাটাস লাইভ চেক
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'settings', 'system'), (snap) => {
      if (snap.exists()) {
        setMaintenance(snap.data().maintenanceMode || false);
      }
    });
    return () => unsub();
  }, []);

  // ✅ যদি Maintenance Mode অন থাকে এবং ইউজার অ্যাডমিন না হয়, তবে এই স্ক্রিন দেখাবে
  if (maintenance && profile?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
        <div className="text-center bg-white dark:bg-gray-900 p-10 rounded-3xl shadow-xl max-w-md w-full border border-gray-100 dark:border-gray-800">
          <div className="w-20 h-20 bg-brand-orange/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Wrench className="text-brand-orange" size={40} />
          </div>
          <h2 className="text-2xl font-bold text-brand-charcoal dark:text-white mb-2">Under Maintenance</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">
            আমরা বর্তমানে অ্যাপে কিছু নতুন ফিচার যোগ করছি বা আপডেট করছি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন। আপনার ধৈর্যের জন্য ধন্যবাদ!
          </p>
        </div>
      </div>
    );
  }

  // ✅ সাধারণ লেআউট (যখন মেইনটেন্যান্স মোড অফ থাকে বা ইউজার অ্যাডমিন হয়)
  return (
    <div className="min-h-screen bg-dda-bg dark:bg-dda-dark dark:text-white">
      <Navbar />
      <Sidebar />
      <main className="pt-16 lg:pl-64 pb-20 lg:pb-6 min-h-screen">
        <Outlet />
      </main>
      <BottomNav />
      <SOSButton />
    </div>
  );
}