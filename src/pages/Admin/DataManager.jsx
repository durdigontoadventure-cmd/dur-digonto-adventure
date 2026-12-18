import { useState, useEffect } from 'react';
import {
  collection, getDocs, doc, deleteDoc, updateDoc, query, where,
  orderBy, limit, serverTimestamp, addDoc, writeBatch, getCountFromServer
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import {
  Database, Download, Upload, Trash2, RefreshCw, BarChart3,
  FileText, Users, MapPin, BookOpen, Hotel, Calendar, Image,
  MessageCircle, Bell, ShieldCheck, AlertTriangle, Clock,
  CheckCircle2, XCircle, Loader2, Search, Filter, Eye,
  TrendingUp, Activity, HardDrive, Layers, ChevronRight,
  Zap, Archive, RotateCcw, FileJson, Save
} from 'lucide-react';
import toast from 'react-hot-toast';

const COLLECTIONS = [
  { name: 'users', label: 'Users', icon: Users, color: 'text-blue-500' },
  { name: 'posts', label: 'Posts', icon: FileText, color: 'text-green-500' },
  { name: 'destinations', label: 'Destinations', icon: MapPin, color: 'text-orange-500' },
  { name: 'blogs', label: 'Blogs', icon: BookOpen, color: 'text-purple-500' },
  { name: 'hotels', label: 'Hotels', icon: Hotel, color: 'text-pink-500' },
  { name: 'events', label: 'Events', icon: Calendar, color: 'text-yellow-500' },
  { name: 'stories', label: 'Stories', icon: Image, color: 'text-red-500' },
  { name: 'notifications', label: 'Notifications', icon: Bell, color: 'text-indigo-500' },
  { name: 'messages', label: 'Messages', icon: MessageCircle, color: 'text-teal-500' },
  { name: 'verificationRequests', label: 'Verifications', icon: ShieldCheck, color: 'text-cyan-500' },
];

export default function DataManager() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [collectionsData, setCollectionsData] = useState([]);
  const [totalStats, setTotalStats] = useState({ users: 0, posts: 0, destinations: 0, blogs: 0 });
  const [processing, setProcessing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);
  const [cleanupStats, setCleanupStats] = useState({
    expiredStories: 0,
    oldNotifications: 0,
    oldMessages: 0,
    rejectedVerifications: 0,
  });

  // ✅ কালেকশন কাউন্ট লোড
  useEffect(() => {
    const fetchOverview = async () => {
      setLoading(true);
      try {
        const results = [];
        for (const col of COLLECTIONS) {
          try {
            const snap = await getCountFromServer(collection(db, col.name));
            results.push({ ...col, count: snap.data().count });
          } catch (err) {
            results.push({ ...col, count: 0 });
          }
        }
        setCollectionsData(results);

        // total stats
        const usersSnap = await getCountFromServer(collection(db, 'users'));
        const postsSnap = await getCountFromServer(collection(db, 'posts'));
        const destSnap = await getCountFromServer(collection(db, 'destinations'));
        const blogsSnap = await getCountFromServer(collection(db, 'blogs'));
        
        setTotalStats({
          users: usersSnap.data().count,
          posts: postsSnap.data().count,
          destinations: destSnap.data().count,
          blogs: blogsSnap.data().count,
        });

        // cleanup stats
        const now = Date.now();
        const storiesSnap = await getDocs(collection(db, 'stories'));
        let expiredStories = 0;
        storiesSnap.forEach(d => {
          const data = d.data();
          const expiresAt = data.expiresAt?.toMillis?.() || data.createdAt?.toMillis?.() + 24 * 60 * 60 * 1000;
          if (expiresAt && expiresAt < now) expiredStories++;
        });

        const notifSnap = await getDocs(collection(db, 'notifications'));
        let oldNotifications = 0;
        const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
        notifSnap.forEach(d => {
          const data = d.data();
          const createdAt = data.createdAt?.toMillis?.() || 0;
          if (createdAt && createdAt < thirtyDaysAgo) oldNotifications++;
        });

        const verifSnap = await getDocs(collection(db, 'verificationRequests'));
        let rejectedVerifications = 0;
        verifSnap.forEach(d => {
          if (d.data().status === 'rejected') rejectedVerifications++;
        });

        setCleanupStats({
          expiredStories,
          oldNotifications,
          oldMessages: 0,
          rejectedVerifications,
        });

      } catch (err) {
        console.error(err);
        toast.error('ডেটা লোড করতে সমস্যা হয়েছে');
      } finally {
        setLoading(false);
      }
    };

    fetchOverview();
  }, []);

  // ✅ অডিট লগ লোড
  useEffect(() => {
    if (activeTab !== 'logs') return;
    const fetchLogs = async () => {
      try {
        const q = query(collection(db, 'dataLogs'), orderBy('timestamp', 'desc'), limit(50));
        const snap = await getDocs(q);
        setAuditLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
      }
    };
    fetchLogs();
  }, [activeTab]);

  // ✅ অডিট লগ সেভ
  const saveAuditLog = async (action, details, affectedCount = 0) => {
    try {
      await addDoc(collection(db, 'dataLogs'), {
        adminId: user.uid,
        adminName: profile?.name || 'Admin',
        action,
        details,
        affectedCount,
        timestamp: serverTimestamp(),
      });
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ এক্সপোর্ট
  const handleExport = async (collectionName) => {
    if (!window.confirm(`"${collectionName}" কালেকশন এক্সপোর্ট করতে চান?`)) return;
    
    setProcessing(true);
    try {
      const snap = await getDocs(collection(db, collectionName));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${collectionName}_export_${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);

      await saveAuditLog('export', `${collectionName} exported`, data.length);
      toast.success(`${data.length}টি ডকুমেন্ট এক্সপোর্ট হয়েছে!`);
    } catch (err) {
      console.error(err);
      toast.error('এক্সপোর্ট করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ সব কালেকশন এক্সপোর্ট
  const handleExportAll = async () => {
    if (!window.confirm('সব কালেকশন একসাথে এক্সপোর্ট করতে চান? এটি সময়সাপেক্ষ হতে পারে।')) return;
    
    setProcessing(true);
    try {
      const allData = {};
      for (const col of COLLECTIONS) {
        try {
          const snap = await getDocs(collection(db, col.name));
          allData[col.name] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (err) {
          allData[col.name] = [];
        }
      }
      
      const blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dur_digonto_full_backup_${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);

      await saveAuditLog('export_all', 'Full backup exported', Object.keys(allData).length);
      toast.success('সম্পূর্ণ ব্যাকআপ এক্সপোর্ট হয়েছে!');
    } catch (err) {
      console.error(err);
      toast.error('এক্সপোর্ট করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ ক্লিনআপ: এক্সপায়ার্ড স্টোরি
  const handleCleanupStories = async () => {
    if (!window.confirm(`${cleanupStats.expiredStories}টি এক্সপায়ার্ড স্টোরি ডিলিট করতে চান?`)) return;
    
    setProcessing(true);
    try {
      const now = Date.now();
      const snap = await getDocs(collection(db, 'stories'));
      const batch = writeBatch(db);
      let count = 0;
      
      snap.forEach(d => {
        const data = d.data();
        const expiresAt = data.expiresAt?.toMillis?.() || data.createdAt?.toMillis?.() + 24 * 60 * 60 * 1000;
        if (expiresAt && expiresAt < now) {
          batch.delete(doc(db, 'stories', d.id));
          count++;
        }
      });
      
      await batch.commit();
      await saveAuditLog('cleanup', `${count} expired stories deleted`, count);
      toast.success(`${count}টি স্টোরি ডিলিট হয়েছে!`);
      setCleanupStats(prev => ({ ...prev, expiredStories: 0 }));
    } catch (err) {
      console.error(err);
      toast.error('ক্লিনআপ করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ ক্লিনআপ: পুরনো নোটিফিকেশন
  const handleCleanupNotifications = async () => {
    if (!window.confirm(`${cleanupStats.oldNotifications}টি পুরনো নোটিফিকেশন ডিলিট করতে চান?`)) return;
    
    setProcessing(true);
    try {
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const snap = await getDocs(collection(db, 'notifications'));
      const batch = writeBatch(db);
      let count = 0;
      
      snap.forEach(d => {
        const data = d.data();
        const createdAt = data.createdAt?.toMillis?.() || 0;
        if (createdAt && createdAt < thirtyDaysAgo) {
          batch.delete(doc(db, 'notifications', d.id));
          count++;
        }
      });
      
      await batch.commit();
      await saveAuditLog('cleanup', `${count} old notifications deleted`, count);
      toast.success(`${count}টি নোটিফিকেশন ডিলিট হয়েছে!`);
      setCleanupStats(prev => ({ ...prev, oldNotifications: 0 }));
    } catch (err) {
      console.error(err);
      toast.error('ক্লিনআপ করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ ক্লিনআপ: রিজেক্টেড ভেরিফিকেশন
  const handleCleanupVerifications = async () => {
    if (!window.confirm(`${cleanupStats.rejectedVerifications}টি রিজেক্টেড ভেরিফিকেশন ডিলিট করতে চান?`)) return;
    
    setProcessing(true);
    try {
      const snap = await getDocs(collection(db, 'verificationRequests'));
      const batch = writeBatch(db);
      let count = 0;
      
      snap.forEach(d => {
        if (d.data().status === 'rejected') {
          batch.delete(doc(db, 'verificationRequests', d.id));
          count++;
        }
      });
      
      await batch.commit();
      await saveAuditLog('cleanup', `${count} rejected verifications deleted`, count);
      toast.success(`${count}টি ভেরিফিকেশন ডিলিট হয়েছে!`);
      setCleanupStats(prev => ({ ...prev, rejectedVerifications: 0 }));
    } catch (err) {
      console.error(err);
      toast.error('ক্লিনআপ করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ বাল্ক অপারেশন: সব pending ডেস্টিনেশন অ্যাপ্রুভ
  const handleBulkApproveDestinations = async () => {
    if (!window.confirm('সব pending ডেস্টিনেশন অ্যাপ্রুভ করতে চান?')) return;
    
    setProcessing(true);
    try {
      const q = query(collection(db, 'destinations'), where('status', '==', 'pending'));
      const snap = await getDocs(q);
      const batch = writeBatch(db);
      let count = 0;
      
      snap.forEach(d => {
        batch.update(doc(db, 'destinations', d.id), {
          status: 'approved',
          approvedAt: serverTimestamp(),
        });
        count++;
      });
      
      await batch.commit();
      await saveAuditLog('bulk_approve', `${count} destinations approved`, count);
      toast.success(`${count}টি ডেস্টিনেশন অ্যাপ্রুভ হয়েছে!`);
    } catch (err) {
      console.error(err);
      toast.error('বাল্ক অ্যাপ্রুভ করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ Danger Zone: কালেকশন ক্লিয়ার
  const handleClearCollection = async (collectionName) => {
    if (!window.confirm(`⚠️ সতর্কতা! "${collectionName}" কালেকশনের সব ডেটা মুছে ফেলতে চান? এটি ফিরিয়ে আনা যাবে না!`)) return;
    if (!window.confirm(`আপনি কি সত্যিই নিশ্চিত? "${collectionName}" এর সব ডকুমেন্ট স্থায়ীভাবে ডিলিট হবে!`)) return;
    
    setProcessing(true);
    try {
      const snap = await getDocs(collection(db, collectionName));
      const batch = writeBatch(db);
      let count = 0;
      
      snap.forEach(d => {
        batch.delete(doc(db, collectionName, d.id));
        count++;
      });
      
      await batch.commit();
      await saveAuditLog('clear_collection', `${collectionName} cleared`, count);
      toast.success(`${count}টি ডকুমেন্ট ডিলিট হয়েছে!`);
      
      // Refresh
      const newSnap = await getCountFromServer(collection(db, collectionName));
      setCollectionsData(prev => prev.map(c => 
        c.name === collectionName ? { ...c, count: newSnap.data().count } : c
      ));
    } catch (err) {
      console.error(err);
      toast.error('ক্লিয়ার করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  const filteredCollections = collectionsData.filter(c =>
    c.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <Database className="text-green-600" /> Data Manager
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Manage, backup, and clean your platform's data</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Users', value: totalStats.users, icon: Users, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Total Posts', value: totalStats.posts, icon: FileText, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20' },
          { label: 'Destinations', value: totalStats.destinations, icon: MapPin, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20' },
          { label: 'Total Blogs', value: totalStats.blogs, icon: BookOpen, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20' },
        ].map((stat, idx) => (
          <div key={idx} className={`${stat.bg} rounded-2xl p-4 border border-gray-100 dark:border-gray-800`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 font-semibold uppercase">{stat.label}</p>
                <p className={`text-2xl font-extrabold ${stat.color}`}>{stat.value}</p>
              </div>
              <stat.icon size={28} className={stat.color} />
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview', icon: Layers },
          { id: 'backup', label: 'Backup', icon: Download },
          { id: 'cleanup', label: 'Cleanup', icon: Trash2 },
          { id: 'bulk', label: 'Bulk Operations', icon: Zap },
          { id: 'danger', label: 'Danger Zone', icon: AlertTriangle },
          { id: 'logs', label: 'Audit Logs', icon: Clock },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === tab.id 
                ? 'border-green-600 text-green-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      {/* ✅ Overview Tab */}
      {activeTab === 'overview' && (
        <>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="কালেকশন খুঁজুন..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-sm dark:text-white"
            />
          </div>

          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="animate-spin text-green-600" size={40} /></div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    <th className="text-left p-4 text-xs font-bold text-gray-500 uppercase">Collection</th>
                    <th className="text-left p-4 text-xs font-bold text-gray-500 uppercase">Documents</th>
                    <th className="text-right p-4 text-xs font-bold text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {filteredCollections.map(col => (
                    <tr key={col.name} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <col.icon size={20} className={col.color} />
                          <div>
                            <p className="font-semibold text-sm text-gray-800 dark:text-white">{col.label}</p>
                            <p className="text-xs text-gray-500 font-mono">{col.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="text-lg font-bold text-gray-800 dark:text-white">{col.count}</span>
                        <span className="text-xs text-gray-500 ml-1">docs</span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleExport(col.name)}
                          disabled={processing}
                          className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-3 py-1.5 rounded-lg font-semibold hover:bg-green-200 dark:hover:bg-green-900/50 transition inline-flex items-center gap-1"
                        >
                          <Download size={12} /> Export
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* ✅ Backup Tab */}
      {activeTab === 'backup' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <Download size={20} className="text-green-600" /> Export Data
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              ডেটা JSON ফরম্যাটে এক্সপোর্ট করুন। এটি ব্যাকআপ হিসেবে ব্যবহার করতে পারবেন।
            </p>
            <button
              onClick={handleExportAll}
              disabled={processing}
              className="bg-green-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-green-700 transition flex items-center gap-2 disabled:opacity-50"
            >
              {processing ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
              সব কালেকশন এক্সপোর্ট করুন
            </button>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <Save size={20} className="text-blue-600" /> Backup Tips
            </h2>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-green-500 mt-0.5 shrink-0" />
                প্রতিদিন বা সপ্তাহে একবার ব্যাকআপ নিন
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-green-500 mt-0.5 shrink-0" />
                ব্যাকআপ ফাইলটি Google Drive বা নিরাপদ স্থানে রাখুন
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-green-500 mt-0.5 shrink-0" />
                বড় পরিবর্তনের আগে অবশ্যই ব্যাকআপ নিন
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle size={16} className="text-yellow-500 mt-0.5 shrink-0" />
                ব্যাকআপে সংবেদনশীল ডেটা (যেমন পাসওয়ার্ড) থাকতে পারে, তাই নিরাপদে রাখুন
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* ✅ Cleanup Tab */}
      {activeTab === 'cleanup' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Expired Stories */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Image size={20} className="text-red-500" />
                  <h3 className="font-bold text-gray-800 dark:text-white">Expired Stories</h3>
                </div>
                <span className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-xs font-bold px-2 py-1 rounded-md">
                  {cleanupStats.expiredStories} found
                </span>
              </div>
              <p className="text-xs text-gray-500 mb-4">২৪ ঘণ্টার পুরনো স্টোরি ডিলিট করুন</p>
              <button
                onClick={handleCleanupStories}
                disabled={processing || cleanupStats.expiredStories === 0}
                className="w-full bg-red-500 text-white py-2 rounded-xl font-semibold text-sm hover:bg-red-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {processing ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                Cleanup
              </button>
            </div>

            {/* Old Notifications */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Bell size={20} className="text-yellow-500" />
                  <h3 className="font-bold text-gray-800 dark:text-white">Old Notifications</h3>
                </div>
                <span className="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 text-xs font-bold px-2 py-1 rounded-md">
                  {cleanupStats.oldNotifications} found
                </span>
              </div>
              <p className="text-xs text-gray-500 mb-4">৩০ দিনের পুরনো নোটিফিকেশন ডিলিট করুন</p>
              <button
                onClick={handleCleanupNotifications}
                disabled={processing || cleanupStats.oldNotifications === 0}
                className="w-full bg-yellow-500 text-white py-2 rounded-xl font-semibold text-sm hover:bg-yellow-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {processing ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                Cleanup
              </button>
            </div>

            {/* Rejected Verifications */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={20} className="text-purple-500" />
                  <h3 className="font-bold text-gray-800 dark:text-white">Rejected Verifications</h3>
                </div>
                <span className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 text-xs font-bold px-2 py-1 rounded-md">
                  {cleanupStats.rejectedVerifications} found
                </span>
              </div>
              <p className="text-xs text-gray-500 mb-4">বাতিল হওয়া ভেরিফিকেশন আবেদন ডিলিট করুন</p>
              <button
                onClick={handleCleanupVerifications}
                disabled={processing || cleanupStats.rejectedVerifications === 0}
                className="w-full bg-purple-500 text-white py-2 rounded-xl font-semibold text-sm hover:bg-purple-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {processing ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                Cleanup
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ✅ Bulk Operations Tab */}
      {activeTab === 'bulk' && (
        <div className="space-y-4">
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-2xl p-4 flex items-start gap-3">
            <AlertTriangle size={20} className="text-yellow-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-400">সতর্কতা</p>
              <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">বাল্ক অপারেশন একসাথে অনেক ডকুমেন্ট পরিবর্তন করে। ব্যবহারের আগে ব্যাকআপ নিন।</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Bulk Approve Destinations */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 size={20} className="text-green-500" />
                <h3 className="font-bold text-gray-800 dark:text-white">Bulk Approve Destinations</h3>
              </div>
              <p className="text-xs text-gray-500 mb-4">সব pending ডেস্টিনেশন একসাথে অ্যাপ্রুভ করুন</p>
              <button
                onClick={handleBulkApproveDestinations}
                disabled={processing}
                className="w-full bg-green-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-green-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {processing ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                Bulk Approve
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ✅ Danger Zone Tab */}
      {activeTab === 'danger' && (
        <div className="space-y-4">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-4 flex items-start gap-3">
            <AlertTriangle size={20} className="text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-800 dark:text-red-400">⚠️ Danger Zone</p>
              <p className="text-xs text-red-700 dark:text-red-300 mt-1">এই অপারেশনগুলো স্থায়ী এবং ফিরিয়ে আনা যায় না। অত্যন্ত সতর্কতার সাথে ব্যবহার করুন।</p>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-red-200 dark:border-red-800">
            <h3 className="font-bold text-red-600 dark:text-red-400 mb-4">Clear Collection</h3>
            <p className="text-sm text-gray-500 mb-4">নিচের যেকোনো কালেকশনের সব ডকুমেন্ট স্থায়ীভাবে ডিলিট করুন।</p>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {COLLECTIONS.map(col => (
                <button
                  key={col.name}
                  onClick={() => handleClearCollection(col.name)}
                  disabled={processing}
                  className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-4 py-2.5 rounded-xl font-semibold text-sm hover:bg-red-200 dark:hover:bg-red-900/50 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Trash2 size={14} /> {col.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ✅ Audit Logs Tab */}
      {activeTab === 'logs' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {auditLogs.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              <Clock size={40} className="mx-auto mb-3 opacity-30" />
              <p>কোনো লগ নেই</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {auditLogs.map(log => (
                <div key={log.id} className="p-4 flex items-start gap-3 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition">
                  <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded-lg">
                    <Activity size={16} className="text-gray-600 dark:text-gray-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">
                      {log.action?.replace('_', ' ').toUpperCase()}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{log.details}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                      <span>👤 {log.adminName}</span>
                      <span>📅 {log.timestamp?.toDate?.().toLocaleString() || 'N/A'}</span>
                      {log.affectedCount > 0 && <span>📊 {log.affectedCount} items</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Processing Overlay */}
      {processing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 flex flex-col items-center gap-3">
            <Loader2 size={32} className="animate-spin text-green-600" />
            <p className="text-sm font-semibold text-gray-800 dark:text-white">প্রসেস হচ্ছে...</p>
          </div>
        </div>
      )}
    </div>
  );
}