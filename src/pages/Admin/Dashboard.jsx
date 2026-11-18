import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, FileText, MapPin, AlertTriangle, Hotel, BookOpen, 
  TrendingUp, Activity, CheckCircle2, ChevronRight, Loader2 
} from 'lucide-react';
import { 
  collection, query, where, getDocs, orderBy, limit, onSnapshot 
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { timeAgo } from '../../lib/dateUtils'; // তোমার ডেট ইউটিলস ফাংশন

export default function AdminDashboard() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  
  const [stats, setStats] = useState({
    users: 0,
    posts: 0,
    destinations: 0,
    pendingDestinations: 0,
    hotels: 0,
    reports: 0
  });

  const [recentUsers, setRecentUsers] = useState([]);

  useEffect(() => {
    // রিয়েল-টাইম ডেটা লোড
    const fetchDashboardData = async () => {
      try {
        // ১. ইউজার, পোস্ট, হোটেল, রিপোর্টের কাউন্ট আনা
        const usersSnap = await getDocs(collection(db, 'users'));
        const postsSnap = await getDocs(collection(db, 'posts'));
        const hotelsSnap = await getDocs(collection(db, 'hotels'));
        const reportsSnap = await getDocs(collection(db, 'reports'));

        setStats(prev => ({
          ...prev,
          users: usersSnap.size,
          posts: postsSnap.size,
          hotels: hotelsSnap.size,
          reports: reportsSnap.size,
        }));

        // ২. সাম্প্রতিক ইউজারদের লিস্ট (সর্বোচ্চ ৫ জন)
        const recentUsersQuery = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(5));
        const recentUsersSnap = await getDocs(recentUsersQuery);
        const usersList = recentUsersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRecentUsers(usersList);

        setLoading(false);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        setLoading(false);
      }
    };

    fetchDashboardData();

    // ৩. ডেস্টিনেশনের রিয়েল-টাইম লিসেনার (যেহেতু এটি ঘন ঘন আপডেট হয়)
    const destQuery = collection(db, 'destinations');
    const unsubDest = onSnapshot(destQuery, (snap) => {
      let approved = 0;
      let pending = 0;
      snap.forEach(doc => {
        if (doc.data().status === 'approved') approved++;
        if (doc.data().status === 'pending') pending++;
      });
      
      setStats(prev => ({
        ...prev,
        destinations: approved,
        pendingDestinations: pending
      }));
    });

    return () => unsubDest();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[70vh]">
        <Loader2 className="animate-spin text-brand-green" size={48} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <Activity className="text-green-600" /> Admin Dashboard
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            স্বাগতম, {profile?.name || 'Admin'}! এখানে আপনার লাইভ পরিসংখ্যান দেখুন।
          </p>
        </div>
        <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/30 px-4 py-2 rounded-xl border border-green-200 dark:border-green-800">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
          </span>
          <span className="text-sm font-bold text-green-700 dark:text-green-400">System Online</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        
        {/* Total Users */}
        <Link to="/admin/users" className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-gray-500 font-semibold mb-1">Total Users</p>
              <h3 className="text-3xl font-bold text-gray-800 dark:text-white">{stats.users}</h3>
            </div>
            <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-xl text-blue-600 dark:text-blue-400">
              <Users size={24} />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-blue-600 font-semibold">
            Manage Users <ChevronRight size={14} />
          </div>
        </Link>

        {/* Total Posts */}
        <Link to="/admin/blogs" className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-gray-500 font-semibold mb-1">Total Posts</p>
              <h3 className="text-3xl font-bold text-gray-800 dark:text-white">{stats.posts}</h3>
            </div>
            <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-xl text-green-600 dark:text-green-400">
              <FileText size={24} />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-green-600 font-semibold">
            Manage Posts <ChevronRight size={14} />
          </div>
        </Link>

        {/* Approved Destinations */}
        <Link to="/admin/destinations" className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-gray-500 font-semibold mb-1">Live Destinations</p>
              <h3 className="text-3xl font-bold text-gray-800 dark:text-white">{stats.destinations}</h3>
            </div>
            <div className="bg-purple-100 dark:bg-purple-900/30 p-3 rounded-xl text-purple-600 dark:text-purple-400">
              <MapPin size={24} />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-purple-600 font-semibold">
            Manage Places <ChevronRight size={14} />
          </div>
          {stats.pendingDestinations > 0 && (
            <div className="absolute top-2 right-2 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-full animate-bounce">
              {stats.pendingDestinations} Pending
            </div>
          )}
        </Link>

        {/* Pending Destinations (Warning Card) */}
        <Link to="/admin/destinations" className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-gray-500 font-semibold mb-1">Pending Approvals</p>
              <h3 className="text-3xl font-bold text-red-500">{stats.pendingDestinations}</h3>
            </div>
            <div className="bg-red-100 dark:bg-red-900/30 p-3 rounded-xl text-red-500">
              <AlertTriangle size={24} />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-red-500 font-semibold">
            Review Submissions <ChevronRight size={14} />
          </div>
        </Link>

        {/* Hotels */}
        <Link to="/admin/hotels" className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-gray-500 font-semibold mb-1">Hotels Listed</p>
              <h3 className="text-3xl font-bold text-gray-800 dark:text-white">{stats.hotels}</h3>
            </div>
            <div className="bg-orange-100 dark:bg-orange-900/30 p-3 rounded-xl text-orange-500">
              <Hotel size={24} />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-orange-500 font-semibold">
            Manage Hotels <ChevronRight size={14} />
          </div>
        </Link>

        {/* Reports */}
        <Link to="/admin/reports" className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-gray-500 font-semibold mb-1">Open Reports</p>
              <h3 className="text-3xl font-bold text-gray-800 dark:text-white">{stats.reports}</h3>
            </div>
            <div className="bg-teal-100 dark:bg-teal-900/30 p-3 rounded-xl text-teal-600">
              <BookOpen size={24} />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-teal-600 font-semibold">
            View Reports <ChevronRight size={14} />
          </div>
        </Link>

      </div>

      {/* Bottom Section: Recent Users & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent Users List */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex justify-between items-center mb-4 border-b pb-3 dark:border-gray-700">
            <h2 className="font-bold text-lg text-gray-800 dark:text-white">নতুন ইউজার</h2>
            <Link to="/admin/users" className="text-sm text-green-600 font-semibold hover:underline">View All</Link>
          </div>
          
          <div className="space-y-4">
            {recentUsers.length === 0 ? (
              <p className="text-center text-gray-500 py-4">কোনো ইউজার পাওয়া যায়নি।</p>
            ) : (
              recentUsers.map(user => (
                <div key={user.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img 
                      src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}&background=random`} 
                      alt={user.name} 
                      className="w-10 h-10 rounded-full object-cover border border-gray-200 dark:border-gray-700"
                    />
                    <div>
                      <p className="font-bold text-sm text-gray-800 dark:text-white">{user.name}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-400">
                    {user.createdAt ? timeAgo(user.createdAt) : 'Recently'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-gradient-to-br from-green-600 to-green-800 rounded-2xl shadow-lg p-6 text-white flex flex-col justify-center">
          <h2 className="font-bold text-xl mb-1">Quick Actions</h2>
          <p className="text-green-100 text-sm mb-6">আপনার প্রয়োজনীয় কাজগুলো দ্রুত সম্পন্ন করুন</p>
          
          <div className="space-y-3">
            <Link to="/admin/destinations" className="flex items-center justify-between bg-white/20 hover:bg-white/30 transition p-3 rounded-xl backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <CheckCircle2 size={20} />
                <span className="font-semibold text-sm">Approve Destinations</span>
              </div>
              <ChevronRight size={18} />
            </Link>
            
            <Link to="/admin/verify" className="flex items-center justify-between bg-white/20 hover:bg-white/30 transition p-3 rounded-xl backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <Users size={20} />
                <span className="font-semibold text-sm">Verify Users</span>
              </div>
              <ChevronRight size={18} />
            </Link>
            
            <Link to="/admin/reports" className="flex items-center justify-between bg-white/20 hover:bg-white/30 transition p-3 rounded-xl backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <AlertTriangle size={20} />
                <span className="font-semibold text-sm">Check Reports & SOS</span>
              </div>
              <ChevronRight size={18} />
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}