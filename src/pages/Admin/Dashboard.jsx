import { useState, useEffect } from 'react';
import { Users, BookOpen, MapPin, ShieldCheck, TrendingUp } from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';

export default function AdminDashboard() {
  const [stats, setStats] = useState({ users: 0, blogs: 0, destinations: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // ১. ইউজার সংখ্যা
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setStats(prev => ({ ...prev, users: snap.size }));
    });

    // ২. ব্লগ সংখ্যা
    const unsubBlogs = onSnapshot(collection(db, 'blogs'), (snap) => {
      setStats(prev => ({ ...prev, blogs: snap.size }));
    });

    // ৩. ডেস্টিনেশন সংখ্যা (শুধুমাত্র approved)
    const unsubDest = onSnapshot(collection(db, 'destinations'), (snap) => {
      // সব ডেস্টিনেশন গুনতে চাইলে snap.size, অথবা approved গুনতে filter করতে পারেন
      setStats(prev => ({ ...prev, destinations: snap.size }));
    });

    setLoading(false);

    return () => {
      unsubUsers();
      unsubBlogs();
      unsubDest();
    };
  }, []);

  const cards = [
    { title: 'Total Users', count: stats.users, icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { title: 'Total Blogs', count: stats.blogs, icon: BookOpen, color: 'text-green-500', bg: 'bg-green-500/10' },
    { title: 'Destinations', count: stats.destinations, icon: MapPin, color: 'text-orange-500', bg: 'bg-orange-500/10' },
  ];

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
          <ShieldCheck className="text-green-600" size={28} /> Admin Dashboard
        </h1>
        <p className="text-gray-500 mt-1 text-sm">Welcome back! Here's an overview of your platform.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {cards.map((card, idx) => (
          <div key={idx} className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4">
            <div className={`p-4 rounded-xl ${card.bg} ${card.color}`}>
              <card.icon size={28} />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{card.title}</p>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-white">{card.count}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Placeholder for recent activity or charts */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
        <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4">
          <TrendingUp className="text-blue-500" size={20} /> Quick Overview
        </h2>
        <p className="text-gray-500 text-sm">More analytics and charts will appear here soon.</p>
      </div>
    </div>
  );
}