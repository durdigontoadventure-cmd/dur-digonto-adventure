import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  collection, query, where, orderBy, onSnapshot, doc, getDoc 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { Search, Loader2, MessageCircle, CheckCheck } from 'lucide-react';
import { timeAgo } from '../lib/dateUtils';

export default function Messages() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid),
      orderBy('lastMessageAt', 'desc')
    );

    const unsub = onSnapshot(q, async (snap) => {
      const chatData = await Promise.all(snap.docs.map(async (d) => {
        const data = d.data();
        const otherId = data.participants.find(id => id !== user.uid);
        let otherUser = { name: 'Unknown', avatar: '' };
        
        if (otherId) {
          const userSnap = await getDoc(doc(db, 'users', otherId));
          if (userSnap.exists()) {
            otherUser = userSnap.data();
          }
        }
        return { id: d.id, ...data, otherUser, otherId };
      }));
      setChats(chatData);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return unsub;
  }, [user]);

  const filteredChats = chats.filter(chat => 
    chat.otherUser?.name?.toLowerCase().includes(search.toLowerCase()) ||
    chat.lastMessage?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={32} /></div>;
  }

  return (
    <div className="max-w-2xl mx-auto p-4 pt-20 pb-24">
      {/* Search Bar */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
        <input 
          type="text" 
          placeholder="Search messages..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green/40"
        />
      </div>

      {filteredChats.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          <MessageCircle size={40} className="mx-auto mb-3 text-gray-300" />
          <p>কোনো চ্যাট নেই</p>
        </div>
      ) : (
        <div className="space-y-1">
          {filteredChats.map((chat) => (
            <button 
              key={chat.id} 
              onClick={() => navigate(`/messages/${chat.otherId}`)}
              className="w-full flex items-center gap-3 p-3 bg-white dark:bg-gray-900 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition"
            >
              <div className="relative">
                <img 
                  src={chat.otherUser?.avatar || `https://ui-avatars.com/api/?name=${chat.otherUser?.name}`} 
                  className="w-12 h-12 rounded-full object-cover" 
                  alt="" 
                />
                {/* ✅ অনলাইন স্ট্যাটাস */}
                {chat.otherUser?.online && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900"></span>
                )}
              </div>
              <div className="flex-1 text-left min-w-0">
                <div className="flex justify-between items-baseline">
                  <h3 className="font-semibold text-sm text-brand-charcoal dark:text-white truncate">{chat.otherUser?.name}</h3>
                  <span className="text-xs text-gray-500">{chat.lastMessageAt ? timeAgo(chat.lastMessageAt) : ''}</span>
                </div>
                <div className="flex justify-between items-center mt-0.5">
                  <p className={`text-xs truncate ${chat.unreadCount?.[user.uid] > 0 ? 'text-brand-charcoal dark:text-white font-semibold' : 'text-gray-500'}`}>
                    {chat.lastMessage || 'No messages yet'}
                  </p>
                  {chat.unreadCount?.[user.uid] > 0 && (
                    <span className="bg-brand-green text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-2 shrink-0">
                      {chat.unreadCount[user.uid]}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}