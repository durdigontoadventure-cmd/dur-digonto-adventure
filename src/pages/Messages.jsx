import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  collection,
  onSnapshot,
  doc,
  getDoc
} from 'firebase/firestore';

import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { timeAgo } from '../lib/dateUtils';

import {
  Search,
  Loader2,
  MessageCircle,
  Users,
  Headphones,
  Archive,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

export default function Messages() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    if (!user?.uid) {
      setChats([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    let cancelled = false;

    // ✅ Index Error Fix: where এবং orderBy বাদ দেওয়া হয়েছে
    const q = collection(db, 'conversations');

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        try {
          // ✅ ক্লায়েন্ট সাইডে ফিল্টার (শুধু এই ইউজারের চ্যাট)
          let conversationData = snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .filter(chat => chat.participants?.includes(user.uid));

          // ✅ ক্লায়েন্ট সাইডে সর্ট
          conversationData.sort((a, b) => (b.lastMessageAt?.toMillis?.() || 0) - (a.lastMessageAt?.toMillis?.() || 0));

          const result = await Promise.all(
            conversationData.map(async (chat) => {
              const participants = Array.isArray(chat.participants) ? chat.participants : [];
              const isGroup = chat.type === 'group' || participants.length > 2;
              const otherIds = participants.filter((id) => id !== user.uid);

              let otherUser = null;

              // Load the other user's profile for personal chats.
              if (!isGroup && otherIds[0]) {
                try {
                  const userSnap = await getDoc(doc(db, 'users', otherIds[0]));
                  if (userSnap.exists()) {
                    otherUser = { id: userSnap.id, ...userSnap.data() };
                  }
                } catch (profileError) {
                  console.error('Profile loading error:', profileError);
                }
              }

              return {
                ...chat,
                isGroup,
                otherId: otherIds[0] || null,
                otherUser,
                displayName: isGroup
                  ? chat.groupName || 'Group Trip'
                  : otherUser?.name || 'Unknown User',
                displayAvatar: isGroup
                  ? chat.groupAvatar || ''
                  : otherUser?.avatar || '',
                unread: Number(chat.unreadCount?.[user.uid] || 0)
              };
            })
          );

          if (cancelled) return;

          setChats(result);
          setLoading(false);
          setError('');
        } catch (err) {
          console.error('Conversation processing error:', err);
          if (!cancelled) {
            setError('চ্যাট লোড করা যাচ্ছে না। আবার চেষ্টা করুন।');
            setLoading(false);
          }
        }
      },
      (err) => {
        console.error('Firestore conversation error:', err);
        if (!cancelled) {
          setError('Messages লোড করতে সমস্যা হয়েছে। Internet ও Permission পরীক্ষা করুন।');
          setLoading(false);
        }
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [user?.uid]);

  const filteredChats = useMemo(() => {
    const term = search.trim().toLowerCase();

    return chats.filter((chat) => {
      const matchesSearch =
        !term ||
        chat.displayName?.toLowerCase().includes(term) ||
        chat.lastMessage?.toLowerCase().includes(term) ||
        chat.groupName?.toLowerCase().includes(term);

      const matchesTab =
        activeTab === 'all' ||
        (activeTab === 'unread' && chat.unread > 0) ||
        (activeTab === 'groups' && chat.isGroup) ||
        (activeTab === 'personal' && !chat.isGroup) ||
        (activeTab === 'archived' && chat.archivedBy?.includes(user?.uid));

      return matchesSearch && matchesTab;
    });
  }, [chats, search, activeTab, user?.uid]);

  const openChat = (chat) => {
    navigate(`/messages/${chat.id}`); // ✅ conversationId ব্যবহার করা হয়েছে
  };

  const getAvatar = (chat) => {
    if (chat.displayAvatar) return chat.displayAvatar;

    const name = encodeURIComponent(chat.displayName || 'Traveler');
    return `https://ui-avatars.com/api/?name=${name}&background=16a34a&color=fff`;
  };

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto p-6 pt-24 text-center">
        <MessageCircle className="mx-auto mb-3 text-gray-400" size={40} />
        <h2 className="font-semibold text-lg">Login Required</h2>
        <p className="text-sm text-gray-500 mt-1">Messages দেখতে Login করুন।</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="animate-spin text-brand-green" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4 pt-20 pb-24 min-h-screen">

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <MessageCircle className="text-brand-green" size={25} />
          <div>
            <h1 className="text-xl font-bold text-brand-charcoal dark:text-white">Messages</h1>
            <p className="text-xs text-gray-500">Your travel conversations</p>
          </div>
        </div>

        <span className="text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 px-3 py-1 rounded-full">
          {chats.reduce((total, chat) => total + chat.unread, 0)} Unread
        </span>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
        <input
          type="search"
          placeholder="Search people, groups or messages..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green/40 dark:text-white"
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-3 hide-scrollbar">
        {[
          { id: 'all', label: 'All', icon: MessageCircle },
          { id: 'unread', label: 'Unread', icon: AlertCircle },
          { id: 'personal', label: 'Personal', icon: MessageCircle },
          { id: 'groups', label: 'Groups', icon: Users },
          { id: 'archived', label: 'Archived', icon: Archive }
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition ${
              activeTab === id
                ? 'bg-brand-green text-white'
                : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800'
            }`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 mb-4">
          <p className="text-sm">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-2 mt-2 text-xs font-semibold"
          >
            <RefreshCw size={14} />
            Try Again
          </button>
        </div>
      )}

      {/* Chat List */}
      {filteredChats.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          <MessageCircle size={42} className="mx-auto mb-3 text-gray-300 dark:text-gray-700" />
          <p className="font-semibold">
            {search
              ? 'কোনো matching conversation পাওয়া যায়নি'
              : activeTab === 'unread'
                ? 'কোনো unread message নেই'
                : 'কোনো চ্যাট নেই'}
          </p>
          <p className="text-xs mt-2">কোনো Traveler বা Guide-এর Profile থেকে Chat শুরু করুন।</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredChats.map((chat) => (
            <button
              key={chat.id}
              onClick={() => openChat(chat)}
              className="w-full flex items-center gap-3 p-3 text-left bg-white dark:bg-gray-900 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition border border-gray-100 dark:border-gray-800"
            >
              {/* Avatar */}
              <div className="relative shrink-0">
                <img
                  src={getAvatar(chat)}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://ui-avatars.com/api/?name=Traveler';
                  }}
                  className="w-12 h-12 rounded-full object-cover"
                  alt={chat.displayName}
                />
                {!chat.isGroup && chat.otherUser?.online && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900" />
                )}
              </div>

              {/* Conversation Details */}
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center gap-2">
                  <h3 className="font-semibold text-sm text-brand-charcoal dark:text-white truncate">
                    {chat.displayName}
                  </h3>
                  <span className="text-[10px] text-gray-500 shrink-0">
                    {chat.lastMessageAt ? timeAgo(chat.lastMessageAt) : ''}
                  </span>
                </div>

                <div className="flex justify-between items-center mt-1 gap-2">
                  <p className={`text-xs truncate ${chat.unread > 0 ? 'text-brand-charcoal dark:text-white font-semibold' : 'text-gray-500'}`}>
                    {chat.lastMessage || 'Start a conversation'}
                  </p>
                  {chat.unread > 0 && (
                    <span className="bg-brand-green text-white text-[10px] font-bold min-w-5 h-5 px-1.5 flex items-center justify-center rounded-full shrink-0">
                      {chat.unread > 99 ? '99+' : chat.unread}
                    </span>
                  )}
                </div>

                {chat.tripTitle && (
                  <p className="text-[10px] text-brand-green mt-1 truncate">
                    Trip: {chat.tripTitle}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Support Shortcut */}
      <button
        onClick={() => navigate('/support')}
        className="w-full mt-6 flex items-center gap-3 p-4 rounded-xl border border-dashed border-brand-green/50 text-left hover:bg-green-50 dark:hover:bg-green-950/20"
      >
        <Headphones className="text-brand-green" size={22} />
        <div>
          <p className="font-semibold text-sm text-brand-charcoal dark:text-white">Need Travel Support?</p>
          <p className="text-xs text-gray-500">Contact our support team</p>
        </div>
      </button>
    </div>
  );
}