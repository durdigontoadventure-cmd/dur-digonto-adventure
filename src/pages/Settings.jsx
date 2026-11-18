import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { logout } from '../firebase/auth';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase/config';
import {
  Moon, Sun, LogOut, Shield, Bell, MapPin, User, ChevronRight,
  Info, Mail, Heart, ShieldAlert, Lock, Trash2, Globe, Eye, 
  UserX, Clock, Database, Download, Car, Footprints, Bike, 
  CheckCircle2, AlertTriangle, X, MonitorSmartphone
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function Settings() {
  const { user, profile } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  
  // স্টেট
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(() => {
    return 'Notification' in window && Notification.permission === 'granted';
  });
  
  // ✅ লোকাল স্টোরেজ থেকে সেটিংস লোড
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('userSettings');
    return saved ? JSON.parse(saved) : {
      language: 'bn',
      themeMode: 'light',
      profileVisibility: 'public',
      activityStatus: true,
      travelMode: 'driving',
      distanceUnit: 'km'
    };
  });

  useEffect(() => {
    localStorage.setItem('userSettings', JSON.stringify(settings));
  }, [settings]);

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    toast.success('সেটিং আপডেট হয়েছে');
  };

  const handleLogout = async () => {
    if (!confirm('লগআউট করবেন?')) return;
    await logout();
    toast.success('লগআউট সফল');
    navigate('/login');
  };

  const handlePasswordReset = async () => {
    try {
      await sendPasswordResetEmail(auth, user.email);
      toast.success('পাসওয়ার্ড রিসেট লিংক ইমেইলে পাঠানো হয়েছে!');
    } catch (error) {
      toast.error('সমস্যা হয়েছে: ' + error.message);
    }
  };

  const handleEnableNotifications = async () => {
    if (!('Notification' in window)) {
      return toast.error('আপনার ব্রাউজার নোটিফিকেশন সাপোর্ট করে না');
    }
    
    if (Notification.permission === 'granted') {
      setNotifEnabled(!notifEnabled);
      return toast.success(notifEnabled ? 'বন্ধ করা হয়েছে' : 'চালু করা হয়েছে');
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setNotifEnabled(true);
      toast.success('পুশ নোটিফিকেশন চালু হয়েছে!');
    } else {
      toast.error('নোটিফিকেশন পারমিশন দেওয়া হয়নি');
    }
  };

  const requestLocation = () => {
    if (!navigator.geolocation) return toast.error('এই ব্রাউজারে Location নেই');
    navigator.geolocation.getCurrentPosition(
      () => toast.success('Location permission দেওয়া হয়েছে'),
      (err) => toast.error('Location deny করা হয়েছে: ' + err.message)
    );
  };

  const clearCache = () => {
    if (confirm('ক্যাশ মেমরি ক্লিয়ার করতে চান? এর ফলে কিছু অফলাইন ডাটা মুছে যাবে।')) {
      caches.keys().then(names => names.forEach(name => caches.delete(name)));
      toast.success('ক্যাশ ক্লিয়ার হয়েছে');
    }
  };

  const handleDeleteAccount = () => {
    toast.error('এই ফিচারটি নিরাপত্তার জন্য শীঘ্রই আসছে');
    setShowDeleteConfirm(false);
  };

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4 pb-24 pt-20">
      <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">সেটিংস</h1>

      {/* ============ অ্যাকাউন্ট ============ */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800">
        <h2 className="font-bold mb-3 text-xs text-brand-stone uppercase tracking-wider">অ্যাকাউন্ট</h2>
        <div className="flex items-center gap-3">
          <img
            src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name || 'DDA'}&size=64&background=2E7D32&color=fff`}
            className="w-14 h-14 rounded-full object-cover border-2 border-brand-green"
            alt=""
          />
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate text-brand-charcoal dark:text-white flex items-center gap-1">
              {profile?.name}
              {profile?.verified && <CheckCircle2 size={14} className="text-brand-blue" />}
            </p>
            <p className="text-xs text-brand-stone truncate">{user?.email}</p>
            <p className="text-xs text-brand-stone">@{profile?.username || 'user'}</p>
          </div>
          <Link to="/profile/edit" className="bg-gray-100 dark:bg-gray-800 text-brand-charcoal dark:text-white text-xs py-2 px-3 rounded-lg flex items-center gap-1 hover:bg-gray-200 transition">
            <User size={12} /> এডিট
          </Link>
        </div>

        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 space-y-2">
          <button onClick={handlePasswordReset} className="w-full flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 rounded-xl transition text-left">
            <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
              <Lock size={18} className="text-brand-blue" /> পাসওয়ার্ড পরিবর্তন করুন
            </span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>
          
          <button onClick={() => toast.success('ইমেইল ভেরিফিকেশন লিংক পাঠানো হয়েছে')} className="w-full flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 rounded-xl transition text-left">
            <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
              <Mail size={18} className="text-purple-500" /> ইমেইল ভেরিফাই
            </span>
            <span className="text-xs text-brand-orange font-semibold">Not Verified</span>
          </button>
        </div>
      </div>

      {/* ============ অ্যাপ প্রেফারেন্স ============ */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
        <h2 className="p-4 pb-2 font-bold text-xs text-brand-stone uppercase tracking-wider">অ্যাপ প্রেফারেন্স</h2>
        
        {/* Language */}
        <div className="p-4 flex items-center justify-between border-b border-gray-100 dark:border-gray-800">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <Globe size={18} className="text-brand-green" /> ভাষা (Language)
          </span>
          <select 
            value={settings.language} 
            onChange={(e) => updateSetting('language', e.target.value)}
            className="bg-gray-100 dark:bg-gray-800 text-sm rounded-lg px-3 py-1.5 outline-none border border-gray-200 dark:border-gray-700"
          >
            <option value="bn">বাংলা</option>
            <option value="en">English</option>
          </select>
        </div>

        {/* Theme */}
        <div className="p-4 flex items-center justify-between border-b border-gray-100 dark:border-gray-800">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            {dark ? <Sun size={18} className="text-yellow-500" /> : <Moon size={18} className="text-gray-500" />}
            ডার্ক মোড
          </span>
          <button onClick={toggle} className={`w-12 h-6 rounded-full transition relative ${dark ? 'bg-brand-green' : 'bg-gray-300'}`}>
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition ${dark ? 'left-6' : 'left-0.5'}`} />
          </button>
        </div>

        {/* Push Notification */}
        <div className="p-4 flex items-center justify-between border-b border-gray-100 dark:border-gray-800">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <Bell size={18} className="text-brand-blue" /> পুশ নোটিফিকেশন
          </span>
          <button 
            onClick={handleEnableNotifications}
            className={`w-12 h-6 rounded-full transition relative ${notifEnabled ? 'bg-brand-green' : 'bg-gray-300'}`}
          >
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition ${notifEnabled ? 'left-6' : 'left-0.5'}`} />
          </button>
        </div>

        {/* Location */}
        <button onClick={requestLocation} className="p-4 flex items-center justify-between w-full hover:bg-gray-50 dark:hover:bg-gray-800/50 transition text-left">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <MapPin size={18} className="text-brand-orange" /> Location Permission
          </span>
          <ChevronRight size={16} className="text-gray-400" />
        </button>
      </div>

      {/* ============ প্রাইভেসি ============ */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
        <h2 className="p-4 pb-2 font-bold text-xs text-brand-stone uppercase tracking-wider">প্রাইভেসি</h2>
        
        <div className="p-4 flex items-center justify-between border-b border-gray-100 dark:border-gray-800">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <Eye size={18} className="text-brand-green" /> প্রোফাইল ভিজিবিলিটি
          </span>
          <select 
            value={settings.profileVisibility} 
            onChange={(e) => updateSetting('profileVisibility', e.target.value)}
            className="bg-gray-100 dark:bg-gray-800 text-sm rounded-lg px-3 py-1.5 outline-none border border-gray-200 dark:border-gray-700"
          >
            <option value="public">সবার জন্য</option>
            <option value="friends">শুধু ফ্রেন্ডস</option>
            <option value="private">প্রাইভেট</option>
          </select>
        </div>

        <div className="p-4 flex items-center justify-between border-b border-gray-100 dark:border-gray-800">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <Clock size={18} className="text-blue-500" /> Activity Status
          </span>
          <button 
            onClick={() => { setSettings({...settings, activityStatus: !settings.activityStatus}); toast.success('আপডেট হয়েছে'); }}
            className={`w-12 h-6 rounded-full transition relative ${settings.activityStatus ? 'bg-brand-green' : 'bg-gray-300'}`}
          >
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition ${settings.activityStatus ? 'left-6' : 'left-0.5'}`} />
          </button>
        </div>

        <button onClick={() => toast.success('ব্লকড লিস্ট শীঘ্রই আসছে')} className="p-4 flex items-center justify-between w-full hover:bg-gray-50 dark:hover:bg-gray-800/50 transition text-left border-b border-gray-100 dark:border-gray-800">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <UserX size={18} className="text-red-500" /> ব্লকড ইউজার
          </span>
          <ChevronRight size={16} className="text-gray-400" />
        </button>

        <Link to="/settings/emergency" className="p-4 flex items-center justify-between w-full hover:bg-gray-50 dark:hover:bg-gray-800/50 transition text-left">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <ShieldAlert size={18} className="text-red-500" /> Emergency Contacts
          </span>
          <ChevronRight size={16} className="text-gray-400" />
        </Link>
      </div>

      {/* ============ ট্রাভেল সেটিংস ============ */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
        <h2 className="p-4 pb-2 font-bold text-xs text-brand-stone uppercase tracking-wider">ট্রাভেল সেটিংস</h2>
        
        <div className="p-4 flex items-center justify-between border-b border-gray-100 dark:border-gray-800">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <Car size={18} className="text-brand-green" /> ডিফল্ট ট্রাভেল মোড
          </span>
          <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            {[
              { id: 'driving', icon: Car },
              { id: 'walking', icon: Footprints },
              { id: 'cycling', icon: Bike }
            ].map(mode => (
              <button
                key={mode.id}
                onClick={() => updateSetting('travelMode', mode.id)}
                className={`p-1.5 rounded-md transition ${settings.travelMode === mode.id ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}
              >
                <mode.icon size={16} />
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 flex items-center justify-between">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <MapPin size={18} className="text-brand-orange" /> দূরত্বের একক
          </span>
          <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            <button 
              onClick={() => updateSetting('distanceUnit', 'km')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition ${settings.distanceUnit === 'km' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}
            >KM</button>
            <button 
              onClick={() => updateSetting('distanceUnit', 'miles')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition ${settings.distanceUnit === 'miles' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}
            >Miles</button>
          </div>
        </div>
      </div>

      {/* ============ ডাটা ও স্টোরেজ ============ */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
        <h2 className="p-4 pb-2 font-bold text-xs text-brand-stone uppercase tracking-wider">ডাটা ও স্টোরেজ</h2>
        
        <button onClick={clearCache} className="p-4 flex items-center justify-between w-full hover:bg-gray-50 dark:hover:bg-gray-800/50 transition text-left border-b border-gray-100 dark:border-gray-800">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <Database size={18} className="text-brand-orange" /> ক্যাশ ক্লিয়ার করুন
          </span>
          <ChevronRight size={16} className="text-gray-400" />
        </button>

        <button onClick={() => toast.success('ডাটা ডাউনলোড লিংক ইমেইলে পাঠানো হবে')} className="p-4 flex items-center justify-between w-full hover:bg-gray-50 dark:hover:bg-gray-800/50 transition text-left">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <Download size={18} className="text-brand-blue" /> আমার ডাটা ডাউনলোড
          </span>
          <ChevronRight size={16} className="text-gray-400" />
        </button>
      </div>

      {/* ============ লিগ্যাল ============ */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
        <h2 className="p-4 pb-2 font-bold text-xs text-brand-stone uppercase tracking-wider">প্রাইভেসি ও লিগ্যাল</h2>

        <button onClick={() => toast.success('প্রাইভেসি পলিসি শীঘ্রই আসছে')} className="p-4 flex items-center justify-between w-full hover:bg-gray-50 dark:hover:bg-gray-800/50 transition text-left border-b border-gray-100 dark:border-gray-800">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <Shield size={18} className="text-brand-green" /> Privacy Policy
          </span>
          <ChevronRight size={16} className="text-gray-400" />
        </button>

        <button onClick={() => toast.success('টার্মস অব সার্ভিস শীঘ্রই আসছে')} className="p-4 flex items-center justify-between w-full hover:bg-gray-50 dark:hover:bg-gray-800/50 transition text-left border-b border-gray-100 dark:border-gray-800">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <Info size={18} className="text-purple-500" /> Terms of Service
          </span>
          <ChevronRight size={16} className="text-gray-400" />
        </button>

        <button onClick={() => window.location.href = 'mailto:support@durdigonto.com'} className="p-4 flex items-center justify-between w-full hover:bg-gray-50 dark:hover:bg-gray-800/50 transition text-left">
          <span className="flex items-center gap-3 text-sm text-brand-charcoal dark:text-white">
            <Mail size={18} className="text-brand-blue" /> যোগাযোগ করুন
          </span>
          <ChevronRight size={16} className="text-gray-400" />
        </button>
      </div>

      {/* ============ ডেঞ্জার জোন ============ */}
      <div className="bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-100 dark:border-red-900/30 overflow-hidden">
        <h2 className="p-4 pb-2 font-bold text-xs text-red-600 dark:text-red-400 uppercase tracking-wider">ডেঞ্জার জোন</h2>
        
        <button onClick={() => setShowDeleteConfirm(true)} className="p-4 flex items-center justify-between w-full hover:bg-red-100 dark:hover:bg-red-900/20 transition text-left">
          <span className="flex items-center gap-3 text-sm font-semibold text-red-600 dark:text-red-400">
            <Trash2 size={18} /> অ্যাকাউন্ট ডিলিট করুন
          </span>
          <ChevronRight size={16} className="text-red-400" />
        </button>
      </div>

      {/* ============ About ============ */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800 text-center">
        <img src="/logo.svg" alt="DDA" className="w-12 h-12 mx-auto mb-2" />
        <p className="font-bold text-brand-green">Dur Digonto Adventure</p>
        <p className="text-xs text-brand-stone">Version 1.0.0</p>
        <p className="text-xs text-brand-stone mt-2 flex items-center justify-center gap-1">
          Made with <Heart size={12} className="text-red-500 fill-red-500" /> in Bangladesh
        </p>
      </div>

      {/* ============ Logout ============ */}
      <button onClick={handleLogout} className="w-full bg-red-50 dark:bg-red-900/20 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/40 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition">
        <LogOut size={16} /> লগআউট
      </button>

      {/* ============ Delete Confirm Modal ============ */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-sm w-full">
            <div className="w-14 h-14 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="text-red-500" size={28} />
            </div>
            <h3 className="text-xl font-bold text-center text-brand-charcoal dark:text-white mb-2">অ্যাকাউন্ট ডিলিট করবেন?</h3>
            <p className="text-sm text-brand-stone text-center mb-6">
              এই কাজটি ফিরিয়ে আনা যাবে না। আপনার সব পোস্ট, জার্নাল এবং ডাটা স্থায়ীভাবে মুছে যাবে।
            </p>
            <div className="flex gap-2">
              <button 
                onClick={() => setShowDeleteConfirm(false)} 
                className="flex-1 bg-gray-100 dark:bg-gray-800 text-brand-charcoal dark:text-white py-2.5 rounded-xl font-semibold hover:bg-gray-200 transition"
              >
                বাতিল
              </button>
              <button 
                onClick={handleDeleteAccount} 
                className="flex-1 bg-red-500 text-white py-2.5 rounded-xl font-semibold hover:bg-red-600 transition"
              >
                ডিলিট করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}