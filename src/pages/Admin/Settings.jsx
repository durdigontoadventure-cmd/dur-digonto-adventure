import { useState, useEffect } from 'react';
import {
  doc, getDoc, setDoc, serverTimestamp
} from 'firebase/firestore';
import { updatePassword } from 'firebase/auth';
import { db, auth } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import {
  Settings, User, Globe, Palette, Bell, Shield, FileText, Search,
  Mail, Database, Save, Loader2, Eye, EyeOff, CheckCircle2,
  AlertTriangle, RefreshCw, Trash2, Plus, X,
  Phone, MapPin, Clock, Lock, Key, Smartphone, Wifi, Server,
  HardDrive, Image, BookOpen, ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'general', label: 'General', icon: Globe },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'content', label: 'Content', icon: FileText },
  { id: 'seo', label: 'SEO', icon: Search },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'backup', label: 'Backup', icon: Database },
];

export default function AdminSettings() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newBannedWord, setNewBannedWord] = useState('');

  const [settings, setSettings] = useState({
    siteName: 'Dur Digonto Adventure',
    siteTagline: 'Explore More, Live More',
    siteDescription: 'বাংলাদেশের অজানা সৌন্দর্য আবিষ্কার করুন এবং আপনার ভ্রমণের গল্প অন্যদের সাথে শেয়ার করুন।',
    siteLogo: '/logo.svg',
    favicon: '/favicon.ico',
    defaultLanguage: 'bn',
    timezone: 'Asia/Dhaka',
    currency: 'BDT',
    contactEmail: 'info@durdigonto.com',
    contactPhone: '+8801XXXXXXXXX',
    supportEmail: 'support@durdigonto.com',
    address: 'Dhaka, Bangladesh',
    socialLinks: {
      facebook: '',
      instagram: '',
      youtube: '',
      twitter: '',
      tiktok: '',
      whatsapp: '',
    },
    theme: {
      primaryColor: '#16a34a',
      secondaryColor: '#0f3b1f',
      accentColor: '#a37a29',
      darkModeDefault: false,
      fontFamily: 'Hind Siliguri',
    },
    branding: {
      heroImage: '',
      defaultCoverPhoto: '',
      defaultAvatar: '',
      loginBackground: '',
    },
    notifications: {
      email: {
        newUser: true,
        newPost: true,
        newReport: true,
        newVerification: true,
      },
      push: {
        newMessage: true,
        friendRequest: true,
        postLike: true,
        postComment: true,
      },
    },
    security: {
      emailVerificationRequired: false,
      phoneVerificationRequired: false,
      twoFactorAuth: false,
      sessionTimeout: 3600,
      maxLoginAttempts: 5,
      autoModeration: true,
      bannedWords: [],
    },
    content: {
      maxPostLength: 5000,
      maxImageSize: 5,
      maxVideoSize: 50,
      maxGalleryImages: 10,
      autoApprovePosts: false,
      autoApproveDestinations: false,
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
    seo: {
      metaTitle: 'Dur Digonto Adventure',
      metaDescription: 'Explore Beautiful Places in Bangladesh.',
      metaKeywords: 'Bangladesh travel, adventure, tourism',
      googleAnalyticsId: '',
      googleSearchConsole: '',
    },
    email: {
      smtpHost: '',
      smtpPort: 587,
      smtpUsername: '',
      smtpPassword: '',
      fromEmail: '',
      fromName: '',
    },
    backup: {
      autoBackup: false,
      frequency: 'daily',
      storage: 'local',
      lastBackupAt: null,
    },
  });

  useEffect(() => {
    setLoading(true);
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, 'systemSettings', 'global');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setSettings(prev => ({ ...prev, ...docSnap.data() }));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'systemSettings', 'global'), {
        ...settings,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      }, { merge: true });
      toast.success('সেটিংস সেভ হয়েছে! ✅');
    } catch (err) {
      console.error(err);
      toast.error('সেটিংস সেভ করতে সমস্যা হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!newPassword || newPassword.length < 6) {
      return toast.error('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে');
    }
    if (newPassword !== confirmPassword) {
      return toast.error('পাসওয়ার্ড মিলছে না');
    }
    setSaving(true);
    try {
      await updatePassword(auth.currentUser, newPassword);
      toast.success('পাসওয়ার্ড পরিবর্তন হয়েছে!');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      if (err.code === 'auth/requires-recent-login') {
        toast.error('নিরাপত্তার জন্য আবার লগইন করুন');
      } else {
        toast.error('পাসওয়ার্ড পরিবর্তন করতে সমস্যা হয়েছে');
      }
    } finally {
      setSaving(false);
    }
  };

  const addBannedWord = () => {
    if (!newBannedWord.trim()) return;
    if (settings.security.bannedWords.includes(newBannedWord.trim())) {
      return toast.error('এই শব্দটি আগে থেকেই আছে');
    }
    setSettings(prev => ({
      ...prev,
      security: {
        ...prev.security,
        bannedWords: [...prev.security.bannedWords, newBannedWord.trim()]
      }
    }));
    setNewBannedWord('');
  };

  const removeBannedWord = (word) => {
    setSettings(prev => ({
      ...prev,
      security: {
        ...prev.security,
        bannedWords: prev.security.bannedWords.filter(w => w !== word)
      }
    }));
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
            <Settings className="text-green-600" /> Settings
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Manage your platform settings</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-700 transition flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          সব সেভ করুন
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6 overflow-x-auto">
        {TABS.map(tab => (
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

      {/* ✅ Profile Tab */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Admin Profile</h2>
            <div className="flex items-center gap-4 mb-6">
              <img
                src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name || 'Admin'}&background=16a34a&color=fff`}
                alt=""
                className="w-20 h-20 rounded-full object-cover border-4 border-green-500"
              />
              <div>
                <p className="font-bold text-gray-800 dark:text-white">{profile?.name || 'Admin'}</p>
                <p className="text-sm text-gray-500">{user?.email}</p>
                <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-semibold">
                  {profile?.role === 'admin' ? 'Super Admin' : 'Admin'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Change Password</h2>
            <div className="space-y-4 max-w-md">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">New Password</label>
                <div className="relative mt-1">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
              <button
                onClick={handlePasswordChange}
                disabled={saving}
                className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
                পাসওয়ার্ড পরিবর্তন করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ General Tab */}
      {activeTab === 'general' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Site Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Site Tagline</label>
                <input
                  type="text"
                  value={settings.siteTagline}
                  onChange={(e) => setSettings(prev => ({ ...prev, siteTagline: e.target.value }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Site Description</label>
                <textarea
                  value={settings.siteDescription}
                  onChange={(e) => setSettings(prev => ({ ...prev, siteDescription: e.target.value }))}
                  rows={3}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white resize-none"
                />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Contact Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Contact Email</label>
                <input
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) => setSettings(prev => ({ ...prev, contactEmail: e.target.value }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Contact Phone</label>
                <input
                  type="text"
                  value={settings.contactPhone}
                  onChange={(e) => setSettings(prev => ({ ...prev, contactPhone: e.target.value }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Social Media Links</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {['facebook', 'instagram', 'youtube', 'twitter', 'tiktok', 'whatsapp'].map(social => (
                <div key={social}>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 capitalize">{social}</label>
                  <input
                    type="text"
                    value={settings.socialLinks[social] || ''}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      socialLinks: { ...prev.socialLinks, [social]: e.target.value }
                    }))}
                    placeholder={`https://${social}.com/...`}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ✅ Appearance Tab */}
      {activeTab === 'appearance' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Theme Colors</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { key: 'primaryColor', label: 'Primary Color' },
                { key: 'secondaryColor', label: 'Secondary Color' },
                { key: 'accentColor', label: 'Accent Color' },
              ].map(color => (
                <div key={color.key}>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">{color.label}</label>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="color"
                      value={settings.theme[color.key]}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        theme: { ...prev.theme, [color.key]: e.target.value }
                      }))}
                      className="w-12 h-10 rounded-lg cursor-pointer"
                    />
                    <input
                      type="text"
                      value={settings.theme[color.key]}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        theme: { ...prev.theme, [color.key]: e.target.value }
                      }))}
                      className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ✅ Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Email Notifications</h2>
            <div className="space-y-3">
              {[
                { key: 'newUser', label: 'New User Registration' },
                { key: 'newPost', label: 'New Post' },
                { key: 'newReport', label: 'New Report' },
                { key: 'newVerification', label: 'New Verification Request' },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 dark:text-gray-300">{item.label}</span>
                  <button
                    onClick={() => setSettings(prev => ({
                      ...prev,
                      notifications: {
                        ...prev.notifications,
                        email: { ...prev.notifications.email, [item.key]: !prev.notifications.email[item.key] }
                      }
                    }))}
                    className={`relative w-12 h-6 rounded-full transition ${settings.notifications.email[item.key] ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${settings.notifications.email[item.key] ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Push Notifications</h2>
            <div className="space-y-3">
              {[
                { key: 'newMessage', label: 'New Message' },
                { key: 'friendRequest', label: 'Friend Request' },
                { key: 'postLike', label: 'Post Like' },
                { key: 'postComment', label: 'Post Comment' },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 dark:text-gray-300">{item.label}</span>
                  <button
                    onClick={() => setSettings(prev => ({
                      ...prev,
                      notifications: {
                        ...prev.notifications,
                        push: { ...prev.notifications.push, [item.key]: !prev.notifications.push[item.key] }
                      }
                    }))}
                    className={`relative w-12 h-6 rounded-full transition ${settings.notifications.push[item.key] ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${settings.notifications.push[item.key] ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ✅ Security Tab */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Authentication</h2>
            <div className="space-y-3">
              {[
                { key: 'emailVerificationRequired', label: 'Email Verification Required' },
                { key: 'phoneVerificationRequired', label: 'Phone Verification Required' },
                { key: 'twoFactorAuth', label: 'Two-Factor Authentication' },
                { key: 'autoModeration', label: 'Auto-Moderation' },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 dark:text-gray-300">{item.label}</span>
                  <button
                    onClick={() => setSettings(prev => ({
                      ...prev,
                      security: { ...prev.security, [item.key]: !prev.security[item.key] }
                    }))}
                    className={`relative w-12 h-6 rounded-full transition ${settings.security[item.key] ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${settings.security[item.key] ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Banned Words</h2>
            <div className="flex gap-2 mb-3">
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
            <div className="flex flex-wrap gap-2">
              {settings.security.bannedWords.map((word, idx) => (
                <span key={idx} className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                  {word}
                  <button onClick={() => removeBannedWord(word)} className="hover:text-red-900">×</button>
                </span>
              ))}
              {settings.security.bannedWords.length === 0 && (
                <p className="text-sm text-gray-500">কোনো নিষিদ্ধ শব্দ নেই</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ✅ Content Tab */}
      {activeTab === 'content' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Content Limits</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { key: 'maxPostLength', label: 'Max Post Length' },
                { key: 'maxImageSize', label: 'Max Image Size (MB)' },
                { key: 'maxVideoSize', label: 'Max Video Size (MB)' },
                { key: 'maxGalleryImages', label: 'Max Gallery Images' },
              ].map(item => (
                <div key={item.key}>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">{item.label}</label>
                  <input
                    type="number"
                    value={settings.content[item.key]}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      content: { ...prev.content, [item.key]: parseInt(e.target.value) || 0 }
                    }))}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                  />
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-3">
              {[
                { key: 'autoApprovePosts', label: 'Auto-Approve Posts' },
                { key: 'autoApproveDestinations', label: 'Auto-Approve Destinations' },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 dark:text-gray-300">{item.label}</span>
                  <button
                    onClick={() => setSettings(prev => ({
                      ...prev,
                      content: { ...prev.content, [item.key]: !prev.content[item.key] }
                    }))}
                    className={`relative w-12 h-6 rounded-full transition ${settings.content[item.key] ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${settings.content[item.key] ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ✅ SEO Tab */}
      {activeTab === 'seo' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">SEO Settings</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Meta Title</label>
                <input
                  type="text"
                  value={settings.seo.metaTitle}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    seo: { ...prev.seo, metaTitle: e.target.value }
                  }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Meta Description</label>
                <textarea
                  value={settings.seo.metaDescription}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    seo: { ...prev.seo, metaDescription: e.target.value }
                  }))}
                  rows={3}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white resize-none"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Google Analytics ID</label>
                <input
                  type="text"
                  value={settings.seo.googleAnalyticsId}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    seo: { ...prev.seo, googleAnalyticsId: e.target.value }
                  }))}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Email Tab */}
      {activeTab === 'email' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">SMTP Configuration</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">SMTP Host</label>
                <input
                  type="text"
                  value={settings.email.smtpHost}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    email: { ...prev.email, smtpHost: e.target.value }
                  }))}
                  placeholder="smtp.gmail.com"
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">SMTP Port</label>
                <input
                  type="number"
                  value={settings.email.smtpPort}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    email: { ...prev.email, smtpPort: parseInt(e.target.value) || 587 }
                  }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">SMTP Username</label>
                <input
                  type="text"
                  value={settings.email.smtpUsername}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    email: { ...prev.email, smtpUsername: e.target.value }
                  }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">SMTP Password</label>
                <input
                  type="password"
                  value={settings.email.smtpPassword}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    email: { ...prev.email, smtpPassword: e.target.value }
                  }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">From Email</label>
                <input
                  type="email"
                  value={settings.email.fromEmail}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    email: { ...prev.email, fromEmail: e.target.value }
                  }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">From Name</label>
                <input
                  type="text"
                  value={settings.email.fromName}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    email: { ...prev.email, fromName: e.target.value }
                  }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Backup Tab */}
      {activeTab === 'backup' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Backup Settings</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-800 dark:text-white">Auto Backup</p>
                  <p className="text-xs text-gray-500">স্বয়ংক্রিয়ভাবে ব্যাকআপ নিন</p>
                </div>
                <button
                  onClick={() => setSettings(prev => ({
                    ...prev,
                    backup: { ...prev.backup, autoBackup: !prev.backup.autoBackup }
                  }))}
                  className={`relative w-12 h-6 rounded-full transition ${settings.backup.autoBackup ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${settings.backup.autoBackup ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Backup Frequency</label>
                  <select
                    value={settings.backup.frequency}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      backup: { ...prev.backup, frequency: e.target.value }
                    }))}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Backup Storage</label>
                  <select
                    value={settings.backup.storage}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      backup: { ...prev.backup, storage: e.target.value }
                    }))}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
                  >
                    <option value="local">Local Download</option>
                    <option value="cloud">Cloud Storage</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Saving Overlay */}
      {saving && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 flex flex-col items-center gap-3">
            <Loader2 size={32} className="animate-spin text-green-600" />
            <p className="text-sm font-semibold text-gray-800 dark:text-white">সেভ হচ্ছে...</p>
          </div>
        </div>
      )}
    </div>
  );
}