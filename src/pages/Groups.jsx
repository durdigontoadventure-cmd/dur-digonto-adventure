import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  collection, query, onSnapshot, limit,
  doc, updateDoc, arrayUnion, serverTimestamp, addDoc
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import {
  Users, Plus, Search, MapPin, Lock, Globe, Shield, Eye, UserPlus,
  Loader2, X, Check, Compass, Image as ImageIcon
} from 'lucide-react';
import toast from 'react-hot-toast';
import { uploadToCloudinary } from '../lib/cloudinary';

const CATEGORIES = [
  { id: 'all', label: 'সব', icon: '🌍' },
  { id: 'travel', label: 'ট্রাভেল', icon: '✈️' },
  { id: 'trekking', label: 'ট্রেকিং', icon: '🥾' },
  { id: 'camping', label: 'ক্যাম্পিং', icon: '⛺' },
  { id: 'beach', label: 'বিচ', icon: '🏖️' },
  { id: 'hill', label: 'হিল', icon: '⛰️' },
  { id: 'photography', label: 'ফটোগ্রাফি', icon: '📸' },
  { id: 'food', label: 'ফুড', icon: '🍜' },
];

const PRIVACY_OPTIONS = [
  { id: 'public', label: 'Public', icon: Globe, desc: 'যে কেউ যোগ দিতে পারবে' },
  { id: 'private', label: 'Private', icon: Lock, desc: 'অ্যাপ্রুভাল লাগবে' },
  { id: 'secret', label: 'Secret', icon: Shield, desc: 'শুধু ইনভাইটে' }, // ✅ Shield এখন import করা আছে
];

