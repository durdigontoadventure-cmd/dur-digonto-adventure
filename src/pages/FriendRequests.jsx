import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  collection, query, where, onSnapshot, doc, updateDoc, deleteDoc,
  arrayUnion, arrayRemove, serverTimestamp, getDocs, writeBatch,
  getDoc, limit
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import {
  Users, UserPlus, UserCheck, UserX, Clock, Check, X, Ban,
  Search, Loader2, AlertCircle, RefreshCw, MessageCircle,
  MapPin, Globe, Shield, ChevronRight, Eye, Trash2,
  Send, Inbox, Heart, Sparkles, Filter
} from 'lucide-react';
import toast from 'react-hot-toast';

const TABS = [
  { id: 'received', label: 'Received', icon: Inbox },
  { id: 'sent', label: 'Sent', icon: Send },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'blocked', label: 'Blocked', icon: Ban },
];

export default function FriendRequests() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('received');
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [friends, setFriends] = useState([]);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [userCache, setUserCache] = useState({});

  // ✅ ইউজার ডেটা ক্যাশ
  const fetchUserData = async (uid) => {
    if (userCache[uid]) return userCache[uid];
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) {
        const data = { id: snap.id, ...snap.data() };
        setUserCache(prev => ({ ...prev, [uid]: data }));
        return data;
      }
    } catch (err) {
      console.error(err);
    }
    return null;
  };

  // ✅ Received Requests লোড
  useEffect(() => {
    if (!user) return;
    setLoading(true);

    const q = query(
      collection(db, 'friendRequests'),
      where('receiverId', '==', user.uid),
      where('status', '==', 'pending')
    );

    const unsub = onSnapshot(q, async (snap) => {
      const requests = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const enriched = await Promise.all(
        requests.map(async (req) => {
          const senderData = await fetchUserData(req.senderId);
          return { ...req, senderData };
        })
      );
      setReceivedRequests(enriched);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return () => unsub();
  }, [user]);

  // ✅ Sent Requests লোড
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'friendRequests'),
      where('senderId', '==', user.uid),
      where('status', '==', 'pending')
    );

    const unsub = onSnapshot(q, async (snap) => {
      const requests = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const enriched = await Promise.all(
        requests.map(async (req) => {
          const receiverData = await fetchUserData(req.receiverId);
          return { ...req, receiverData };
        })
      );
      setSentRequests(enriched);
    }, (err) => console.error(err));

    return () => unsub();
  }, [user]);

  // ✅ Friends লোড
  useEffect(() => {
    if (!user || !profile?.friends) {
      setFriends([]);
      return;
    }

    const loadFriends = async () => {
      const friendData = await Promise.all(
        profile.friends.map(uid => fetchUserData(uid))
      );
      setFriends(friendData.filter(Boolean));
    };
    loadFriends();
  }, [user, profile?.friends]);

  // ✅ Blocked Users লোড
  useEffect(() => {
    if (!user || !profile?.blockedUsers) {
      setBlockedUsers([]);
      return;
    }

    const loadBlocked = async () => {
      const blockedData = await Promise.all(
        profile.blockedUsers.map(uid => fetchUserData(uid))
      );
      setBlockedUsers(blockedData.filter(Boolean));
    };
    loadBlocked();
  }, [user, profile?.blockedUsers]);

  // ✅ Suggested Users লোড
  useEffect(() => {
    if (!user) return;
    const fetchSuggested = async () => {
      try {
        const snap = await getDocs(query(collection(db, 'users'), limit(20)));
        const users = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(u =>
            u.id !== user.uid &&
            !profile?.friends?.includes(u.id) &&
            !profile?.blockedUsers?.includes(u.id)
          );
        setSuggestedUsers(users.slice(0, 10));
      } catch (err) {
        console.error(err);
      }
    };
    fetchSuggested();
  }, [user, profile?.friends, profile?.blockedUsers]);

  // ✅ Accept Request
  const handleAccept = async (request) => {
    if (!user || processing) return;
    setProcessing(true);
    try {
      const batch = writeBatch(db);
      const requestId = [request.senderId, request.receiverId].sort().join('_');

      // রিকোয়েস্ট আপডেট
      batch.update(doc(db, 'friendRequests', request.id), {
        status: 'accepted',
        respondedAt: serverTimestamp(),
      });

      // দুই ইউজারের friends অ্যারেতে যোগ
      batch.update(doc(db, 'users', user.uid), {
        friends: arrayUnion(request.senderId),
      });
      batch.update(doc(db, 'users', request.senderId), {
        friends: arrayUnion(user.uid),
      });

      // নোটিফিকেশন পাঠানো
      const notifRef = doc(collection(db, 'notifications'));
      batch.set(notifRef, {
        receiverId: request.senderId,
        senderId: user.uid,
        senderName: profile?.name || 'User',
        senderAvatar: profile?.avatar || '',
        type: 'friend_accepted',
        text: 'আপনার ফ্রেন্ড রিকোয়েস্ট গ্রহণ করেছেন',
        read: false,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      toast.success('ফ্রেন্ড রিকোয়েস্ট গ্রহণ করা হয়েছে! 🎉');
    } catch (err) {
      console.error(err);
      toast.error('সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ Decline Request
  const handleDecline = async (request) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'friendRequests', request.id), {
        status: 'declined',
        respondedAt: serverTimestamp(),
      });
      toast.success('রিকোয়েস্ট বাতিল করা হয়েছে');
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ Cancel Sent Request
  const handleCancel = async (request) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'friendRequests', request.id));
      toast.success('রিকোয়েস্ট বাতিল করা হয়েছে');
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ Block User
  const handleBlock = async (userId, userName) => {
    if (!user || !window.confirm(`${userName}-কে ব্লক করতে চান?`)) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', user.uid), {
        blockedUsers: arrayUnion(userId),
        friends: arrayRemove(userId),
      });
      await batch.commit();
      toast.success(`${userName}-কে ব্লক করা হয়েছে`);
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ Unblock User
  const handleUnblock = async (userId, userName) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        blockedUsers: arrayRemove(userId),
      });
      toast.success(`${userName}-কে আনব্লক করা হয়েছে`);
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ Unfriend
  const handleUnfriend = async (userId, userName) => {
    if (!user || !window.confirm(`${userName}-কে আনফ্রেন্ড করতে চান?`)) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', user.uid), {
        friends: arrayRemove(userId),
      });
      batch.update(doc(db, 'users', userId), {
        friends: arrayRemove(user.uid),
      });
      await batch.commit();
      toast.success(`${userName}-কে আনফ্রেন্ড করা হয়েছে`);
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ Send Friend Request (সাজেস্টেড ইউজার থেকে)
  const handleSendRequest = async (targetUser) => {
    if (!user) return toast.error('লগইন করুন');
    try {
      const requestId = [user.uid, targetUser.id].sort().join('_');
      await updateDoc(doc(db, 'friendRequests', requestId), {
        senderId: user.uid,
        senderName: profile?.name || 'User',
        senderAvatar: profile?.avatar || '',
        senderUsername: profile?.username || '',
        receiverId: targetUser.id,
        receiverName: targetUser.name || 'User',
        type: 'friend',
        message: '',
        status: 'pending',
        createdAt: serverTimestamp(),
      }).catch(async () => {
        // ডকুমেন্ট না থাকলে তৈরি
        const { setDoc } = await import('firebase/firestore');
        await setDoc(doc(db, 'friendRequests', requestId), {
          senderId: user.uid,
          senderName: profile?.name || 'User',
          senderAvatar: profile?.avatar || '',
          senderUsername: profile?.username || '',
          receiverId: targetUser.id,
          receiverName: targetUser.name || 'User',
          type: 'friend',
          message: '',
          status: 'pending',
          createdAt: serverTimestamp(),
        });
      });

      // নোটিফিকেশন
      const notifRef = doc(collection(db, 'notifications'));
      await updateDoc(notifRef, {
        receiverId: targetUser.id,
        senderId: user.uid,
        senderName: profile?.name || 'User',
        senderAvatar: profile?.avatar || '',
        type: 'friend_request',
        requestSenderId: user.uid,
        text: 'আপনাকে ফ্রেন্ড রিকোয়েস্ট পাঠিয়েছেন',
        read: false,
        createdAt: serverTimestamp(),
      }).catch(async () => {
        const { setDoc } = await import('firebase/firestore');
        await setDoc(notifRef, {
          receiverId: targetUser.id,
          senderId: user.uid,
          senderName: profile?.name || 'User',
          senderAvatar: profile?.avatar || '',
          type: 'friend_request',
          requestSenderId: user.uid,
          text: 'আপনাকে ফ্রেন্ড রিকোয়েস্ট পাঠিয়েছেন',
          read: false,
          createdAt: serverTimestamp(),
        });
      });

      toast.success('ফ্রেন্ড রিকোয়েস্ট পাঠানো হয়েছে!');
      setSuggestedUsers(prev => prev.filter(u => u.id !== targetUser.id));
    } catch (err) {
      console.error(err);
      toast.error('রিকোয়েস্ট পাঠাতে সমস্যা হয়েছে');
    }
  };

  // ✅ ইউজার সার্চ
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!search.trim()) return;
    setSearching(true);
    try {
      const snap = await getDocs(collection(db, 'users'));
      const users = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(u =>
          u.id !== user.uid &&
          (u.name?.toLowerCase().includes(search.toLowerCase()) ||
            u.username?.toLowerCase().includes(search.toLowerCase()))
        );
      setSearchResults(users);
    } catch (err) {
      toast.error('সার্চ করতে সমস্যা হয়েছে');
    } finally {
      setSearching(false);
    }
  };

  // ✅ ট্যাব অনুযায়ী ডেটা
  const getTabData = () => {
    if (activeTab === 'received') return receivedRequests;
    if (activeTab === 'sent') return sentRequests;
    if (activeTab === 'friends') return friends;
    if (activeTab === 'blocked') return blockedUsers;
    return [];
  };

  const tabData = getTabData();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy flex items-center justify-center pt-20">
        <Loader2 className="animate-spin text-brand-green" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-20 font-sans">
      <div className="max-w-3xl mx-auto px-4">

        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <Users className="text-brand-green" /> Friend Requests
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {receivedRequests.length > 0
                ? `${receivedRequests.length}টি অপেক্ষমাণ রিকোয়েস্ট`
                : 'সব রিকোয়েস্ট পড়া হয়েছে'}
            </p>
          </div>
          <button
            onClick={() => setShowSearch(!showSearch)}
            className="bg-brand-green text-white p-3 rounded-full shadow-md hover:bg-green-700 transition"
          >
            <Search size={20} />
          </button>
        </div>

        {/* Search Bar */}
        {showSearch && (
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-800 mb-4">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="নাম বা ইউজারনেম খুঁজুন..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="bg-brand-green text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-green-700 transition disabled:opacity-50"
              >
                {searching ? <Loader2 size={16} className="animate-spin" /> : 'খুঁজুন'}
              </button>
            </form>

            {searchResults.length > 0 && (
              <div className="mt-3 space-y-2">
                {searchResults.map(u => (
                  <div key={u.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                    <img
                      src={u.avatar || `https://ui-avatars.com/api/?name=${u.name}&background=22c55e&color=fff`}
                      alt={u.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-sm text-gray-800 dark:text-white">{u.name}</p>
                      <p className="text-xs text-gray-500">@{u.username || 'user'}</p>
                    </div>
                    <button
                      onClick={() => handleSendRequest(u)}
                      className="bg-brand-green text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-green-700 transition flex items-center gap-1"
                    >
                      <UserPlus size={12} /> Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1 scrollbar-hide">
          {TABS.map(tab => {
            const count = tab.id === 'received' ? receivedRequests.length
              : tab.id === 'sent' ? sentRequests.length
                : tab.id === 'friends' ? friends.length
                  : blockedUsers.length;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                  activeTab === tab.id
                    ? 'bg-brand-green text-white shadow-md'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800'
                }`}
              >
                <tab.icon size={14} /> {tab.label}
                {count > 0 && (
                  <span className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full ${
                    activeTab === tab.id ? 'bg-white/20' : 'bg-red-500 text-white'
                  }`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content */}
        {tabData.length === 0 ? (
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-12 text-center border border-gray-100 dark:border-gray-800">
            <Users size={48} className="mx-auto text-gray-300 dark:text-gray-700 mb-4" />
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">
              {activeTab === 'received' ? 'কোনো অপেক্ষমাণ রিকোয়েস্ট নেই'
                : activeTab === 'sent' ? 'কোনো পাঠানো রিকোয়েস্ট নেই'
                  : activeTab === 'friends' ? 'আপনার কোনো ফ্রেন্ড নেই'
                    : 'কোনো ব্লক করা ইউজার নেই'}
            </h3>
            <p className="text-sm text-gray-500">
              {activeTab === 'friends' ? 'নতুন ফ্রেন্ড খুঁজতে সার্চ করুন' : ''}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeTab === 'received' && receivedRequests.map(req => (
              <div key={req.id} className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800">
                <div className="flex items-start gap-3">
                  <Link to={`/profile/${req.senderData?.username || req.senderId}`}>
                    <img
                      src={req.senderData?.avatar || `https://ui-avatars.com/api/?name=${req.senderData?.name || 'User'}&background=22c55e&color=fff`}
                      alt={req.senderData?.name}
                      className="w-14 h-14 rounded-full object-cover border-2 border-brand-green"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link to={`/profile/${req.senderData?.username || req.senderId}`} className="font-bold text-gray-800 dark:text-white hover:text-brand-green transition">
                      {req.senderData?.name || 'User'}
                    </Link>
                    <p className="text-xs text-gray-500">@{req.senderData?.username || 'user'}</p>
                    {req.message && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 italic">"{req.message}"</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                      <Clock size={10} /> {req.createdAt?.toDate?.().toLocaleString() || 'Just now'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => handleAccept(req)}
                    disabled={processing}
                    className="flex-1 bg-brand-green text-white py-2 rounded-xl font-semibold text-sm hover:bg-green-700 transition flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <Check size={16} /> Accept
                  </button>
                  <button
                    onClick={() => handleDecline(req)}
                    disabled={processing}
                    className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 py-2 rounded-xl font-semibold text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <X size={16} /> Decline
                  </button>
                  <button
                    onClick={() => handleBlock(req.senderId, req.senderData?.name)}
                    className="px-3 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 py-2 rounded-xl font-semibold text-sm hover:bg-red-200 transition"
                    title="Block"
                  >
                    <Ban size={16} />
                  </button>
                </div>
              </div>
            ))}

            {activeTab === 'sent' && sentRequests.map(req => (
              <div key={req.id} className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-3">
                  <Link to={`/profile/${req.receiverData?.username || req.receiverId}`}>
                    <img
                      src={req.receiverData?.avatar || `https://ui-avatars.com/api/?name=${req.receiverData?.name || 'User'}&background=22c55e&color=fff`}
                      alt={req.receiverData?.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  </Link>
                  <div className="flex-1">
                    <Link to={`/profile/${req.receiverData?.username || req.receiverId}`} className="font-bold text-sm text-gray-800 dark:text-white hover:text-brand-green transition">
                      {req.receiverData?.name || 'User'}
                    </Link>
                    <p className="text-xs text-gray-500">@{req.receiverData?.username || 'user'}</p>
                    <span className="inline-flex items-center gap-1 text-xs text-yellow-600 mt-1">
                      <Clock size={10} /> Pending
                    </span>
                  </div>
                  <button
                    onClick={() => handleCancel(req)}
                    className="px-3 py-1.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-lg text-xs font-semibold hover:bg-red-100 hover:text-red-600 transition flex items-center gap-1"
                  >
                    <X size={12} /> Cancel
                  </button>
                </div>
              </div>
            ))}

            {activeTab === 'friends' && friends.map(friend => (
              <div key={friend.id} className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 flex items-center gap-3">
                <Link to={`/profile/${friend.username || friend.id}`}>
                  <img
                    src={friend.avatar || `https://ui-avatars.com/api/?name=${friend.name}&background=22c55e&color=fff`}
                    alt={friend.name}
                    className="w-12 h-12 rounded-full object-cover border-2 border-brand-green"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/profile/${friend.username || friend.id}`} className="font-bold text-sm text-gray-800 dark:text-white hover:text-brand-green transition">
                    {friend.name}
                  </Link>
                  <p className="text-xs text-gray-500">@{friend.username || 'user'}</p>
                </div>
                <div className="flex gap-2">
                  <Link
                    to={`/profile/${friend.username || friend.id}`}
                    className="p-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-brand-green hover:text-white transition"
                    title="View Profile"
                  >
                    <Eye size={16} />
                  </Link>
                  <button
                    onClick={() => handleUnfriend(friend.id, friend.name)}
                    className="p-2 bg-red-100 dark:bg-red-900/30 text-red-600 rounded-lg hover:bg-red-200 transition"
                    title="Unfriend"
                  >
                    <UserX size={16} />
                  </button>
                  <button
                    onClick={() => handleBlock(friend.id, friend.name)}
                    className="p-2 bg-orange-100 dark:bg-orange-900/30 text-orange-600 rounded-lg hover:bg-orange-200 transition"
                    title="Block"
                  >
                    <Ban size={16} />
                  </button>
                </div>
              </div>
            ))}

            {activeTab === 'blocked' && blockedUsers.map(blocked => (
              <div key={blocked.id} className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 flex items-center gap-3">
                <img
                  src={blocked.avatar || `https://ui-avatars.com/api/?name=${blocked.name}&background=22c55e&color=fff`}
                  alt={blocked.name}
                  className="w-12 h-12 rounded-full object-cover grayscale"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-gray-800 dark:text-white">{blocked.name}</p>
                  <p className="text-xs text-gray-500">@{blocked.username || 'user'}</p>
                </div>
                <button
                  onClick={() => handleUnblock(blocked.id, blocked.name)}
                  className="px-3 py-1.5 bg-brand-green text-white rounded-lg text-xs font-semibold hover:bg-green-700 transition"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Suggested Users (শুধু Friends ট্যাবে) */}
        {activeTab === 'friends' && suggestedUsers.length > 0 && (
          <div className="mt-6">
            <h2 className="font-bold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
              <Sparkles size={18} className="text-yellow-500" /> সাজেস্টেড ট্রাভেলার
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {suggestedUsers.map(u => (
                <div key={u.id} className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 flex items-center gap-3">
                  <Link to={`/profile/${u.username || u.id}`}>
                    <img
                      src={u.avatar || `https://ui-avatars.com/api/?name=${u.name}&background=22c55e&color=fff`}
                      alt={u.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-gray-800 dark:text-white truncate">{u.name}</p>
                    <p className="text-xs text-gray-500">@{u.username || 'user'}</p>
                  </div>
                  <button
                    onClick={() => handleSendRequest(u)}
                    className="bg-brand-green text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-green-700 transition flex items-center gap-1"
                  >
                    <UserPlus size={12} /> Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}