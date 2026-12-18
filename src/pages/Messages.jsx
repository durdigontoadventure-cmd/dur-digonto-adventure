import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  collection, query, where, onSnapshot, getDocs, doc,
  updateDoc, arrayUnion, serverTimestamp, setDoc, orderBy, limit
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import {
  MessageCircle, Search, Plus, MoreVertical, Pin, PinOff,
  BellOff, Bell, Trash2, Check, CheckCheck, Clock, Loader2,
  Users, UserPlus, X, Send, Phone, Video, Image as ImageIcon,
  Smile, Mic, ArrowLeft, RefreshCw, AlertCircle, Circle
} from 'lucide-react';
import toast from 'react-hot-toast';

const TABS = [
  { id: 'all', label: 'All', icon: MessageCircle },
  { id: 'unread', label: 'Unread', icon: Bell },
  { id: 'groups', label: 'Groups', icon: Users },
];

export default function Messages() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [startingChat, setStartingChat] = useState(null);

  // ✅ কনভারসেশন লোড
  useEffect(() => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const q = query(
        collection(db, 'conversations'),
        where('participants', 'array-contains', user.uid),
        orderBy('lastMessageAt', 'desc'),
        limit(50)
      );

      const unsub = onSnapshot(q, (snap) => {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setConversations(data);
        setLoading(false);
      }, (err) => {
        console.error("Error loading conversations:", err);
        setError("চ্যাট লোড করতে সমস্যা হয়েছে।");
        setLoading(false);
      });

      return () => unsub();
    } catch (err) {
      console.error(err);
      setLoading(false);
      setError("চ্যাট লোড করতে সমস্যা হয়েছে।");
    }
  }, [user]);

  // ✅ সব ইউজার লোড (নতুন চ্যাটের জন্য)
  useEffect(() => {
    if (!showNewChat || !user) return;

    const fetchUsers = async () => {
      try {
        const snap = await getDocs(collection(db, 'users'));
        const users = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(u => u.id !== user.uid);
        setAllUsers(users);
      } catch (err) {
        console.error(err);
      }
    };
    fetchUsers();
  }, [showNewChat, user]);

  // ✅ নতুন চ্যাট শুরু
  const startChat = async (otherUser) => {
    if (!user || !otherUser) return;
    setStartingChat(otherUser.id);

    try {
      // আগে থেকে চ্যাট আছে কিনা চেক
      const chatsSnap = await getDocs(
        query(collection(db, 'conversations'), where('participants', 'array-contains', user.uid))
      );

      let existingChatId = null;
      chatsSnap.forEach((d) => {
        const data = d.data();
        if (data.participants?.includes(otherUser.id) && !data.isGroup) {
          existingChatId = d.id;
        }
      });

      if (existingChatId) {
        navigate(`/messages/${existingChatId}`);
      } else {
        // নতুন কনভারসেশন তৈরি
        const newChatRef = doc(collection(db, 'conversations'));
        await setDoc(newChatRef, {
          participants: [user.uid, otherUser.id],
          participantInfo: {
            [user.uid]: {
              name: profile?.name || 'User',
              avatar: profile?.avatar || '',
              username: profile?.username || '',
            },
            [otherUser.id]: {
              name: otherUser.name || 'User',
              avatar: otherUser.avatar || '',
              username: otherUser.username || '',
            },
          },
          lastMessage: '',
          lastMessageAt: serverTimestamp(),
          lastSenderId: '',
          unreadCount: { [user.uid]: 0, [otherUser.id]: 0 },
          typing: { [user.uid]: false, [otherUser.id]: false },
          lastSeen: { [user.uid]: serverTimestamp() },
          isGroup: false,
          pinnedBy: [],
          mutedBy: [],
          createdAt: serverTimestamp(),
        });
        navigate(`/messages/${newChatRef.id}`);
      }
    } catch (err) {
      console.error(err);
      toast.error('চ্যাট শুরু করতে সমস্যা হয়েছে');
    } finally {
      setStartingChat(null);
    }
  };

  // ✅ পিন টগল
  const togglePin = async (e, conv) => {
    e.stopPropagation();
    const pinned = conv.pinnedBy || [];
    const isPinned = pinned.includes(user.uid);
    try {
      await updateDoc(doc(db, 'conversations', conv.id), {
        pinnedBy: isPinned ? pinned.filter(id => id !== user.uid) : [...pinned, user.uid],
      });
      toast.success(isPinned ? 'আনপিন করা হয়েছে' : 'পিন করা হয়েছে');
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ মিউট টগল
  const toggleMute = async (e, conv) => {
    e.stopPropagation();
    const muted = conv.mutedBy || [];
    const isMuted = muted.includes(user.uid);
    try {
      await updateDoc(doc(db, 'conversations', conv.id), {
        mutedBy: isMuted ? muted.filter(id => id !== user.uid) : [...muted, user.uid],
      });
      toast.success(isMuted ? 'আনমিউট করা হয়েছে' : 'মিউট করা হয়েছে');
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ চ্যাট ডিলিট
  const deleteChat = async (e, conv) => {
    e.stopPropagation();
    if (!window.confirm('চ্যাটটি ডিলিট করতে চান?')) return;
    try {
      await updateDoc(doc(db, 'conversations', conv.id), {
        [`deletedFor.${user.uid}`]: true,
      });
      toast.success('চ্যাট ডিলিট হয়েছে');
    } catch (err) {
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ অন্য ইউজারের তথ্য বের করা
  const getOtherUser = (conv) => {
    if (conv.isGroup) {
      return {
        name: conv.groupName || 'Group Chat',
        avatar: conv.groupAvatar || '',
        username: '',
        id: conv.id,
      };
    }
    const otherId = conv.participants?.find(id => id !== user.uid);
    if (!otherId) return { name: 'Unknown', avatar: '', username: '' };
    const info = conv.participantInfo?.[otherId] || {};
    return {
      id: otherId,
      name: info.name || 'User',
      avatar: info.avatar || '',
      username: info.username || '',
    };
  };

  // ✅ টাইম ফরম্যাট
  const getTimeAgo = (timestamp) => {
    if (!timestamp?.toDate) return '';
    const now = new Date();
    const date = timestamp.toDate();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return date.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' });
  };

  // ✅ ফিল্টার ও সার্চ
  const filteredConversations = conversations
    .filter(conv => !conv.deletedFor?.[user.uid])
    .filter(conv => {
      if (activeTab === 'unread') {
        return (conv.unreadCount?.[user.uid] || 0) > 0;
      }
      if (activeTab === 'groups') {
        return conv.isGroup;
      }
      return true;
    })
    .filter(conv => {
      if (!search.trim()) return true;
      const other = getOtherUser(conv);
      return other.name.toLowerCase().includes(search.toLowerCase());
    })
    .sort((a, b) => {
      // পিন করা চ্যাট আগে
      const aPinned = a.pinnedBy?.includes(user.uid) ? 1 : 0;
      const bPinned = b.pinnedBy?.includes(user.uid) ? 1 : 0;
      if (aPinned !== bPinned) return bPinned - aPinned;
      // তারপর সর্বশেষ মেসেজ অনুযায়ী
      const aTime = a.lastMessageAt?.toMillis?.() || 0;
      const bTime = b.lastMessageAt?.toMillis?.() || 0;
      return bTime - aTime;
    });

  // ✅ সার্চ করা ইউজার
  const filteredUsers = allUsers.filter(u =>
    u.name?.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.username?.toLowerCase().includes(userSearch.toLowerCase())
  );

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
              <MessageCircle className="text-brand-green" /> Messages
            </h1>
            <p className="text-sm text-gray-500 mt-1">আপনার সব চ্যাট এক জায়গায়</p>
          </div>
          <button
            onClick={() => setShowNewChat(true)}
            className="bg-brand-green text-white p-3 rounded-full shadow-md hover:bg-green-700 transition"
            title="New Chat"
          >
            <Plus size={20} />
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="চ্যাট খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green/40 dark:text-white"
          />
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1 scrollbar-hide">
          {TABS.map(tab => (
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
            </button>
          ))}
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-2xl p-6 text-center mb-4">
            <AlertCircle size={32} className="text-red-500 mx-auto mb-2" />
            <p className="text-red-600 dark:text-red-400 text-sm mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-brand-green text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition flex items-center gap-2 mx-auto"
            >
              <RefreshCw size={16} /> আবার চেষ্টা করুন
            </button>
          </div>
        )}

        {/* Conversations List */}
        {!error && filteredConversations.length === 0 ? (
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-12 text-center border border-gray-100 dark:border-gray-800">
            <MessageCircle size={48} className="mx-auto text-gray-300 dark:text-gray-700 mb-4" />
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">
              কোনো চ্যাট নেই
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              {search ? 'এই নামে কোনো চ্যাট পাওয়া যায়নি' : 'নতুন চ্যাট শুরু করুন'}
            </p>
            <button
              onClick={() => setShowNewChat(true)}
              className="bg-brand-green text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-green-700 transition flex items-center gap-2 mx-auto"
            >
              <Plus size={16} /> নতুন চ্যাট
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden divide-y divide-gray-100 dark:divide-gray-800">
            {filteredConversations.map(conv => {
              const other = getOtherUser(conv);
              const unread = conv.unreadCount?.[user.uid] || 0;
              const isPinned = conv.pinnedBy?.includes(user.uid);
              const isMuted = conv.mutedBy?.includes(user.uid);
              const isTyping = conv.typing?.[other.id] || false;

              return (
                <div
                  key={conv.id}
                  onClick={() => navigate(`/messages/${conv.id}`)}
                  className={`flex items-center gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition cursor-pointer relative group ${
                    unread > 0 ? 'bg-green-50/50 dark:bg-green-900/10' : ''
                  }`}
                >
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    <img
                      src={other.avatar || `https://ui-avatars.com/api/?name=${other.name}&background=22c55e&color=fff`}
                      alt={other.name}
                      className="w-14 h-14 rounded-full object-cover"
                    />
                    {unread > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                        {unread > 9 ? '9+' : unread}
                      </span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`font-bold text-sm truncate ${unread > 0 ? 'text-gray-800 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                        {other.name}
                      </p>
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        {isPinned && <Pin size={10} className="text-brand-green" />}
                        {isMuted && <BellOff size={10} className="text-gray-400" />}
                        {getTimeAgo(conv.lastMessageAt)}
                      </span>
                    </div>
                    <p className={`text-xs truncate mt-0.5 ${unread > 0 ? 'text-gray-700 dark:text-gray-300 font-semibold' : 'text-gray-500'}`}>
                      {isTyping ? (
                        <span className="text-brand-green italic">typing...</span>
                      ) : (
                        conv.lastSenderId === user.uid ? 'আপনি: ' : ''
                      )}
                      {!isTyping && (conv.lastMessage || 'কোনো মেসেজ নেই')}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={(e) => togglePin(e, conv)}
                      className="p-1.5 text-gray-400 hover:text-brand-green rounded-lg"
                      title={isPinned ? 'Unpin' : 'Pin'}
                    >
                      {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
                    </button>
                    <button
                      onClick={(e) => toggleMute(e, conv)}
                      className="p-1.5 text-gray-400 hover:text-brand-green rounded-lg"
                      title={isMuted ? 'Unmute' : 'Mute'}
                    >
                      {isMuted ? <Bell size={14} /> : <BellOff size={14} />}
                    </button>
                    <button
                      onClick={(e) => deleteChat(e, conv)}
                      className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      {showNewChat && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setShowNewChat(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-md w-full max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            
            <div className="flex justify-between items-center p-4 border-b dark:border-gray-800">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">নতুন চ্যাট</h2>
              <button onClick={() => setShowNewChat(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="নাম বা ইউজারনেম খুঁজুন..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 pt-0 space-y-2">
              {filteredUsers.length === 0 ? (
                <p className="text-center text-gray-500 text-sm py-6">কোনো ইউজার পাওয়া যায়নি</p>
              ) : (
                filteredUsers.map(u => (
                  <button
                    key={u.id}
                    onClick={() => startChat(u)}
                    disabled={startingChat === u.id}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition text-left disabled:opacity-50"
                  >
                    <img
                      src={u.avatar || `https://ui-avatars.com/api/?name=${u.name}&background=22c55e&color=fff`}
                      alt={u.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-sm text-gray-800 dark:text-white">{u.name}</p>
                      <p className="text-xs text-gray-500">@{u.username || 'user'}</p>
                    </div>
                    {startingChat === u.id ? (
                      <Loader2 size={16} className="animate-spin text-brand-green" />
                    ) : (
                      <MessageCircle size={18} className="text-brand-green" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}