export default function Groups() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [suggestedGroups, setSuggestedGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('my');
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [newGroup, setNewGroup] = useState({
    name: '',
    description: '',
    category: 'travel',
    privacy: 'public',
    location: '',
    rules: '',
    cover: '', // ✅ ব্যানার URL
  });

  // ✅ গ্রুপ লোড
  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, 'groups'), limit(100));

    const unsub = onSnapshot(q, (snap) => {
      const allGroups = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setGroups(allGroups);

      if (user) {
        const mine = allGroups.filter(g => g.memberIds?.includes(user.uid));
        const suggested = allGroups.filter(g => !g.memberIds?.includes(user.uid));
        setMyGroups(mine);
        setSuggestedGroups(suggested);
      } else {
        setMyGroups([]);
        setSuggestedGroups(allGroups);
      }
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return () => unsub();
  }, [user]);

  // ✅ ব্যানার আপলোড
  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const res = await uploadToCloudinary(file, null, 'dda/group-covers');
      setNewGroup(prev => ({ ...prev, cover: res.url }));
      toast.success('ব্যানার ছবি আপলোড হয়েছে');
    } catch (err) {
      console.error(err);
      toast.error('ছবি আপলোড করতে সমস্যা হয়েছে');
    } finally {
      setUploadingCover(false);
    }
  };

  // ✅ গ্রুপ তৈরি
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('লগইন করুন');
    if (!newGroup.name.trim()) return toast.error('গ্রুপের নাম দিন');

    setCreating(true);
    try {
      const groupRef = await addDoc(collection(db, 'groups'), {
        name: newGroup.name.trim(),
        description: newGroup.description.trim(),
        avatar: '',
        cover: newGroup.cover || '',
        privacy: newGroup.privacy,
        category: newGroup.category,
        location: newGroup.location.trim(),
        rules: newGroup.rules.trim(),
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
      });

      toast.success('গ্রুপ তৈরি হয়েছে! 🎉');
      setShowCreateModal(false);
      setNewGroup({ name: '', description: '', category: 'travel', privacy: 'public', location: '', rules: '', cover: '' });
      navigate(`/groups/${groupRef.id}`);
    } catch (err) {
      console.error(err);
      toast.error('গ্রুপ তৈরি করতে সমস্যা হয়েছে');
    } finally {
      setCreating(false);
    }
  };

  // ✅ গ্রুপ জয়েন
  const handleJoinGroup = async (e, group) => {
    e.stopPropagation();
    if (!user) return toast.error('লগইন করুন');

    try {
      if (group.privacy === 'public') {
        await updateDoc(doc(db, 'groups', group.id), {
          memberIds: arrayUnion(user.uid),
          membersCount: (group.membersCount || 0) + 1,
        });
        toast.success('গ্রুপে যোগ দিয়েছেন! 🎉');
      } else {
        await updateDoc(doc(db, 'groups', group.id), {
          pendingMemberIds: arrayUnion(user.uid),
        });
        toast.success('জয়েন রিকোয়েস্ট পাঠানো হয়েছে');
      }
    } catch (err) {
      console.error(err);
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ ফিল্টার
  const getFilteredGroups = () => {
    let list = activeTab === 'my' ? myGroups : suggestedGroups;
    if (activeCategory !== 'all') list = list.filter(g => g.category === activeCategory);
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(g =>
        g.name?.toLowerCase().includes(s) ||
        g.description?.toLowerCase().includes(s) ||
        g.location?.toLowerCase().includes(s)
      );
    }
    return list;
  };

  const filteredGroups = getFilteredGroups();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy flex items-center justify-center pt-20">
        <Loader2 className="animate-spin text-brand-green" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-20 font-sans">
      <div className="max-w-5xl mx-auto px-4">

        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <Users className="text-brand-green" /> Groups
            </h1>
            <p className="text-sm text-gray-500 mt-1">ট্রাভেল কমিউনিটি আবিষ্কার করুন</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-brand-green text-white px-4 py-2.5 rounded-xl font-semibold text-sm hover:bg-green-700 transition flex items-center gap-2"
          >
            <Plus size={16} /> নতুন গ্রুপ
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="গ্রুপ খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green/40 dark:text-white"
          />
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab('my')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 ${
              activeTab === 'my'
                ? 'bg-brand-green text-white shadow-md'
                : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800'
            }`}
          >
            <Users size={16} /> আমার গ্রুপ ({myGroups.length})
          </button>
          <button
            onClick={() => setActiveTab('discover')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 ${
              activeTab === 'discover'
                ? 'bg-brand-green text-white shadow-md'
                : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800'
            }`}
          >
            <Compass size={16} /> ডিসকভার ({suggestedGroups.length})
          </button>
        </div>

        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide mb-2">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                activeCategory === cat.id
                  ? 'bg-brand-green text-white shadow-md'
                  : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800'
              }`}
            >
              {cat.icon} {cat.label}
            </button>
          ))}
        </div>

        {/* Groups Grid */}
        {filteredGroups.length === 0 ? (
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-12 text-center border border-gray-100 dark:border-gray-800">
            <Users size={48} className="mx-auto text-gray-300 dark:text-gray-700 mb-4" />
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">
              {activeTab === 'my' ? 'আপনি এখনো কোনো গ্রুপে যোগ দেননি' : 'কোনো গ্রুপ পাওয়া যায়নি'}
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              {activeTab === 'my' ? 'ডিসকভার ট্যাব থেকে গ্রুপ খুঁজুন' : 'অন্য ক্যাটাগরি বা নাম দিয়ে সার্চ করুন'}
            </p>
            {activeTab === 'my' && (
              <button
                onClick={() => setActiveTab('discover')}
                className="bg-brand-green text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-green-700 transition"
              >
                গ্রুপ ডিসকভার করুন
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGroups.map(group => (
              <div
                key={group.id}
                onClick={() => navigate(`/groups/${group.id}`)}
                className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden cursor-pointer hover:shadow-md transition group"
              >
                {/* Cover */}
                <div className="relative h-32 bg-gradient-to-r from-brand-green to-emerald-600">
                  {group.cover && (
                    <img src={group.cover} alt="" className="w-full h-full object-cover opacity-90" />
                  )}
                  <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm text-white px-2 py-1 rounded-full text-[10px] font-semibold flex items-center gap-1">
                    {group.privacy === 'public' ? <Globe size={10} /> : <Lock size={10} />}
                    {group.privacy}
                  </div>
                </div>

                {/* Info */}
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-14 h-14 rounded-xl bg-brand-green flex items-center justify-center text-white font-bold text-xl -mt-8 border-4 border-white dark:border-gray-900 shadow-md">
                      {group.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-base text-gray-800 dark:text-white truncate">{group.name}</h3>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                        <Users size={12} /> {group.membersCount || 1} সদস্য
                      </p>
                    </div>
                  </div>

                  {group.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2">{group.description}</p>
                  )}

                  {group.location && (
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-2">
                      <MapPin size={12} /> {group.location}
                    </p>
                  )}

                  <div className="flex gap-2 mt-4">
                    {myGroups.some(g => g.id === group.id) ? (
                      <button className="flex-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-1">
                        <Check size={14} /> Joined
                      </button>
                    ) : (
                      <button
                        onClick={(e) => handleJoinGroup(e, group)}
                        className="flex-1 bg-brand-green text-white py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition flex items-center justify-center gap-1"
                      >
                        <UserPlus size={14} /> {group.privacy === 'public' ? 'Join' : 'Request'}
                      </button>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); navigate(`/groups/${group.id}`); }}
                      className="px-3 py-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-200 dark:hover:bg-gray-700 transition"
                    >
                      <Eye size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Group Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">নতুন গ্রুপ তৈরি করুন</h2>
              <button onClick={() => setShowCreateModal(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              {/* ✅ ব্যানার ছবি আপলোড */}
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">ব্যানার / কভার ছবি</label>
                <div className="mt-1 relative h-32 rounded-xl bg-gray-100 dark:bg-gray-800 overflow-hidden border border-gray-200 dark:border-gray-700">
                  {newGroup.cover ? (
                    <img src={newGroup.cover} alt="cover" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                      <ImageIcon size={28} />
                      <span className="text-xs mt-1">কভার ছবি দিন (ঐচ্ছিক)</span>
                    </div>
                  )}
                  <label className="absolute bottom-2 right-2 bg-black/70 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1 hover:bg-black transition">
                    {uploadingCover ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                    {newGroup.cover ? 'বদলান' : 'আপলোড'}
                    <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" disabled={uploadingCover} />
                  </label>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">গ্রুপের নাম *</label>
                <input
                  type="text"
                  value={newGroup.name}
                  onChange={(e) => setNewGroup(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="যেমন: Sajek Travelers"
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">বর্ণনা</label>
                <textarea
                  value={newGroup.description}
                  onChange={(e) => setNewGroup(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  placeholder="গ্রুপ সম্পর্কে সংক্ষিপ্ত বর্ণনা..."
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">ক্যাটাগরি</label>
                  <select
                    value={newGroup.category}
                    onChange={(e) => setNewGroup(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                  >
                    {CATEGORIES.filter(c => c.id !== 'all').map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.icon} {cat.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">প্রাইভেসি</label>
                  <select
                    value={newGroup.privacy}
                    onChange={(e) => setNewGroup(prev => ({ ...prev, privacy: e.target.value }))}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                  >
                    {PRIVACY_OPTIONS.map(opt => (
                      <option key={opt.id} value={opt.id}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">লোকেশন (ঐচ্ছিক)</label>
                <input
                  type="text"
                  value={newGroup.location}
                  onChange={(e) => setNewGroup(prev => ({ ...prev, location: e.target.value }))}
                  placeholder="যেমন: Sajek, Rangamati"
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">গ্রুপের নিয়ম (ঐচ্ছিক)</label>
                <textarea
                  value={newGroup.rules}
                  onChange={(e) => setNewGroup(prev => ({ ...prev, rules: e.target.value }))}
                  rows={3}
                  placeholder="গ্রুপের নিয়মাবলী..."
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full bg-brand-green text-white py-3 rounded-xl font-bold hover:bg-green-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {creating ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
                গ্রুপ তৈরি করুন
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}