import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { 
  Camera, Loader2, ArrowLeft, Image as ImageIcon, CheckCircle2, XCircle, 
  Trophy, Globe, Droplet, Plane, Languages, Wallet, Shield, Save
} from 'lucide-react';
import { uploadToCloudinary } from '../lib/cloudinary';
import toast from 'react-hot-toast';

const INTEREST_OPTIONS = ['Trekking', 'Camping', 'Sea Beach', 'Hills', 'Waterfalls', 'Photography', 'Foodie', 'Backpacking'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const TRAVEL_STYLES = ['Solo Backpacker', 'Family Trip', 'Luxury', 'Budget', 'Group Tour'];

export default function EditProfile() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  
  const [form, setForm] = useState({
    name: profile?.name || '',
    username: profile?.username || '',
    bio: profile?.bio || '',
    location: profile?.location || '',
    website: profile?.website || '',
    phone: profile?.phone || '',
    gender: profile?.gender || '',
    dob: profile?.dob || '',
    socialFb: profile?.socialFb || '',
    socialInsta: profile?.socialInsta || '',
    socialYt: profile?.socialYt || '',
    bloodGroup: profile?.bloodGroup || '',
    travelStyle: profile?.travelStyle || '',
    languages: profile?.languages || '',
    currency: profile?.currency || 'BDT',
    profileVisibility: profile?.profileVisibility || 'public',
    allowMessages: profile?.allowMessages !== undefined ? profile.allowMessages : true,
  });

  const [interests, setInterests] = useState(profile?.interests || []);
  const [usernameStatus, setUsernameStatus] = useState('idle');
  
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const visitedDistricts = profile?.visitedDistricts || [];
  const progressPercent = Math.round((visitedDistricts.length / 64) * 100);

  // ✅ ইউজারনেম চেক
  useEffect(() => {
    const checkUsername = async () => {
      const newUsername = form.username.toLowerCase().replace(/\s+/g, '');
      if (newUsername === profile?.username) { setUsernameStatus('same'); return; }
      if (newUsername.length < 3) { setUsernameStatus('idle'); return; }

      setUsernameStatus('checking');
      try {
        const q = query(collection(db, 'users'), where('username', '==', newUsername));
        const snap = await getDocs(q);
        if (snap.empty) setUsernameStatus('available');
        else setUsernameStatus('taken');
      } catch (error) { setUsernameStatus('idle'); }
    };

    const timer = setTimeout(() => { checkUsername(); }, 500);
    return () => clearTimeout(timer);
  }, [form.username, profile?.username]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error('ছবি ৫ MB এর কম হতে হবে');
    if (!file.type.startsWith('image/')) return toast.error('শুধু ছবি আপলোড করুন');
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleCoverChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return toast.error('কভার ছবি ১০ MB এর কম হতে হবে');
    if (!file.type.startsWith('image/')) return toast.error('শুধু ছবি আপলোড করুন');
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const toggleInterest = (interest) => {
    if (interests.includes(interest)) {
      setInterests(interests.filter(i => i !== interest));
    } else {
      if (interests.length >= 5) return toast.error('সর্বোচ্চ ৫টি ইন্টারেস্ট সিলেক্ট করতে পারবেন');
      setInterests([...interests, interest]);
    }
  };

  const save = async () => {
    if (!form.name.trim()) return toast.error('নাম দিতে হবে');
    if (form.username.length < 3) return toast.error('ইউজারনেম কমপক্ষে ৩ অক্ষরের হতে হবে');
    if (usernameStatus === 'taken') return toast.error('এই ইউজারনেমটি ইতিমধ্যে অন্য কেউ ব্যবহার করছে');
    if (usernameStatus === 'checking') return toast.error('ইউজারনেম চেক করা হচ্ছে, অপেক্ষা করুন...');

    setSaving(true);
    try {
      let avatarUrl = profile?.avatar || '';
      let coverUrl = profile?.cover || '';

      if (avatarFile || coverFile) {
        setUploading(true);
        if (avatarFile) {
          const res = await uploadToCloudinary(avatarFile, null, 'dda/profile');
          avatarUrl = res.url;
        }
        if (coverFile) {
          const res = await uploadToCloudinary(coverFile, null, 'dda/covers');
          coverUrl = res.url;
        }
        setUploading(false);
      }

      await updateDoc(doc(db, 'users', user.uid), {
        ...form,
        uid: user.uid, 
        username: form.username.toLowerCase().replace(/\s+/g, ''),
        interests: interests,
        avatar: avatarUrl,
        cover: coverUrl,
      });
      
      toast.success('প্রোফাইল আপডেট হয়েছে!');
      
      setTimeout(() => {
        window.location.href = `/profile/${form.username}`;
      }, 800);
      
    } catch (e) {
      toast.error(e.message || 'কিছু ভুল হয়েছে');
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 pt-20 pb-32 relative">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-brand-stone hover:text-brand-green mb-4">
        <ArrowLeft size={16} /> ফিরে যান
      </button>

      <h1 className="text-2xl font-bold mb-4 text-brand-charcoal dark:text-white">এডিট প্রোফাইল</h1>

      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
        
        {/* 64 District Progress Card */}
        <div className="bg-gradient-to-r from-brand-green to-green-700 p-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <Trophy size={24} className="text-yellow-300" />
              </div>
              <div>
                <h2 className="font-bold text-lg">Your Travel Progress</h2>
                <p className="text-sm text-green-100">{visitedDistricts.length} / 64 Districts Explored</p>
              </div>
            </div>
            <div className="text-3xl font-extrabold">{progressPercent}%</div>
          </div>
          <div className="mt-4 h-2 bg-black/20 rounded-full overflow-hidden">
            <div className="h-full bg-yellow-400 rounded-full transition-all duration-1000" style={{ width: `${progressPercent}%` }}></div>
          </div>
        </div>

        <div className="p-5 space-y-6">
          
          {/* ✅ Cover Photo & Avatar (স্পষ্ট Change Option সহ) */}
          <div className="relative">
            
            {/* Cover Photo */}
            <div className="relative h-40 md:h-56 w-full rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-800 group">
              <img 
                src={coverPreview || profile?.cover || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800'} 
                className="w-full h-full object-cover" 
                alt="cover" 
              />
              {/* Hover Overlay for Cover */}
              <label className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer text-white">
                <ImageIcon size={32} />
                <span className="text-sm font-semibold mt-2">Change Cover Photo</span>
                <input type="file" accept="image/*" hidden onChange={handleCoverChange} disabled={saving || uploading} />
              </label>
            </div>

            {/* Avatar */}
            <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 md:left-8 md:translate-x-0">
              <div className="relative w-32 h-32 group">
                <img 
                  src={avatarPreview || profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name}&background=2E7D32&color=fff`} 
                  className="w-full h-full rounded-full border-4 border-white dark:border-gray-900 object-cover shadow-lg" 
                  alt="avatar"
                />
                {/* Hover Overlay for Avatar */}
                <label className="absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer text-white border-4 border-white dark:border-gray-900">
                  <Camera size={28} />
                  <span className="text-[10px] font-bold mt-1 text-center px-2">Change<br/>Photo</span>
                  <input type="file" accept="image/*" hidden onChange={handleAvatarChange} disabled={saving || uploading} />
                </label>
              </div>
            </div>
          </div>

          <div className="pt-20 space-y-5">
            
            {/* Basic Info */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-brand-green border-b pb-2 dark:border-gray-800">Basic Information</h3>
              <Field label="পুরো নাম *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
              
              <div>
                <label className="text-xs text-brand-stone font-medium">ইউজারনেম * (ইংরেজি)</label>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-stone text-sm">@</span>
                  <input
                    className={`input pl-8 w-full ${usernameStatus === 'taken' ? 'border-red-500' : usernameStatus === 'available' ? 'border-green-500' : ''}`}
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/\s+/g, '') })}
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {usernameStatus === 'checking' && <Loader2 className="animate-spin text-gray-400" size={16} />}
                    {usernameStatus === 'available' && <CheckCircle2 className="text-green-500" size={16} />}
                    {usernameStatus === 'taken' && <XCircle className="text-red-500" size={16} />}
                  </div>
                </div>
                {usernameStatus === 'taken' && <p className="text-xs text-red-500 mt-1">ইউজারনেমটি নেওয়া হয়েছে</p>}
              </div>

              <Field label="বায়ো" value={form.bio} onChange={(v) => setForm({ ...form, bio: v })} textarea maxLength={160} placeholder="আপনার সম্পর্কে লিখুন..." />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-brand-stone font-medium">জেন্ডার</label>
                  <select className="input mt-1 w-full bg-white dark:bg-gray-800" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option value="">সিলেক্ট করুন</option>
                    <option value="male">পুরুষ</option>
                    <option value="female">মহিলা</option>
                    <option value="other">অন্যান্য</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-brand-stone font-medium">জন্মতারিখ</label>
                  <input type="date" className="input mt-1 w-full bg-white dark:bg-gray-800" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
                </div>
              </div>

              <Field label="ঠিকানা" value={form.location} onChange={(v) => setForm({ ...form, location: v })} placeholder="যেমন: ঢাকা, বাংলাদেশ" />
              <Field label="ওয়েবসাইট" value={form.website} onChange={(v) => setForm({ ...form, website: v })} placeholder="https://example.com" />
              <Field label="ফোন" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} placeholder="+8801XXXXXXXXX" />
            </div>

            {/* Social Links */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-brand-green border-b pb-2 dark:border-gray-800 flex items-center gap-2">
                <Globe size={16} /> Social Links
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Facebook URL" value={form.socialFb} onChange={(v) => setForm({ ...form, socialFb: v })} placeholder="facebook.com/username" />
                <Field label="Instagram URL" value={form.socialInsta} onChange={(v) => setForm({ ...form, socialInsta: v })} placeholder="instagram.com/username" />
                <Field label="YouTube URL" value={form.socialYt} onChange={(v) => setForm({ ...form, socialYt: v })} placeholder="youtube.com/@channel" />
              </div>
            </div>

            {/* Travel Info */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-brand-green border-b pb-2 dark:border-gray-800 flex items-center gap-2">
                <Plane size={16} /> Travel Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-brand-stone font-medium flex items-center gap-1"><Droplet size={12}/> ব্লাড গ্রুপ</label>
                  <select className="input mt-1 w-full bg-white dark:bg-gray-800" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                    <option value="">সিলেক্ট করুন</option>
                    {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-brand-stone font-medium">ট্রাভেল স্টাইল</label>
                  <select className="input mt-1 w-full bg-white dark:bg-gray-800" value={form.travelStyle} onChange={(e) => setForm({ ...form, travelStyle: e.target.value })}>
                    <option value="">সিলেক্ট করুন</option>
                    {TRAVEL_STYLES.map(ts => <option key={ts} value={ts}>{ts}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-brand-stone font-medium flex items-center gap-1"><Languages size={12}/> ভাষা</label>
                  <input className="input mt-1 w-full bg-white dark:bg-gray-800" value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} placeholder="বাংলা, ইংরেজি, হিন্দি" />
                </div>
                <div>
                  <label className="text-xs text-brand-stone font-medium flex items-center gap-1"><Wallet size={12}/> কারেন্সি</label>
                  <select className="input mt-1 w-full bg-white dark:bg-gray-800" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                    <option value="BDT">BDT (৳)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="INR">INR (₹)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-brand-stone font-medium mb-2 block">ট্রাভেল ইন্টারেস্ট</label>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((interest) => (
                    <button key={interest} onClick={() => toggleInterest(interest)} className={`px-3 py-1.5 rounded-full text-sm font-medium transition border ${interests.includes(interest) ? 'bg-brand-green text-white border-brand-green shadow-sm' : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'}`}>
                      {interest}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Privacy */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-brand-green border-b pb-2 dark:border-gray-800 flex items-center gap-2">
                <Shield size={16} /> Privacy Settings
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-brand-stone font-medium">প্রোফাইল ভিজিবিলিটি</label>
                  <select className="input mt-1 w-full bg-white dark:bg-gray-800" value={form.profileVisibility} onChange={(e) => setForm({ ...form, profileVisibility: e.target.value })}>
                    <option value="public">সবার জন্য</option>
                    <option value="friends">শুধু ফ্রেন্ডস</option>
                    <option value="private">প্রাইভেট</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-brand-stone font-medium">মেসেজ পারমিশন</label>
                  <select className="input mt-1 w-full bg-white dark:bg-gray-800" value={form.allowMessages ? 'yes' : 'no'} onChange={(e) => setForm({ ...form, allowMessages: e.target.value === 'yes' })}>
                    <option value="yes">সবাই</option>
                    <option value="no">শুধু ফ্রেন্ডরা</option>
                  </select>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Sticky Save Button */}
      <div className="fixed bottom-16 left-0 right-0 p-4 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-t border-gray-200 dark:border-gray-800 z-40 lg:bottom-0 lg:left-64">
        <div className="max-w-2xl mx-auto">
          <button onClick={save} disabled={saving || uploading} className="bg-brand-green text-white rounded-xl w-full py-3 flex items-center justify-center gap-2 font-semibold hover:bg-green-800 transition disabled:opacity-50 shadow-md">
            {(saving || uploading) ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
            {uploading ? 'ছবি আপলোড হচ্ছে...' : saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, textarea, prefix, maxLength, placeholder }) {
  const Wrapper = textarea ? 'textarea' : 'input';
  return (
    <div>
      <label className="text-xs text-brand-stone font-medium">{label}</label>
      <div className="relative mt-1">
        {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-stone text-sm">{prefix}</span>}
        <Wrapper
          className={`input w-full ${prefix ? 'pl-8' : ''} ${textarea ? 'min-h-[80px] py-2' : ''}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={maxLength}
          placeholder={placeholder}
        />
      </div>
      {maxLength && <p className="text-xs text-brand-stone text-right mt-1">{value.length} / {maxLength}</p>}
    </div>
  );
}