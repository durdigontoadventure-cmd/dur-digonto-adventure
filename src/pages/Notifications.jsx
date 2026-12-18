import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  collection, query, where, onSnapshot, doc, updateDoc, deleteDoc,
  orderBy, limit, writeBatch, getDoc, setDoc, serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import {
  Bell, BellOff, Check, CheckCheck, X, Trash2, UserPlus, UserCheck,
  Heart, MessageCircle, MessageSquare, Share2, AtSign, Award,
  Trophy, Flame, Calendar, MapPin, Star, Gift, ShieldCheck,
  AlertTriangle, Megaphone, Clock, Loader2, RefreshCw, Filter,
  ChevronRight, Eye, Users, Target, Zap, Sparkles
} from 'lucide-react';
import toast from 'react-hot-toast';

// ✅ নোটিফিকেশনের ধরন অনুযায়ী আইকন ও কালার
const NOTIFICATION_TYPES = {
  friend_request: { icon: UserPlus, color: 'text-blue-500', bg: 'bg-blue-100 dark:bg-blue-900/30' },
  friend_accepted: { icon: UserCheck, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30' },
  post_like: { icon: Heart, color: 'text-red-500', bg: 'bg-red-100 dark:bg-red-900/30' },
  post_comment: { icon: MessageCircle, color: 'text-purple-500', bg: 'bg-purple-100 dark:bg-purple-900/30' },
  comment_reply: { icon: MessageSquare, color: 'text-indigo-500', bg: 'bg-indigo-100 dark:bg-indigo-900/30' },
  comment_like: { icon: Heart, color: 'text-pink-500', bg: 'bg-pink-100 dark:bg-pink-900/30' },
  new_follower: { icon: Users, color: 'text-cyan-500', bg: 'bg-cyan-100 dark:bg-cyan-900/30' },
  mention: { icon: AtSign, color: 'text-orange-500', bg: 'bg-orange-100 dark:bg-orange-900/30' },
  new_message: { icon: MessageCircle, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30' },
  badge_unlocked: { icon: Award, color: 'text-yellow-500', bg: 'bg-yellow-100 dark:bg-yellow-900/30' },
  rank_achieved: { icon: Trophy, color: 'text-yellow-600', bg: 'bg-yellow-100 dark:bg-yellow-900/30' },
  check_in_streak: { icon: Flame, color: 'text-orange-500', bg: 'bg-orange-100 dark:bg-orange-900/30' },
  event_reminder: { icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-100 dark:bg-blue-900/30' },
  booking_confirmed: { icon: CheckCheck, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30' },
  verification_approved: { icon: ShieldCheck, color: 'text-blue-500', bg: 'bg-blue-100 dark:bg-blue-900/30' },
  verification_rejected: { icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-100 dark:bg-red-900/30' },
  announcement: { icon: Megaphone, color: 'text-purple-500', bg: 'bg-purple-100 dark:bg-purple-900/30' },
  special_offer: { icon: Gift, color: 'text-pink-500', bg: 'bg-pink-100 dark:bg-pink-900/30' },
  default: { icon: Bell, color: 'text-gray-500', bg: 'bg-gray-100 dark:bg-gray-800' },
};

const TABS = [
  { id: 'all', label: 'All', icon: Bell },
  { id: 'unread', label: 'Unread', icon: BellOff },
  { id: 'requests', label: 'Requests', icon: UserPlus },
  { id: 'social', label: 'Social', icon: Heart },
  { id: 'messages', label: 'Messages', icon: MessageCircle },
  { id: 'system', label: 'System', icon: Megaphone },
];

export default function Notifications() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [unreadCount, setUnreadCount] = useState(0);
  const [processing, setProcessing] = useState(false);

  // ✅ নোটিফিকেশন লোড (রিয়েল-টাইম)
  useEffect(() => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const q = query(
        collection(db, 'notifications'),
        where('receiverId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(100)
      );

      const unsub = onSnapshot(q, (snap) => {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setNotifications(data);
        setUnreadCount(data.filter(n => !n.read).length);
        setLoading(false);
      }, (err) => {
        console.error("Error loading notifications:", err);
        setError("নোটিফিকেশন লোড করতে সমস্যা হয়েছে।");
        setLoading(false);
      });

      return () => unsub();
    } catch (err) {
      console.error(err);
      setLoading(false);
      setError("নোটিফিকেশন লোড করতে সমস্যা হয়েছে।");
    }
  }, [user]);

  // ✅ ট্যাব অনুযায়ী ফিল্টার
  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'all') return true;
    if (activeTab === 'unread') return !n.read;
    if (activeTab === 'requests') return ['friend_request', 'friend_accepted'].includes(n.type);
    if (activeTab === 'social') return ['post_like', 'post_comment', 'comment_reply', 'new_follower', 'mention', 'comment_like', 'story_reaction'].includes(n.type);
    if (activeTab === 'messages') return n.type === 'new_message';
    if (activeTab === 'system') return ['announcement', 'verification_approved', 'verification_rejected', 'event_reminder', 'booking_confirmed', 'special_offer', 'badge_unlocked', 'rank_achieved', 'check_in_streak'].includes(n.type);
    return true;
  });

  // ✅ একটি নোটিফিকেশন পড়া হিসেবে মার্ক
  const markAsRead = async (notifId) => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ সব নোটিফিকেশন পড়া হিসেবে মার্ক
  const markAllAsRead = async () => {
    if (unreadCount === 0) return;
    setProcessing(true);
    try {
      const batch = writeBatch(db);
      notifications.forEach(n => {
        if (!n.read) {
          batch.update(doc(db, 'notifications', n.id), { read: true });
        }
      });
      await batch.commit();
      toast.success('সব নোটিফিকেশন পড়া হিসেবে মার্ক করা হয়েছে');
    } catch (err) {
      console.error(err);
      toast.error('সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ একটি নোটিফিকেশন ডিলিট
  const deleteNotification = async (e, notifId) => {
    e.stopPropagation();
    try {
      await deleteDoc(doc(db, 'notifications', notifId));
      toast.success('নোটিফিকেশন ডিলিট হয়েছে');
    } catch (err) {
      console.error(err);
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ সব ডিলিট
  const clearAll = async () => {
    if (!window.confirm('সব নোটিফিকেশন ডিলিট করতে চান?')) return;
    setProcessing(true);
    try {
      const batch = writeBatch(db);
      notifications.forEach(n => {
        batch.delete(doc(db, 'notifications', n.id));
      });
      await batch.commit();
      toast.success('সব নোটিফিকেশন ডিলিট হয়েছে');
    } catch (err) {
      console.error(err);
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ ফ্রেন্ড রিকোয়েস্ট গ্রহণ
  const acceptFriendRequest = async (e, notif) => {
    e.stopPropagation();
    if (!notif.requestSenderId) return;
    setProcessing(true);
    try {
      const requestId = [user.uid, notif.requestSenderId].sort().join('_');
      await updateDoc(doc(db, 'friendRequests', requestId), { status: 'accepted' });
      await updateDoc(doc(db, 'users', user.uid), {
        friends: (profile?.friends || []).includes(notif.requestSenderId)
          ? profile.friends
          : [...(profile?.friends || []), notif.requestSenderId],
      });
      await updateDoc(doc(db, 'users', notif.requestSenderId), {
        friends: [...((await getDoc(doc(db, 'users', notif.requestSenderId))).data()?.friends || []), user.uid],
      });
      await updateDoc(doc(db, 'notifications', notif.id), { read: true, actionTaken: 'accepted' });
      toast.success('ফ্রেন্ড রিকোয়েস্ট গ্রহণ করা হয়েছে');
    } catch (err) {
      console.error(err);
      toast.error('সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ ফ্রেন্ড রিকোয়েস্ট বাতিল
  const declineFriendRequest = async (e, notif) => {
    e.stopPropagation();
    if (!notif.requestSenderId) return;
    try {
      const requestId = [user.uid, notif.requestSenderId].sort().join('_');
      await updateDoc(doc(db, 'friendRequests', requestId), { status: 'declined' });
      await updateDoc(doc(db, 'notifications', notif.id), { read: true, actionTaken: 'declined' });
      toast.success('রিকোয়েস্ট বাতিল করা হয়েছে');
    } catch (err) {
      console.error(err);
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ নোটিফিকেশনে ক্লিক করলে সংশ্লিষ্ট পেজে যাওয়া
  const handleNotificationClick = async (notif) => {
    if (!notif.read) {
      markAsRead(notif.id);
    }
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
    } else if (notif.postId) {
      navigate(`/explore?post=${notif.postId}`);
    } else if (notif.chatId) {
      navigate(`/messages/${notif.chatId}`);
    } else if (notif.eventId) {
      navigate(`/events/${notif.eventId}`);
    } else if (notif.destinationId) {
      navigate(`/places/${notif.destinationId}`);
    } else if (notif.senderId && notif.type !== 'announcement') {
      navigate(`/profile/${notif.senderId}`);
    }
  };

  // ✅ টাইম ফরম্যাট
  const getTimeAgo = (timestamp) => {
    if (!timestamp?.toDate) return 'Just now';
    const now = new Date();
    const date = timestamp.toDate();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' });
  };

  // ✅ নোটিফিকেশনের ধরন অনুযায়ী আইকন
  const getNotificationStyle = (type) => {
    return NOTIFICATION_TYPES[type] || NOTIFICATION_TYPES.default;
  };

  // ✅ নোটিফিকেশন গ্রুপিং (আজ, গতকাল, আগে)
  const groupedNotifications = filteredNotifications.reduce((groups, notif) => {
    const date = notif.createdAt?.toDate?.() || new Date();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let groupKey;
    if (date >= today) groupKey = 'আজ';
    else if (date >= yesterday) groupKey = 'গতকাল';
    else groupKey = 'আগে';

    if (!groups[groupKey]) groups[groupKey] = [];
    groups[groupKey].push(notif);
    return groups;
  }, {});

  const groupOrder = ['আজ', 'গতকাল', 'আগে'];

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
              <Bell className="text-brand-green" /> Notifications
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {unreadCount > 0 ? `${unreadCount}টি অপঠিত নোটিফিকেশন` : 'সব নোটিফিকেশন পড়া হয়েছে'}
            </p>
          </div>
          <div className="flex gap-2">
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                disabled={processing}
                className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-green-200 transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <CheckCheck size={14} /> Mark All Read
              </button>
            )}
            {notifications.length > 0 && (
              <button
                onClick={clearAll}
                disabled={processing}
                className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-red-200 transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 size={14} /> Clear All
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-hide">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'bg-brand-green text-white shadow-md'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-brand-green'
              }`}
            >
              <tab.icon size={14} /> {tab.label}
              {tab.id === 'unread' && unreadCount > 0 && (
                <span className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full ${activeTab === 'unread' ? 'bg-white/20' : 'bg-red-500 text-white'}`}>
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-2xl p-6 text-center">
            <AlertTriangle size={32} className="text-red-500 mx-auto mb-2" />
            <p className="text-red-600 dark:text-red-400 text-sm mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-brand-green text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition flex items-center gap-2 mx-auto"
            >
              <RefreshCw size={16} /> আবার চেষ্টা করুন
            </button>
          </div>
        )}

        {/* Notifications List */}
        {!error && filteredNotifications.length === 0 ? (
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-12 text-center border border-gray-100 dark:border-gray-800">
            <Bell size={48} className="mx-auto text-gray-300 dark:text-gray-700 mb-4" />
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">
              কোনো নোটিফিকেশন নেই
            </h3>
            <p className="text-sm text-gray-500">
              {activeTab === 'unread' ? 'সব নোটিফিকেশন পড়া হয়েছে!' : 'নতুন নোটিফিকেশন এলে এখানে দেখাবে'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupOrder.map(groupKey => {
              const groupNotifications = groupedNotifications[groupKey];
              if (!groupNotifications || groupNotifications.length === 0) return null;

              return (
                <div key={groupKey}>
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 px-2">
                    {groupKey}
                  </h3>
                  <div className="space-y-2">
                    {groupNotifications.map(notif => {
                      const style = getNotificationStyle(notif.type);
                      const Icon = style.icon;

                      return (
                        <div
                          key={notif.id}
                          onClick={() => handleNotificationClick(notif)}
                          className={`relative p-4 rounded-2xl border transition cursor-pointer group ${
                            notif.read
                              ? 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 hover:border-gray-300'
                              : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900/30'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {/* Avatar / Icon */}
                            <div className="relative flex-shrink-0">
                              {notif.senderAvatar ? (
                                <img
                                  src={notif.senderAvatar}
                                  alt={notif.senderName}
                                  className="w-12 h-12 rounded-full object-cover"
                                />
                              ) : (
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${style.bg}`}>
                                  <Icon size={22} className={style.color} />
                                </div>
                              )}
                              {notif.senderAvatar && (
                                <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center ${style.bg} border-2 border-white dark:border-gray-900`}>
                                  <Icon size={12} className={style.color} />
                                </div>
                              )}
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm ${notif.read ? 'text-gray-700 dark:text-gray-300' : 'text-gray-900 dark:text-white font-semibold'}`}>
                                {notif.senderName && <span className="font-bold">{notif.senderName} </span>}
                                {notif.text}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs text-gray-500 flex items-center gap-1">
                                  <Clock size={10} /> {getTimeAgo(notif.createdAt)}
                                </span>
                                {!notif.read && (
                                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                )}
                              </div>

                              {/* Action Buttons (Friend Request) */}
                              {notif.type === 'friend_request' && !notif.actionTaken && (
                                <div className="flex gap-2 mt-3">
                                  <button
                                    onClick={(e) => acceptFriendRequest(e, notif)}
                                    disabled={processing}
                                    className="bg-brand-green text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-green-700 transition flex items-center gap-1 disabled:opacity-50"
                                  >
                                    <Check size={12} /> Accept
                                  </button>
                                  <button
                                    onClick={(e) => declineFriendRequest(e, notif)}
                                    disabled={processing}
                                    className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-gray-200 transition flex items-center gap-1 disabled:opacity-50"
                                  >
                                    <X size={12} /> Decline
                                  </button>
                                </div>
                              )}

                              {notif.actionTaken && (
                                <span className={`inline-block mt-2 text-xs px-2 py-1 rounded-lg font-semibold ${
                                  notif.actionTaken === 'accepted'
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-gray-100 text-gray-600'
                                }`}>
                                  {notif.actionTaken === 'accepted' ? '✓ Accepted' : '✗ Declined'}
                                </span>
                              )}
                            </div>

                            {/* Delete Button */}
                            <button
                              onClick={(e) => deleteNotification(e, notif.id)}
                              className="opacity-0 group-hover:opacity-100 transition p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}