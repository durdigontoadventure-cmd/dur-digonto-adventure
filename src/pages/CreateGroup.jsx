import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../lib/cloudinary';
import {
  ArrowLeft, Upload, X, Plus, Loader2, Users, Globe, Lock,
  Shield, MapPin, Image as ImageIcon, Check, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORIES = [
  { id: 'travel', label: 'ট্রাভেল', icon: '✈️' },
  { id: 'trekking', label: 'ট্রেকিং', icon: '🥾' },
  { id: 'camping', label: 'ক্যাম্পিং', icon: '⛺' },
  { id: 'beach', label: 'বিচ', icon: '🏖️' },
  { id: 'hill', label: 'হিল', icon: '⛰️' },
  { id: 'photography', label: 'ফটোগ্রাফি', icon: '📸' },
  { id: 'food', label: 'ফুড', icon: '🍜' },
  { id: 'adventure', label: 'অ্যাডভেঞ্চার', icon: '🧗' },
];

const PRIVACY_OPTIONS = [
  { id: 'public', label: 'Public', icon: Globe, desc: 'যে কেউ গ্রুপ খুঁজে ও যোগ দিতে পারবে' },
  { id: 'private', label: 'Private', icon: Lock, desc: 'জয়েন করতে অ্যাপ্রুভাল লাগবে' },
  { id: 'secret', label: 'Secret', icon: Shield, desc: 'শুধু ইনভাইটে যোগ দেওয়া যাবে' },
];

export default function CreateGroup() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'travel',
    privacy: 'public',
    location: '',
    rules: '',
    cover: '',
    avatar: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // ✅ কভার ফটো আপলোড
  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error('ছবি ৫ MB এর কম হতে হবে');

    setUploadingCover(true);
    try {
      const res = await uploadToCloudinary(file, null, 'dda/groups');
      setFormData(prev => ({ ...prev, cover: res.url }));
      toast.success('কভার ফটো আপলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      toast.error('আপলোড করতে সমস্যা হয়েছে');
    } finally {
      setUploadingCover(false);
    }
  };

  // ✅ অ্যাভাটার আপলোড
  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error('ছবি ২ MB এর কম হতে হবে');

    setUploadingAvatar(true);
    try {
      const res = await uploadToCloudinary(file, null, 'dda/groups');
      setFormData(prev => ({ ...prev, avatar: res.url }));
      toast.success('গ্রুপ আইকন আপলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      toast.error('আপলোড করতে সমস্যা হয়েছে');
    } finally {
      setUploadingAvatar(false);
    }
  };

  // ✅ গ্রুপ তৈরি
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('লগইন করুন');
    if (!formData.name.trim()) return toast.error('গ্রুপের নাম দিন');
    if (formData.name.length < 3) return toast.error('গ্রুপের নাম কমপক্ষে ৩ অক্ষরের হতে হবে');

    setLoading(true);
    try {
      const groupRef = await addDoc(collection(db, 'groups'), {
        name: formData.name.trim(),
        description: formData.description.trim(),
        category: formData.category,
        privacy: formData.privacy,
        location: formData.location.trim(),
        rules: formData.rules.trim(),
        cover: formData.cover,
        avatar: formData.avatar,
        adminIds: [user.uid],
        moderatorIds: [],
        memberIds: [user.uid],
        pendingMemberIds: [],
        bannedMemberIds: [],
        membersCount: 1,
        createdBy: user.uid,
        creatorName: profile?.name || 'User',
        creatorAvatar: profile?.avatar || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      toast.success('গ্রুপ সফলভাবে তৈরি হয়েছে! 🎉');
      navigate(`/groups/${groupRef.id}`);
    } catch (err) {
      console.error(err);
      toast.error('গ্রুপ তৈরি করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-20 font-sans">
      <div className="max-w-2xl mx-auto px-4">

        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-green mb-4 font-medium"
        >
          <ArrowLeft size={16} /> ফিরে যান
        </button>

        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-brand-green/10 p-3 rounded-xl">
              <Users className="text-brand-green" size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-white">নতুন গ্রুপ তৈরি করুন</h1>
              <p className="text-sm text-gray-500 mt-1">আপনার ট্রাভেল কমিউনিটি শুরু করুন</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Cover Photo */}
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">কভার ফটো</label>
              <div className="mt-1 relative h-40 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center">
                {formData.cover ? (
                  <>
                    <img src={formData.cover} alt="Cover" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, cover: '' }))}
                      className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full"
                    >
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <div className="text-center text-gray-400">
                    {uploadingCover ? (
                      <>
                        <Loader2 className="animate-spin mx-auto mb-2" size={28} />
                        <p className="text-sm">আপলোড হচ্ছে...</p>
                      </>
                    ) : (
                      <>
                        <ImageIcon size={28} className="mx-auto mb-2" />
                        <p className="text-sm">কভার ফটো আপলোড করুন</p>
                        <p className="text-xs mt-1">সর্বোচ্চ ৫ MB</p>
                      </>
                    )}
                  </div>
                )}
                {!uploadingCover && (
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                )}
              </div>
            </div>

            {/* Avatar */}
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">গ্রুপ আইকন</label>
              <div className="flex items-center gap-4 mt-2">
                <div className="relative">
                  {formData.avatar ? (
                    <img src={formData.avatar} alt="Avatar" className="w-20 h-20 rounded-2xl object-cover border-2 border-gray-200 dark:border-gray-700" />
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-gray-100 dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center">
                      {uploadingAvatar ? <Loader2 className="animate-spin text-gray-400" size={20} /> : <Upload size={20} className="text-gray-400" />}
                    </div>
                  )}
                  {!uploadingAvatar && (
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  )}
                </div>
                <div className="text-xs text-gray-500">
                  <p>গ্রুপের আইকন আপলোড করুন</p>
                  <p>সর্বোচ্চ ২ MB</p>
                </div>
              </div>
            </div>

            {/* Group Name */}
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">গ্রুপের নাম *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="যেমন: Sajek Travelers"
                maxLength={50}
                className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                required
              />
              <p className="text-xs text-gray-400 mt-1">{formData.name.length}/50</p>
            </div>

            {/* Description */}
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">বর্ণনা</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={3}
                placeholder="গ্রুপ সম্পর্কে সংক্ষিপ্ত বর্ণনা লিখুন..."
                maxLength={500}
                className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"
              />
              <p className="text-xs text-gray-400 mt-1">{formData.description.length}/500</p>
            </div>

            {/* Category & Privacy */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">ক্যাটাগরি</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">প্রাইভেসি</label>
                <select
                  name="privacy"
                  value={formData.privacy}
                  onChange={handleChange}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                >
                  {PRIVACY_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-400 mt-1">
                  {PRIVACY_OPTIONS.find(p => p.id === formData.privacy)?.desc}
                </p>
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">লোকেশন (ঐচ্ছিক)</label>
              <div className="relative mt-1">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="যেমন: Sajek, Rangamati"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                />
              </div>
            </div>

            {/* Rules */}
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">গ্রুপের নিয়ম (ঐচ্ছিক)</label>
              <textarea
                name="rules"
                value={formData.rules}
                onChange={handleChange}
                rows={4}
                placeholder="গ্রুপের নিয়মাবলী লিখুন...&#10;যেমন:&#10;১. সম্মানজনক আচরণ করুন&#10;২. স্প্যাম করবেন না"
                className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"
              />
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle size={18} className="text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div className="text-xs text-blue-700 dark:text-blue-300">
                <p className="font-semibold mb-1">গ্রুপ তৈরি করার পর:</p>
                <ul className="space-y-0.5 list-disc list-inside">
                  <li>আপনি গ্রুপের অ্যাডমিন হবেন</li>
                  <li>বন্ধুদের ইনভাইট করতে পারবেন</li>
                  <li>গ্রুপ পোস্ট, ইভেন্ট ও চ্যাট পরিচালনা করতে পারবেন</li>
                </ul>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || uploadingCover || uploadingAvatar}
              className="w-full bg-brand-green text-white py-3 rounded-xl font-bold hover:bg-green-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
              গ্রুপ তৈরি করুন
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}