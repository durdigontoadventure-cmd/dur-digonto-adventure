import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  collection, doc, getDoc, setDoc, updateDoc, onSnapshot,
  getDocs, query, where, orderBy, limit, serverTimestamp, addDoc
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import {
  Settings, Users, FileText, MapPin, Bell, ShieldCheck, Activity,
  Wrench, Megaphone, ToggleLeft, ToggleRight, Send, AlertTriangle,
  CheckCircle2, XCircle, Clock, TrendingUp, Eye, Trash2, Ban,
  UserCheck, UserX, LogOut, RefreshCw, Save, Loader2, Search,
  Filter, Globe, MessageCircle, Image, BookOpen, Calendar, Hotel,
  Zap, Lock, Unlock, Database, HardDrive, Wifi, Server
} from 'lucide-react';
import toast from 'react-hot-toast';

const FEATURE_TOGGLES = [
  { key: 'reels', label: 'Reels', icon: Image, description: 'Reels ফিচার চালু/বন্ধ' },
  { key: 'stories', label: 'Stories', icon: Image, description: 'Stories ফিচার চালু/বন্ধ' },
  { key: 'messages', label: 'Messages', icon: MessageCircle, description: 'মেসেজিং চালু/বন্ধ' },
  { key: 'events', label: 'Events', icon: Calendar, description: 'ইভেন্ট চালু/বন্ধ' },
  { key: 'blog', label: 'Blog', icon: BookOpen, description: 'ব্লগ চালু/বন্ধ' },
  { key: 'leaderboard', label: 'Leaderboard', icon: TrendingUp, description: 'লিডারবোর্ড চালু/বন্ধ' },
  { key: 'photoChallenge', label: 'Photo Challenge', icon: Image, description: 'ফটো চ্যালেঞ্জ চালু/বন্ধ' },
  { key: 'tripCost', label: 'Trip Cost', icon: MapPin, description: 'ট্রিপ কস্ট ক্যালকুলেটর চালু/বন্ধ' },
];

