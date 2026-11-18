import { useState, useEffect } from 'react';
import { collection, addDoc, query, where, onSnapshot, serverTimestamp, doc, updateDoc, increment, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { Send, Loader2, Smile, CornerDownRight, Trash2, X } from 'lucide-react';
import { timeAgo } from '../lib/dateUtils';
import toast from 'react-hot-toast';

const QUICK_EMOJIS = ['❤️', '😂', '😮', '😢', '😡', '👍'];

export default function CommentBox({ postId, postAuthorId }) {
  const { user, profile } = useAuth();
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  
  // ✅ রিপ্লাই-এর জন্য নতুন স্টেট
  const [replyingTo, setReplyingTo] = useState(null); // { id, name }

  useEffect(() => {
    const q = query(
      collection(db, 'comments'),
      where('postId', '==', postId)
    );

    const unsub = onSnapshot(q, (snap) => {
      const fetched = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      fetched.sort((a, b) => {
        const timeA = a.createdAt?.toMillis() || 0;
        const timeB = b.createdAt?.toMillis() || 0;
        return timeA - timeB;
      });
      setComments(fetched);
      setLoading(false);
    }, (err) => {
      console.error('Comments error:', err);
      setLoading(false);
    });

    return unsub;
  }, [postId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() || !user) return;

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'comments'), {
        postId,
        authorId: user.uid,
        authorName: profile?.name || '',
        authorAvatar: profile?.avatar || '',
        text: text.trim(),
        parentId: replyingTo?.id || null, // ✅ রিপ্লাই হলে parentId সেভ হবে
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'posts', postId), {
        commentCount: increment(1),
      });

      // পোস্ট মালিককে নোটিফিকেশন
      if (postAuthorId && postAuthorId !== user.uid) {
        await addDoc(collection(db, 'notifications'), {
          receiverId: postAuthorId,
          senderId: user.uid,
          senderName: profile?.name || '',
          senderAvatar: profile?.avatar || '',
          type: 'comment',
          postId: postId,
          text: replyingTo ? 'আপনার পোস্টের একটি কমেন্টে রিপ্লাই করেছেন' : 'আপনার পোস্টে কমেন্ট করেছেন',
          read: false,
          createdAt: serverTimestamp(),
        });
      }

      setText('');
      setShowEmoji(false);
      setReplyingTo(null); // রিপ্লাই মোড বন্ধ
    } catch (error) {
      toast.error('কমেন্ট করতে সমস্যা হয়েছে: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ✅ কমেন্ট ডিলিট করার ফাংশন
  const handleDelete = async (commentId) => {
    if (!window.confirm('আপনি কি এই কমেন্টটি মুছে ফেলতে চান?')) return;
    try {
      await deleteDoc(doc(db, 'comments', commentId));
      await updateDoc(doc(db, 'posts', postId), {
        commentCount: increment(-1),
      });
      toast.success('কমেন্ট মুছে ফেলা হয়েছে');
    } catch (error) {
      toast.error('কমেন্ট মুছতে সমস্যা হয়েছে');
    }
  };

  const addEmoji = (emoji) => {
    setText((prev) => prev + emoji);
  };

  // কমেন্টগুলোকে টপ-লেভেল এবং রিপ্লাই-এ ভাগ করা
  const topLevelComments = comments.filter(c => !c.parentId);

  const renderComment = (c, isReply = false) => {
    const isMyComment = c.authorId === user?.uid;
    
    return (
      <div key={c.id} className={`flex gap-2 text-sm ${isReply ? 'ml-8 mt-2' : 'mt-3'}`}>
        <img
          src={c.authorAvatar || `https://ui-avatars.com/api/?name=${c.authorName}&background=random`}
          className="w-7 h-7 rounded-full object-cover mt-0.5 flex-shrink-0"
          alt=""
        />
        <div className="flex-1">
          <div className="bg-white dark:bg-gray-800 px-3 py-2 rounded-2xl rounded-tl-sm shadow-sm border dark:border-gray-700 inline-block max-w-full">
            <p className="font-semibold text-xs mb-0.5">{c.authorName}</p>
            <p className="text-gray-700 dark:text-gray-300 break-words whitespace-pre-wrap">{c.text}</p>
          </div>
          
          <div className="flex items-center gap-3 mt-1 ml-1 text-[10px] text-gray-500">
            <span>{timeAgo(c.createdAt)}</span>
            
            {!isReply && (
              <button 
                onClick={() => setReplyingTo({ id: c.id, name: c.authorName })} 
                className="font-semibold hover:text-brand-green transition"
              >
                রিপ্লাই
              </button>
            )}
            
            {isMyComment && (
              <button onClick={() => handleDelete(c.id)} className="hover:text-red-500 transition flex items-center gap-0.5">
                <Trash2 size={10} /> ডিলিট
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="border-t border-brand-cloud dark:border-gray-800 bg-brand-cloud/50 dark:bg-gray-900/50 p-3 space-y-3">
      {/* Comments List */}
      <div className="max-h-72 overflow-y-auto pr-2">
        {loading ? (
          <div className="flex justify-center py-2">
            <Loader2 className="animate-spin text-brand-green" size={16} />
          </div>
        ) : topLevelComments.length > 0 ? (
          topLevelComments.map((c) => (
            <div key={c.id}>
              {renderComment(c, false)}
              {/* রিপ্লাইগুলো রেন্ডার করা */}
              {comments.filter(reply => reply.parentId === c.id).map(reply => renderComment(reply, true))}
            </div>
          ))
        ) : (
          <p className="text-xs text-brand-stone text-center py-2">এখনো কোনো কমেন্ট নেই। প্রথম কমেন্ট করুন!</p>
        )}
      </div>

      {/* Emoji Picker */}
      {showEmoji && (
        <div className="flex gap-2 p-2 bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 shadow-sm animate-in fade-in slide-in-from-bottom-2">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => addEmoji(emoji)}
              className="text-xl hover:scale-125 transition-transform"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Replying To Indicator */}
      {replyingTo && (
        <div className="flex items-center justify-between bg-brand-green/10 dark:bg-brand-green/20 px-3 py-1.5 rounded-lg text-xs text-brand-green font-medium">
          <span className="flex items-center gap-1">
            <CornerDownRight size={12} /> {replyingTo.name}-কে রিপ্লাই দিচ্ছেন...
          </span>
          <button onClick={() => setReplyingTo(null)} className="p-0.5 hover:bg-brand-green/20 rounded-full">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Input Form */}
      {user && (
        <form onSubmit={handleSubmit} className="flex gap-2 items-center">
          <img
            src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name}`}
            className="w-8 h-8 rounded-full object-cover flex-shrink-0"
            alt=""
          />
          <div className="flex-1 relative flex items-center bg-white dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 pr-1">
            <button
              type="button"
              onClick={() => setShowEmoji(!showEmoji)}
              className="pl-3 pr-2 text-gray-400 hover:text-brand-green transition"
            >
              <Smile size={18} />
            </button>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={replyingTo ? "রিপ্লাই লিখুন..." : "কমেন্ট লিখুন..."}
              className="w-full py-2 bg-transparent focus:outline-none text-sm"
            />
            <button
              type="submit"
              disabled={!text.trim() || submitting}
              className="p-1.5 bg-brand-green text-white rounded-full disabled:opacity-50 hover:bg-green-800 transition m-1"
            >
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}