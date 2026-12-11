import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  collection, query, orderBy, onSnapshot, doc, getDoc, addDoc, 
  serverTimestamp, updateDoc, increment, setDoc 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Send, Image as ImageIcon, Smile, Mic, CheckCheck, X, Phone, Video } from 'lucide-react';
import { uploadToCloudinary } from '../lib/cloudinary';
import toast from 'react-hot-toast';

const EMOJIS = ['😀', '😂', '❤️', '👍', '🔥', '😍', '😢', '🙏', '🎉', '😎'];

export default function ChatRoom() {
  const { id: conversationId } = useParams(); // ✅ Messages থেকে আসা conversationId
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  
  const [messages, setMessages] = useState([]);
  const [otherUser, setOtherUser] = useState(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  
  // ফিচার স্টেটস
  const [showEmoji, setShowEmoji] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  
  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const typingTimeoutRef = useRef(null);

  // ✅ ১. conversationId থেকে otherUser বের করা এবং চ্যাট ডাটা লোড
  useEffect(() => {
    if (!conversationId || !user) return;

    const loadConversation = async () => {
      try {
        const chatSnap = await getDoc(doc(db, 'conversations', conversationId));
        if (chatSnap.exists()) {
          const chatData = chatSnap.data();
          const otherId = chatData.participants.find(id => id !== user.uid);
          
          if (otherId) {
            const userSnap = await getDoc(doc(db, 'users', otherId));
            if (userSnap.exists()) {
              setOtherUser(userSnap.data());
            }
          }
        }
      } catch (error) {
        console.error("Error loading conversation:", error);
        toast.error('চ্যাট লোড করতে সমস্যা হয়েছে');
      }
    };
    loadConversation();
  }, [conversationId, user]);

  // ✅ ২. মেসেজ লোড এবং রিড রিসিপ্ট আপডেট
  useEffect(() => {
    if (!conversationId) return;

    const q = query(
      collection(db, 'conversations', conversationId, 'messages'), 
      orderBy('createdAt', 'asc')
    );

    const unsub = onSnapshot(q, (snap) => {
      const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setMessages(msgs);
      setLoading(false);
      
      // ✅ রিড রিসিপ্ট আপডেট
      snap.docs.forEach(async (d) => {
        const msg = d.data();
        if (msg.senderId !== user.uid && !msg.seen) {
          await updateDoc(doc(db, 'conversations', conversationId, 'messages', d.id), { seen: true });
        }
      });
    });

    // ✅ টাইপিং ইন্ডিকেটর শোনা
    const unsubTyping = onSnapshot(doc(db, 'conversations', conversationId), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const otherId = data.participants?.find(id => id !== user.uid);
        setOtherUserTyping(data.typing?.[otherId] || false);
      }
    });

    return () => { unsub(); unsubTyping(); };
  }, [conversationId, user.uid]);

  // স্ক্রল নিচে রাখা
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ✅ টাইপিং ইন্ডিকেটর আপডেট
  const handleTyping = (e) => {
    setText(e.target.value);
    if (!conversationId) return;
    
    if (!isTyping) {
      setIsTyping(true);
      setDoc(doc(db, 'conversations', conversationId), { typing: { [user.uid]: true } }, { merge: true });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      setDoc(doc(db, 'conversations', conversationId), { typing: { [user.uid]: false } }, { merge: true });
    }, 2000);
  };

  // ✅ মেসেজ পাঠানো
  const sendMessage = async (type = 'text', content = null) => {
    const msgContent = content || text.trim();
    if (!msgContent || sending) return;
    
    setSending(true);
    try {
      if (type === 'text') setText('');
      
      // চ্যাট ডকুমেন্ট আপডেট
      await updateDoc(doc(db, 'conversations', conversationId), {
        lastMessage: type === 'text' ? msgContent : `📎 ${type}`,
        lastMessageAt: serverTimestamp(),
        typing: { [user.uid]: false },
      });

      // মেসেজ অ্যাড
      await addDoc(collection(db, 'conversations', conversationId, 'messages'), {
        senderId: user.uid,
        text: type === 'text' ? msgContent : '',
        type: type,
        mediaUrl: type !== 'text' ? msgContent : '',
        seen: false,
        createdAt: serverTimestamp(),
      });
      
      // আনরিড কাউন্ট বাড়ানো (অন্য ইউজারের জন্য)
      const chatSnap = await getDoc(doc(db, 'conversations', conversationId));
      if (chatSnap.exists()) {
        const otherId = chatSnap.data().participants.find(id => id !== user.uid);
        if (otherId) {
          await updateDoc(doc(db, 'conversations', conversationId), {
            [`unreadCount.${otherId}`]: increment(1)
          });
        }
      }
      
    } catch (error) {
      console.error(error);
      toast.error('মেসেজ পাঠাতে সমস্যা হয়েছে');
    } finally {
      setSending(false);
    }
  };

  // ✅ ইমেজ আপলোড
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return toast.error('ছবি ১০ MB এর কম হতে হবে');
    
    const toastId = toast.loading('ছবি আপলোড হচ্ছে...');
    try {
      const res = await uploadToCloudinary(file);
      await sendMessage('image', res.url);
      toast.success('ছবি পাঠানো হয়েছে', { id: toastId });
    } catch (error) {
      toast.error('ছবি পাঠাতে সমস্যা হয়েছে', { id: toastId });
    }
  };

  // ✅ ভয়েস রেকর্ডিং
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setRecording(true);
    } catch (error) {
      toast.error('মাইক্রোফোনে অ্যাক্সেস পাওয়া যায়নি');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const sendVoiceMessage = async () => {
    if (!audioBlob) return;
    const toastId = toast.loading('ভয়েস মেসেজ পাঠানো হচ্ছে...');
    try {
      const file = new File([audioBlob], 'voice-message.webm', { type: 'audio/webm' });
      const res = await uploadToCloudinary(file);
      await sendMessage('audio', res.url);
      setAudioBlob(null);
      toast.success('ভয়েস মেসেজ পাঠানো হয়েছে', { id: toastId });
    } catch (error) {
      toast.error('ভয়েস মেসেজ পাঠাতে সমস্যা হয়েছে', { id: toastId });
    }
  };

  if (loading) {
    return <div className="h-[calc(100vh-4rem)] flex items-center justify-center dark:text-white">লোড হচ্ছে...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto h-[calc(100vh-4rem)] flex flex-col bg-gray-50 dark:bg-gray-950 relative">
      
      {/* Header */}
      <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-900 border-b dark:border-gray-800 z-20">
        <button onClick={() => navigate('/messages')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full text-gray-700 dark:text-gray-300">
          <ArrowLeft size={20} />
        </button>
        <Link to={`/profile/${otherUser?.username || otherUser?.id}`} className="flex items-center gap-3 flex-1">
          <div className="relative">
            <img 
              src={otherUser?.avatar || `https://ui-avatars.com/api/?name=${otherUser?.name}`} 
              className="w-10 h-10 rounded-full object-cover" 
              alt="" 
            />
            {otherUser?.online && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900"></span>
            )}
          </div>
          <div>
            <h3 className="font-bold text-sm text-brand-charcoal dark:text-white">{otherUser?.name || 'User'}</h3>
            {otherUserTyping ? (
              <span className="text-xs text-brand-green font-medium animate-pulse">typing...</span>
            ) : (
              <span className="text-xs text-gray-500">{otherUser?.online ? 'Online' : 'Offline'}</span>
            )}
          </div>
        </Link>
        <div className="flex gap-1">
          <button className="p-2 text-gray-500 hover:text-brand-green"><Phone size={18}/></button>
          <button className="p-2 text-gray-500 hover:text-brand-green"><Video size={18}/></button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.map((msg) => {
          const isMe = msg.senderId === user.uid;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-3 py-2 ${isMe ? 'bg-brand-green text-white rounded-br-sm' : 'bg-white dark:bg-gray-800 text-brand-charcoal dark:text-gray-200 rounded-bl-sm shadow-sm'}`}>
                
                {msg.type === 'text' && <p className="text-sm">{msg.text}</p>}
                
                {msg.type === 'image' && (
                  <img src={msg.mediaUrl} className="rounded-xl max-h-60 object-cover" alt="Sent" />
                )}

                {msg.type === 'audio' && (
                  <audio controls src={msg.mediaUrl} className="max-w-[200px]" />
                )}
                
                <div className={`flex items-center justify-end gap-1 mt-1 ${isMe ? 'text-white/70' : 'text-gray-400'}`}>
                  <span className="text-[10px]">
                    {msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                  </span>
                  {isMe && (
                    <CheckCheck size={12} className={msg.seen ? 'text-blue-300' : ''} />
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Emoji Picker */}
      {showEmoji && (
        <div className="absolute bottom-16 left-2 right-2 bg-white dark:bg-gray-900 p-2 rounded-xl shadow-xl border dark:border-gray-800 flex flex-wrap gap-2 z-30">
          {EMOJIS.map(emoji => (
            <button key={emoji} onClick={() => { setText(text + emoji); setShowEmoji(false); }} className="text-2xl hover:scale-125 transition">
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Audio Preview */}
      {audioBlob && (
        <div className="p-3 bg-white dark:bg-gray-900 border-t dark:border-gray-800 flex items-center justify-between z-20">
          <audio controls src={URL.createObjectURL(audioBlob)} className="flex-1" />
          <div className="flex gap-2 ml-2">
            <button onClick={sendVoiceMessage} className="bg-brand-green text-white p-2 rounded-full"><CheckCheck size={16} /></button>
            <button onClick={() => setAudioBlob(null)} className="bg-red-100 text-red-500 p-2 rounded-full"><X size={16} /></button>
          </div>
        </div>
      )}

      {/* Input Bar */}
      <form onSubmit={(e) => { e.preventDefault(); sendMessage('text'); }} className="p-2 bg-white dark:bg-gray-900 border-t dark:border-gray-800 flex items-center gap-2 z-20">
        <button type="button" onClick={() => setShowEmoji(!showEmoji)} className="p-2 text-gray-500 hover:text-brand-green">
          <Smile size={22} />
        </button>
        
        <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2 text-gray-500 hover:text-brand-green">
          <ImageIcon size={22} />
          <input type="file" accept="image/*" hidden ref={fileInputRef} onChange={handleImageUpload} />
        </button>
        
        <input 
          value={text} 
          onChange={handleTyping}
          placeholder="মেসেজ লিখুন..." 
          className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full px-4 py-2.5 text-sm outline-none dark:text-white" 
        />
        
        {text.trim() ? (
          <button type="submit" disabled={sending} className="bg-brand-green text-white p-2.5 rounded-full disabled:opacity-50">
            <Send size={18} />
          </button>
        ) : (
          <button 
            type="button" 
            onMouseDown={startRecording} 
            onMouseUp={stopRecording}
            onTouchStart={startRecording}
            onTouchEnd={stopRecording}
            className={`p-2.5 rounded-full ${recording ? 'bg-red-500 animate-pulse text-white' : 'bg-brand-green text-white'}`}
          >
            <Mic size={18} />
          </button>
        )}
      </form>
    </div>
  );
}