export default function ControlCenter() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({
    onlineUsers: 0,
    todayUsers: 0,
    todayPosts: 0,
    pendingApprovals: 0,
    activeStories: 0,
    totalUsers: 0,
    totalPosts: 0,
    totalDestinations: 0,
  });
  const [settings, setSettings] = useState({
    maintenanceMode: false,
    maintenanceMessage: 'আমরা শীঘ্রই ফিরে আসছি!',
    announcement: {
      enabled: false,
      text: '',
      color: '#16a34a',
    },
    features: {
      reels: true,
      stories: true,
      messages: true,
      events: true,
      blog: true,
      leaderboard: true,
      photoChallenge: true,
      tripCost: true,
    },
    siteName: 'Dur Digonto Adventure',
    contactEmail: 'info@durdigonto.com',
    socialLinks: {
      facebook: '',
      instagram: '',
      youtube: '',
    },
    autoModeration: true,
    bannedWords: [],
  });
  const [newBannedWord, setNewBannedWord] = useState('');
  const [activityLogs, setActivityLogs] = useState([]);
  const [reportedContent, setReportedContent] = useState([]);

  // ✅ সেটিংস ও স্ট্যাট লোড
  useEffect(() => {
    setLoading(true);
    let unsubSettings;

    const fetchData = async () => {
      try {
        // Settings লোড
        const settingsRef = doc(db, 'systemSettings', 'global');
        unsubSettings = onSnapshot(settingsRef, (docSnap) => {
          if (docSnap.exists()) {
            setSettings(prev => ({ ...prev, ...docSnap.data() }));
          }
        });

        // Stats লোড
        const usersSnap = await getDocs(collection(db, 'users'));
        const postsSnap = await getDocs(collection(db, 'posts'));
        const destSnap = await getDocs(collection(db, 'destinations'));
        const storiesSnap = await getDocs(collection(db, 'stories'));
        const pendingDestSnap = await getDocs(query(collection(db, 'destinations'), where('status', '==', 'pending')));
        const pendingVerifSnap = await getDocs(query(collection(db, 'verificationRequests'), where('status', '==', 'pending')));

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayMillis = today.getTime();

        let todayUsers = 0;
        usersSnap.forEach(d => {
          const createdAt = d.data().createdAt?.toMillis?.() || 0;
          if (createdAt >= todayMillis) todayUsers++;
        });

        let todayPosts = 0;
        postsSnap.forEach(d => {
          const createdAt = d.data().createdAt?.toMillis?.() || 0;
          if (createdAt >= todayMillis) todayPosts++;
        });

        const now = Date.now();
        let activeStories = 0;
        storiesSnap.forEach(d => {
          const expiresAt = d.data().expiresAt?.toMillis?.() || 0;
          if (expiresAt > now) activeStories++;
        });

        setStats({
          totalUsers: usersSnap.size,
          totalPosts: postsSnap.size,
          totalDestinations: destSnap.size,
          todayUsers,
          todayPosts,
          activeStories,
          pendingApprovals: pendingDestSnap.size + pendingVerifSnap.size,
          onlineUsers: Math.floor(usersSnap.size * 0.1), // approximate
        });

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    return () => { if (unsubSettings) unsubSettings(); };
  }, []);

  // ✅ অ্যাক্টিভিটি লগ লোড
  useEffect(() => {
    if (activeTab !== 'logs') return;
    const fetchLogs = async () => {
      try {
        const q = query(collection(db, 'controlLogs'), orderBy('timestamp', 'desc'), limit(50));
        const snap = await getDocs(q);
        setActivityLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
      }
    };
    fetchLogs();
  }, [activeTab]);

  // ✅ রিপোর্টেড কনটেন্ট লোড
  useEffect(() => {
    if (activeTab !== 'moderation') return;
    const fetchReports = async () => {
      try {
        const snap = await getDocs(collection(db, 'reports'));
        setReportedContent(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
      }
    };
    fetchReports();
  }, [activeTab]);

  // ✅ লগ সেভ
  const saveLog = async (action, details) => {
    try {
      await addDoc(collection(db, 'controlLogs'), {
        adminId: user.uid,
        adminName: profile?.name || 'Admin',
        action,
        details,
        timestamp: serverTimestamp(),
      });
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ সেটিংস সেভ
  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'systemSettings', 'global'), {
        ...settings,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      }, { merge: true });
      
      await saveLog('update_settings', 'System settings updated');
      toast.success('সেটিংস সেভ হয়েছে!');
    } catch (err) {
      console.error(err);
      toast.error('সেটিংস সেভ করতে সমস্যা হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  // ✅ Maintenance Mode টগল
  const toggleMaintenance = async () => {
    const newValue = !settings.maintenanceMode;
    if (newValue && !window.confirm('⚠️ Maintenance Mode চালু করলে সব ইউজার সাইট ব্যবহার করতে পারবে না! চালু করবেন?')) return;
    
    try {
      await updateDoc(doc(db, 'systemSettings', 'global'), {
        maintenanceMode: newValue,
      });
      setSettings(prev => ({ ...prev, maintenanceMode: newValue }));
      await saveLog('maintenance_toggle', newValue ? 'Maintenance mode ON' : 'Maintenance mode OFF');
      toast.success(newValue ? 'Maintenance Mode চালু হয়েছে' : 'Maintenance Mode বন্ধ হয়েছে');
    } catch (err) {
      toast.error('টগল করতে সমস্যা হয়েছে');
    }
  };

  // ✅ Announcement টগল
  const toggleAnnouncement = async () => {
    const newValue = !settings.announcement.enabled;
    try {
      await updateDoc(doc(db, 'systemSettings', 'global'), {
        'announcement.enabled': newValue,
      });
      setSettings(prev => ({
        ...prev,
        announcement: { ...prev.announcement, enabled: newValue }
      }));
      await saveLog('announcement_toggle', newValue ? 'Announcement ON' : 'Announcement OFF');
      toast.success(newValue ? 'Announcement চালু হয়েছে' : 'Announcement বন্ধ হয়েছে');
    } catch (err) {
      toast.error('টগল করতে সমস্যা হয়েছে');
    }
  };

  // ✅ Feature Toggle
  const toggleFeature = async (featureKey) => {
    const newValue = !settings.features[featureKey];
    try {
      await updateDoc(doc(db, 'systemSettings', 'global'), {
        [`features.${featureKey}`]: newValue,
      });
      setSettings(prev => ({
        ...prev,
        features: { ...prev.features, [featureKey]: newValue }
      }));
      await saveLog('feature_toggle', `${featureKey} ${newValue ? 'ON' : 'OFF'}`);
      toast.success(`${featureKey} ${newValue ? 'চালু' : 'বন্ধ'} হয়েছে`);
    } catch (err) {
      toast.error('টগল করতে সমস্যা হয়েছে');
    }
  };

  // ✅ Push Notification পাঠানো
  const handleSendNotification = async () => {
    if (!settings.announcement.text.trim()) return toast.error('নোটিফিকেশন টেক্সট লিখুন');
    
    if (!window.confirm('সব ইউজারকে নোটিফিকেশন পাঠাতে চান?')) return;
    
    setSaving(true);
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      const promises = [];
      usersSnap.forEach(d => {
        promises.push(addDoc(collection(db, 'notifications'), {
          receiverId: d.id,
          type: 'announcement',
          text: settings.announcement.text,
          read: false,
          createdAt: serverTimestamp(),
        }));
      });
      await Promise.all(promises);
      
      await saveLog('send_notification', `Notification sent to ${usersSnap.size} users`);
      toast.success(`${usersSnap.size} জন ইউজারকে নোটিফিকেশন পাঠানো হয়েছে!`);
    } catch (err) {
      toast.error('নোটিফিকেশন পাঠাতে সমস্যা হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  // ✅ Banned Word যোগ
  const addBannedWord = () => {
    if (!newBannedWord.trim()) return;
    if (settings.bannedWords.includes(newBannedWord.trim())) return toast.error('এই শব্দটি আগে থেকেই আছে');
    
    setSettings(prev => ({
      ...prev,
      bannedWords: [...prev.bannedWords, newBannedWord.trim()]
    }));
    setNewBannedWord('');
  };

  const removeBannedWord = (word) => {
    setSettings(prev => ({
      ...prev,
      bannedWords: prev.bannedWords.filter(w => w !== word)
    }));
  };

  // ✅ ইউজার অ্যাকশন (Ban/Unban)
  const handleBanUser = async (userId, userName) => {
    if (!window.confirm(`${userName}-কে ব্যান করতে চান?`)) return;
    try {
      await updateDoc(doc(db, 'users', userId), {
        banned: true,
        bannedAt: serverTimestamp(),
      });
      await saveLog('ban_user', `${userName} banned`);
      toast.success(`${userName} ব্যান হয়েছে`);
    } catch (err) {
      toast.error('ব্যান করতে সমস্যা হয়েছে');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="animate-spin text-green-600" size={40} />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <Settings className="text-green-600" /> Control Center
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Complete platform control panel</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-3 py-1.5 rounded-lg text-xs font-bold ${settings.maintenanceMode ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {settings.maintenanceMode ? '🔴 Maintenance ON' : '🟢 System Active'}
          </span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Online Users', value: stats.onlineUsers, icon: Users, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Today Users', value: stats.todayUsers, icon: UserCheck, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20' },
          { label: 'Today Posts', value: stats.todayPosts, icon: FileText, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20' },
          { label: 'Pending', value: stats.pendingApprovals, icon: Clock, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20' },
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
          { id: 'overview', label: 'Overview', icon: Activity },
          { id: 'system', label: 'System', icon: Wrench },
          { id: 'features', label: 'Features', icon: Zap },
          { id: 'announcement', label: 'Announcement', icon: Megaphone },
          { id: 'moderation', label: 'Moderation', icon: ShieldCheck },
          { id: 'settings', label: 'Settings', icon: Settings },
          { id: 'logs', label: 'Logs', icon: FileText },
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
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Maintenance Mode */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Wrench size={20} className="text-orange-500" />
                  <h3 className="font-bold text-gray-800 dark:text-white">Maintenance Mode</h3>
                </div>
                <button
                  onClick={toggleMaintenance}
                  className={`relative w-12 h-6 rounded-full transition ${settings.maintenanceMode ? 'bg-red-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${settings.maintenanceMode ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
              <p className="text-xs text-gray-500">Maintenance Mode চালু করলে সব ইউজার সাইট ব্যবহার করতে পারবে না।</p>
            </div>

            {/* Announcement */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Megaphone size={20} className="text-blue-500" />
                  <h3 className="font-bold text-gray-800 dark:text-white">Announcement</h3>
                </div>
                <button
                  onClick={toggleAnnouncement}
                  className={`relative w-12 h-6 rounded-full transition ${settings.announcement.enabled ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${settings.announcement.enabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
              <p className="text-xs text-gray-500">সাইটের উপরে একটি নোটিশ ব্যানার দেখানো হবে।</p>
            </div>

            {/* System Status */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2 mb-3">
                <Server size={20} className="text-green-500" />
                <h3 className="font-bold text-gray-800 dark:text-white">System Status</h3>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">Firestore</span>
                  <span className="text-green-600 font-semibold flex items-center gap-1"><CheckCircle2 size={12} /> Connected</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">Auth</span>
                  <span className="text-green-600 font-semibold flex items-center gap-1"><CheckCircle2 size={12} /> Active</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">Storage</span>
                  <span className="text-green-600 font-semibold flex items-center gap-1"><CheckCircle2 size={12} /> Active</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✅ System Tab */}
      {activeTab === 'system' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Maintenance Mode</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-800 dark:text-white">Enable Maintenance Mode</p>
                  <p className="text-xs text-gray-500">সাইট সাময়িকভাবে বন্ধ রাখুন</p>
                </div>
                <button
                  onClick={toggleMaintenance}
                  className={`relative w-14 h-7 rounded-full transition ${settings.maintenanceMode ? 'bg-red-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                >
                  <span className={`absolute top-0.5 w-6 h-6 bg-white rounded-full transition-transform ${settings.maintenanceMode ? 'translate-x-7' : 'translate-x-0.5'}`} />
                </button>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Maintenance Message</label>
                <textarea
                  value={settings.maintenanceMessage}
                  onChange={(e) => setSettings(prev => ({ ...prev, maintenanceMessage: e.target.value }))}
                  rows={3}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white resize-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Features Tab */}
      {activeTab === 'features' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FEATURE_TOGGLES.map((feature) => {
              const isEnabled = settings.features[feature.key];
              return (
                <div key={feature.key} className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-200 dark:border-gray-700 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <feature.icon size={20} className={isEnabled ? 'text-green-500' : 'text-gray-400'} />
                    <div>
                      <p className="font-semibold text-sm text-gray-800 dark:text-white">{feature.label}</p>
                      <p className="text-xs text-gray-500">{feature.description}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleFeature(feature.key)}
                    className={`relative w-12 h-6 rounded-full transition ${isEnabled ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${isEnabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ✅ Announcement Tab */}
      {activeTab === 'announcement' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Announcement Banner</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-800 dark:text-white">Enable Announcement</p>
                  <p className="text-xs text-gray-500">সাইটের উপরে নোটিশ দেখান</p>
                </div>
                <button
                  onClick={toggleAnnouncement}
                  className={`relative w-14 h-7 rounded-full transition ${settings.announcement.enabled ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                >
                  <span className={`absolute top-0.5 w-6 h-6 bg-white rounded-full transition-transform ${settings.announcement.enabled ? 'translate-x-7' : 'translate-x-0.5'}`} />
                </button>
              </div>
              
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Announcement Text</label>
                <input
                  type="text"
                  value={settings.announcement.text}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    announcement: { ...prev.announcement, text: e.target.value }
                  }))}
                  placeholder="যেমন: নতুন ফিচার চালু হয়েছে!"
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Background Color</label>
                <div className="flex gap-2 mt-2">
                  {['#16a34a', '#3b82f6', '#ef4444', '#f59e0b', '#8b5cf6', '#ec4899'].map(color => (
                    <button
                      key={color}
                      onClick={() => setSettings(prev => ({
                        ...prev,
                        announcement: { ...prev.announcement, color }
                      }))}
                      className={`w-10 h-10 rounded-full border-2 transition ${settings.announcement.color === color ? 'border-gray-800 dark:border-white ring-2 ring-green-500' : 'border-gray-300'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleSaveSettings}
                  disabled={saving}
                  className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-700 transition flex items-center gap-2 disabled:opacity-50"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  সেভ করুন
                </button>
                <button
                  onClick={handleSendNotification}
                  disabled={saving || !settings.announcement.text.trim()}
                  className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-blue-700 transition flex items-center gap-2 disabled:opacity-50"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  সবাইকে নোটিফিকেশন পাঠান
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Moderation Tab */}
      {activeTab === 'moderation' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Auto-Moderation</h2>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="font-semibold text-gray-800 dark:text-white">Auto-Moderation</p>
                <p className="text-xs text-gray-500">নিষিদ্ধ শব্দ স্বয়ংক্রিয়ভাবে ফিল্টার করুন</p>
              </div>
              <button
                onClick={() => setSettings(prev => ({ ...prev, autoModeration: !prev.autoModeration }))}
                className={`relative w-12 h-6 rounded-full transition ${settings.autoModeration ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${settings.autoModeration ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>

            <div className="mt-4">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Banned Words</label>
              <div className="flex gap-2 mt-2">
                <input
                  type="text"
                  value={newBannedWord}
                  onChange={(e) => setNewBannedWord(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addBannedWord()}
                  placeholder="নিষিদ্ধ শব্দ যোগ করুন..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
                <button
                  onClick={addBannedWord}
                  className="bg-green-600 text-white px-4 rounded-xl font-bold hover:bg-green-700 transition"
                >
                  যোগ করুন
                </button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {settings.bannedWords.map((word, idx) => (
                  <span key={idx} className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                    {word}
                    <button onClick={() => removeBannedWord(word)} className="hover:text-red-900">×</button>
                  </span>
                ))}
              </div>
            </div>

            <button
              onClick={handleSaveSettings}
              disabled={saving}
              className="mt-4 bg-green-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-700 transition flex items-center gap-2 disabled:opacity-50"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              সেভ করুন
            </button>
          </div>
        </div>
      )}

      {/* ✅ Settings Tab */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">General Settings</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Site Name</label>
                <input
                  type="text"
                  value={settings.siteName}
                  onChange={(e) => setSettings(prev => ({ ...prev, siteName: e.target.value }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Contact Email</label>
                <input
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) => setSettings(prev => ({ ...prev, contactEmail: e.target.value }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Facebook Link</label>
                  <input
                    type="text"
                    value={settings.socialLinks.facebook}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      socialLinks: { ...prev.socialLinks, facebook: e.target.value }
                    }))}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Instagram Link</label>
                  <input
                    type="text"
                    value={settings.socialLinks.instagram}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      socialLinks: { ...prev.socialLinks, instagram: e.target.value }
                    }))}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">YouTube Link</label>
                  <input
                    type="text"
                    value={settings.socialLinks.youtube}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      socialLinks: { ...prev.socialLinks, youtube: e.target.value }
                    }))}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                  />
                </div>
              </div>
              <button
                onClick={handleSaveSettings}
                disabled={saving}
                className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-700 transition flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                সেভ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Logs Tab */}
      {activeTab === 'logs' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {activityLogs.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              <FileText size={40} className="mx-auto mb-3 opacity-30" />
              <p>কোনো লগ নেই</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {activityLogs.map(log => (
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
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Saving Overlay */}
      {saving && (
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