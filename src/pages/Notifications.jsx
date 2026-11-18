import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  collection, query, where, orderBy, onSnapshot, doc, 
  writeBatch, updateDoc, deleteDoc, arrayUnion 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { 
  Heart, MessageCircle, UserPlus, Bell, Loader2, Check, X, 
  Trash2, MailOpen, ExternalLink 
} from 'lucide-react';
import { timeAgo } from '../lib/dateUtils';
import toast from 'react-hot-toast';

export default function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'unread', 'friend_requests'

  // ✅ ফায়ারবেস থেকে নোটিফিকেশন লোড
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'notifications'),
      where('receiverId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(q, (snap) => {
      setNotifications(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
      toast.error('নোটিফিকেশন লোড করতে সমস্যা হয়েছে');
    });

    return unsub;
  }, [user]);

  // ✅ সব নোটিফিকেশন Read করা (ফ্রেন্ড রিকোয়েস্ট বাদে)
  const markAllAsRead = async () => {
    const unread = notifications.filter((n) => !n.read && n.type !== 'friend_request');
    if (!unread.length) return toast('সব নোটিফিকেশন আগেই পড়া হয়েছে');

    try {
      const batch = writeBatch(db);
      unread.forEach((n) => {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      });
      await batch.commit();
      toast.success('সব নোটিফিকেশন Read করা হয়েছে');
    } catch (error) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ নির্দিষ্ট নোটিফিকেশন ডিলিট করা
  const deleteNotification = async (id) => {
    try {
      await deleteDoc(doc(db, 'notifications', id));
      toast.success('নোটিফিকেশন মুছে ফেলা হয়েছে');
    } catch (error) {
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ ফ্রেন্ড রিকোয়েস্ট Accept
  const acceptFriendRequest = async (notif) => {
    try {
      const batch = writeBatch(db);
      
      batch.update(doc(db, 'users', user.uid), { friends: arrayUnion(notif.senderId) });
      batch.update(doc(db, 'users', notif.senderId), { friends: arrayUnion(user.uid) });
      batch.delete(doc(db, 'notifications', notif.id));

      await batch.commit();
      toast.success('ফ্রেন্ড রিকোয়েস্ট Accept করা হয়েছে! 🎉');
    } catch (error) {
      toast.error('সমস্যা হয়েছে, আবার চেষ্টা করুন');
    }
  };

  // ✅ ফ্রেন্ড রিকোয়েস্ট Decline
  const declineFriendRequest = async (notif) => {
    try {
      await updateDoc(doc(db, 'notifications', notif.id), {
        read: true,
        text: 'আপনি ফ্রেন্ড রিকোয়েস্ট Decline করেছেন',
        type: 'friend_request_declined'
      });
      toast.success('রিকোয়েস্ট Decline করা হয়েছে');
    } catch (error) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ Follow Back ফাংশন
  const handleFollowBack = async (senderId) => {
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        following: arrayUnion(senderId)
      });
      toast.success('আপনি তাকে ফলো করছেন!');
    } catch (error) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'like': return <Heart size={20} className="text-red-500 fill-red-500" />;
      case 'comment': return <MessageCircle size={20} className="text-blue-500 fill-blue-500" />;
      case 'follow': return <UserPlus size={20} className="text-brand-green" />;
      case 'friend_request': return <UserPlus size={20} className="text-brand-orange" />;
      default: return <Bell size={20} className="text-gray-500" />;
    }
  };

  const getMessage = (n) => {
    switch (n.type) {
      case 'like': return 'আপনার পোস্টে লাইক দিয়েছেন';
      case 'comment': return 'আপনার পোস্টে কমেন্ট করেছেন';
      case 'follow': return 'আপনাকে ফলো শুরু করেছেন';
      case 'friend_request': return 'আপনাকে ফ্রেন্ড রিকোয়েস্ট পাঠিয়েছেন';
      case 'friend_request_declined': return 'ফ্রেন্ড রিকোয়েস্ট Decline করা হয়েছে';
      default: return 'নতুন নোটিফিকেশন';
    }
  };

  // ✅ ট্যাব অনুযায়ী ফিল্টার
  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'unread') return !n.read;
    if (activeTab === 'friend_requests') return n.type === 'friend_request';
    return true; // all
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={32} /></div>;
  }

  return (
    <div className="max-w-2xl mx-auto p-4 pt-20 pb-24 space-y-4">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">Notifications</h1>
          <p className="text-sm text-brand-stone mt-1">{unreadCount}টি আনরিড নোটিফিকেশন</p>
        </div>
        <button 
          onClick={markAllAsRead}
          className="flex items-center gap-1.5 text-sm font-semibold text-brand-green bg-brand-green/10 px-3 py-2 rounded-xl hover:bg-brand-green/20 transition"
        >
          <MailOpen size={16} /> Mark All Read
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-800 overflow-x-auto hide-scrollbar">
        {[
          { id: 'all', label: 'All' },
          { id: 'unread', label: 'Unread' },
          { id: 'friend_requests', label: 'Requests' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-3 text-sm font-bold whitespace-nowrap transition border-b-2 ${
              activeTab === tab.id ? 'text-brand-green border-brand-green' : 'text-gray-500 border-transparent hover:text-brand-charcoal'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      {filteredNotifications.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-10 text-center text-gray-500 border border-gray-100 dark:border-gray-800">
          <Bell size={40} className="mx-auto mb-3 text-gray-300" />
          <p>কোনো নোটিফিকেশন নেই</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredNotifications.map((n) => (
            <div 
              key={n.id} 
              className={`bg-white dark:bg-gray-900 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 border transition ${
                !n.read ? 'border-l-4 border-l-brand-green bg-green-50/20 dark:bg-green-900/10 shadow-sm border-gray-100 dark:border-gray-800' : 'border-gray-100 dark:border-gray-800'
              }`}
            >
              
              <div className="flex items-center gap-3 w-full">
                <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
                  {getIcon(n.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Link to={`/profile/${n.senderId}`}>
                      <img src={n.senderAvatar || `https://ui-avatars.com/api/?name=${n.senderName}`} className="w-6 h-6 rounded-full object-cover" alt="" />
                    </Link>
                    <p className="text-sm text-brand-charcoal dark:text-gray-300">
                      <Link to={`/profile/${n.senderId}`} className="font-semibold hover:underline">{n.senderName}</Link>{' '}
                      {getMessage(n)}
                    </p>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{timeAgo(n.createdAt)}</p>
                </div>

                {/* Delete Button */}
                <button 
                  onClick={() => deleteNotification(n.id)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition flex-shrink-0"
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Action Buttons for specific types */}
              {n.type === 'friend_request' && !n.read && (
                <div className="flex gap-2 w-full sm:w-auto mt-2 sm:mt-0">
                  <button 
                    onClick={() => acceptFriendRequest(n)} 
                    className="flex-1 sm:flex-none bg-brand-green text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1 hover:bg-green-800 transition"
                  >
                    <Check size={16} /> Accept
                  </button>
                  <button 
                    onClick={() => declineFriendRequest(n)} 
                    className="flex-1 sm:flex-none bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1 hover:bg-gray-300 dark:hover:bg-gray-600 transition"
                  >
                    <X size={16} /> Decline
                  </button>
                </div>
              )}

              {n.type === 'follow' && (
                <button 
                  onClick={() => handleFollowBack(n.senderId)} 
                  className="w-full sm:w-auto mt-2 sm:mt-0 bg-brand-green/10 text-brand-green px-4 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1 hover:bg-brand-green/20 transition"
                >
                  <UserPlus size={16} /> Follow Back
                </button>
              )}

              {n.postId && (
                <Link 
                  to={`/explore?post=${n.postId}`} 
                  className="w-full sm:w-auto mt-2 sm:mt-0 flex items-center justify-center gap-1 text-xs bg-gray-100 dark:bg-gray-800 text-brand-charcoal dark:text-white px-3 py-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition"
                >
                  <ExternalLink size={14} /> দেখুন
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}