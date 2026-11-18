import { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  MessageCircle, Send, Bookmark, MapPin, MoreHorizontal, 
  Trash2, ThumbsUp, Edit, X 
} from 'lucide-react';
import { 
  doc, updateDoc, arrayUnion, arrayRemove, increment, 
  deleteDoc, addDoc, collection, serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { timeAgo } from '../lib/dateUtils';
import CommentBox from './CommentBox';
import EditPostModal from './EditPostModal';
import toast from 'react-hot-toast';

const REACTIONS = [
  { type: 'like', emoji: '👍', label: 'Like', color: 'text-blue-500' },
  { type: 'love', emoji: '❤️', label: 'Love', color: 'text-red-500' },
  { type: 'haha', emoji: '😂', label: 'Haha', color: 'text-yellow-500' },
  { type: 'wow', emoji: '😮', label: 'Wow', color: 'text-yellow-500' },
  { type: 'sad', emoji: '😢', label: 'Sad', color: 'text-yellow-500' },
  { type: 'angry', emoji: '😡', label: 'Angry', color: 'text-orange-600' },
];

// ✅ Image with Blur Loading & Click Event
function ImageWithBlur({ src, alt, className, onClick }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <img
      src={src}
      alt={alt}
      className={`${className} ${loaded ? 'loaded img-blur' : 'img-blur'} cursor-pointer`}
      onLoad={() => setLoaded(true)}
      loading="lazy"
      onClick={onClick}
    />
  );
}

export default function PostCard({ post }) {
  const { user, profile } = useAuth();
  const saved = profile?.savedPosts?.includes(post.id);
  const isOwner = user?.uid === post.authorId;
  
  const [showMenu, setShowMenu] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  
  // ✅ Lightbox (Image Viewer) স্টেট
  const [viewImage, setViewImage] = useState(null);

  const myReactionType = post.reactions?.[user?.uid] || (post.likes?.includes(user?.uid) ? 'love' : null);
  const reactionsCount = post.reactions ? Object.keys(post.reactions).length : (post.likes?.length || 0);
  
  const [currentReaction, setCurrentReaction] = useState(myReactionType);
  const [reactionCount, setReactionCount] = useState(reactionsCount);

  // ✅ টপ রিঅ্যাকশন বের করা (সর্বোচ্চ ৩টি)
  const getTopReactions = () => {
    if (!post.reactions) {
      if (post.likes?.length > 0) return ['❤️'];
      return [];
    }
    const counts = {};
    Object.values(post.reactions).forEach(r => {
      counts[r] = (counts[r] || 0) + 1;
    });
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 3);
  };

  // ✅ রিঅ্যাক্ট হ্যান্ডলার (Error Handling সহ)
  const handleReact = async (type, emoji) => {
    if (!user) return toast.error('লগইন করুন');
    setShowReactions(false);

    const ref = doc(db, 'posts', post.id);
    const isRemoving = currentReaction === type;

    // অপ্টিমিস্টিক UI আপডেট
    setCurrentReaction(isRemoving ? null : type);
    setReactionCount((c) => c + (isRemoving ? -1 : currentReaction ? 0 : 1));

    try {
      if (isRemoving) {
        await updateDoc(ref, { [`reactions.${user.uid}`]: null });
      } else {
        await updateDoc(ref, { [`reactions.${user.uid}`]: emoji });
        
        // নোটিফিকেশন পাঠানো (নিজের পোস্টে নয়)
        if (!currentReaction && post.authorId !== user.uid) {
          await addDoc(collection(db, 'notifications'), {
            receiverId: post.authorId,
            senderId: user.uid,
            senderName: profile?.name || '',
            senderAvatar: profile?.avatar || '',
            type: 'like',
            postId: post.id,
            text: `আপনার পোস্টে ${emoji} রিঅ্যাক্ট দিয়েছেন`,
            read: false,
            createdAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      console.error(error);
      // রোলব্যাক UI
      setCurrentReaction(myReactionType);
      setReactionCount(reactionsCount);
      toast.error('রিঅ্যাক্ট দিতে সমস্যা হয়েছে');
    }
  };

  // ✅ সেভ / আনসেভ হ্যান্ডলার (Error Handling সহ)
  const toggleSave = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!user) return toast.error('লগইন করুন');
    
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        savedPosts: saved ? arrayRemove(post.id) : arrayUnion(post.id),
      });
      toast.success(saved ? 'সেভ থেকে সরানো হয়েছে' : 'সেভ করা হয়েছে ❤️');
    } catch (error) {
      console.error(error);
      toast.error('সমস্যা হয়েছে, আবার চেষ্টা করুন');
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/post/${post.id}`;
    if (navigator.share) {
      try { 
        await navigator.share({ title: 'DDA Post', text: post.caption, url }); 
      } catch (e) {} 
    } else {
      navigator.clipboard.writeText(url);
      toast.success('লিংক কপি হয়েছে');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('এই পোস্ট মুছে ফেলবেন?')) return;
    try {
      await deleteDoc(doc(db, 'posts', post.id));
      toast.success('পোস্ট মুছে ফেলা হয়েছে');
    } catch (error) {
      toast.error('পোস্ট ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ মিডিয়া রেন্ডারার (ছবি/ভিডিও)
  const renderMedia = () => {
    if (!post.media?.length) return null;
    
    if (post.type === 'video') {
      return (
        <div className="bg-black">
          <video src={post.media[0]} controls className="w-full max-h-[600px]" />
        </div>
      );
    }

    if (post.media.length === 1) {
      return (
        <div className="bg-black">
          <ImageWithBlur
            src={post.media[0]}
            className="w-full max-h-[600px] object-contain"
            alt=""
            onClick={() => setViewImage(post.media[0])}
          />
        </div>
      );
    }

    if (post.media.length === 2) {
      return (
        <div className="bg-black">
          <div className="grid grid-cols-2 gap-0.5">
            {post.media.slice(0, 2).map((url, i) => (
              <ImageWithBlur 
                key={i} 
                src={url} 
                className="w-full aspect-square object-cover" 
                alt="" 
                onClick={() => setViewImage(url)}
              />
            ))}
          </div>
        </div>
      );
    }

    if (post.media.length === 3) {
      return (
        <div className="bg-black">
          <div className="grid grid-cols-2 gap-0.5">
            <ImageWithBlur 
              src={post.media[0]} 
              className="w-full h-full object-cover row-span-2" 
              alt="" 
              onClick={() => setViewImage(post.media[0])} 
            />
            <ImageWithBlur 
              src={post.media[1]} 
              className="w-full aspect-square object-cover" 
              alt="" 
              onClick={() => setViewImage(post.media[1])} 
            />
            <ImageWithBlur 
              src={post.media[2]} 
              className="w-full aspect-square object-cover" 
              alt="" 
              onClick={() => setViewImage(post.media[2])} 
            />
          </div>
        </div>
      );
    }

    return (
      <div className="bg-black">
        <div className="grid grid-cols-2 gap-0.5">
          {post.media.slice(0, 4).map((url, i) => (
            <div key={i} className="relative">
              <ImageWithBlur 
                src={url} 
                className="w-full aspect-square object-cover" 
                alt="" 
                onClick={() => setViewImage(url)} 
              />
              {i === 3 && post.media.length > 4 && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-bold text-2xl">
                  +{post.media.length - 4}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const topReactions = getTopReactions();
  const currentReactionData = REACTIONS.find(r => r.type === currentReaction);

  return (
    <>
      <article className="card overflow-hidden bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
        
        {/* Header */}
        <div className="flex items-center p-3 gap-3">
          <img src={post.authorAvatar || `https://ui-avatars.com/api/?name=${post.authorName}&background=2E7D32&color=fff`} className="w-10 h-10 rounded-full object-cover" alt="" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1">
              <Link to={`/profile/${post.authorUsername || post.authorId}`} className="font-semibold text-sm text-brand-charcoal dark:text-white hover:underline">{post.authorName}</Link>
              {post.authorVerified && <span className="text-brand-blue text-xs">✔</span>}
            </div>
            
            {/* Feeling + Location + Time */}
            <p className="text-xs text-brand-stone flex flex-wrap items-center gap-1 mt-0.5">
              {post.feeling && (
                <span className="flex items-center gap-1 mr-1">
                  is feeling {post.feeling.label} <span className="text-sm leading-none">{post.feeling.emoji}</span>
                </span>
              )}
              {post.location?.name && (
                <span className="flex items-center gap-1"><MapPin size={10} /> {post.location.name}</span>
              )}
              <span className="ml-1">• {timeAgo(post.createdAt)}</span>
            </p>
          </div>
          
          <div className="relative">
            <button onClick={() => setShowMenu(!showMenu)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full text-brand-charcoal dark:text-gray-300"><MoreHorizontal size={16} /></button>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)}></div>
                <div className="absolute right-0 mt-1 w-40 bg-white dark:bg-gray-900 rounded-lg shadow-lg border dark:border-gray-800 overflow-hidden z-20">
                  {isOwner && (
                    <button onClick={() => { setShowMenu(false); setShowEditModal(true); }} className="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 text-brand-charcoal dark:text-white text-sm flex items-center gap-2">
                      <Edit size={14} /> এডিট
                    </button>
                  )}
                  {isOwner && <button onClick={() => { setShowMenu(false); handleDelete(); }} className="w-full text-left px-4 py-2.5 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 text-sm flex items-center gap-2"><Trash2 size={14} /> ডিলিট</button>}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Media */}
        {renderMedia()}

        {/* Reactions & Actions Bar */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-1 h-5">
            {topReactions.length > 0 && (
              <div className="flex -space-x-1">
                {topReactions.map((emoji, i) => (
                  <span key={i} className="text-sm bg-gray-100 dark:bg-gray-800 rounded-full px-1.5 py-0.5 border border-white dark:border-gray-900 shadow-sm">{emoji}</span>
                ))}
              </div>
            )}
            {reactionCount > 0 && <span className="text-xs text-brand-stone ml-1">{reactionCount}</span>}
          </div>
          
          {post.commentCount > 0 && (
            <button onClick={() => setShowComments(true)} className="text-xs text-brand-stone hover:underline">
              {post.commentCount} comments
            </button>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center p-1 gap-1 relative border-b border-gray-100 dark:border-gray-800">
          <div className="relative flex-1" onMouseEnter={() => setShowReactions(true)} onMouseLeave={() => setShowReactions(false)}>
            
            {/* Reaction Picker */}
            {showReactions && (
              <div className="absolute bottom-full left-0 mb-1 bg-white dark:bg-gray-800 rounded-full shadow-xl border dark:border-gray-700 flex gap-1 p-1.5 z-20 animate-in slide-in-from-bottom-2 zoom-in-50 duration-200">
                {REACTIONS.map(r => (
                  <button key={r.type} onClick={() => handleReact(r.type, r.emoji)} className="text-2xl hover:scale-125 hover:-translate-y-1 transition-transform origin-bottom cursor-pointer" title={r.label}>{r.emoji}</button>
                ))}
              </div>
            )}

            <button onClick={() => handleReact(currentReaction ? currentReaction : 'like', '👍')} className={`w-full py-2 rounded-lg flex items-center justify-center gap-2 font-semibold text-sm transition hover:bg-gray-50 dark:hover:bg-gray-800 ${currentReaction ? currentReactionData?.color : 'text-brand-stone'}`}>
              {currentReaction ? (
                <span className={`text-lg leading-none ${currentReaction === 'love' ? 'animate-heart-beat' : ''}`}>
                  {currentReactionData?.emoji}
                </span>
              ) : (
                <ThumbsUp size={18} />
              )}
              {currentReaction ? currentReactionData?.label : 'Like'}
            </button>
          </div>

          <button onClick={() => setShowComments(!showComments)} className="flex-1 py-2 rounded-lg flex items-center justify-center gap-2 font-semibold text-sm text-brand-stone hover:bg-gray-50 dark:hover:bg-gray-800 transition">
            <MessageCircle size={18} /> Comment
          </button>
          
          <button onClick={handleShare} className="flex-1 py-2 rounded-lg flex items-center justify-center gap-2 font-semibold text-sm text-brand-stone hover:bg-gray-50 dark:hover:bg-gray-800 transition">
            <Send size={18} /> Share
          </button>
          
          {/* ✅ Save Button */}
          <button onClick={toggleSave} className="px-4 py-2 rounded-lg text-brand-stone hover:bg-gray-50 dark:hover:bg-gray-800 transition">
            <Bookmark size={18} className={saved ? 'fill-brand-green text-brand-green' : ''} />
          </button>
        </div>

        {/* Caption */}
        <div className="px-3 py-3">
          {post.caption && (
            <p className="text-sm mt-1 break-words text-brand-charcoal dark:text-gray-300">
              <Link to={`/profile/${post.authorUsername || post.authorId}`} className="font-semibold mr-2 text-brand-charcoal dark:text-white">{post.authorUsername || post.authorName}</Link>
              {post.caption}
            </p>
          )}
          {post.hashtags?.length > 0 && (
            <div className="flex gap-2 mt-2 flex-wrap">
              {post.hashtags.map((t) => <Link key={t} to={`/explore?q=${t}`} className="text-brand-green text-xs hover:underline">#{t}</Link>)}
            </div>
          )}
        </div>

        {/* Comment Box */}
        {showComments && <CommentBox postId={post.id} postAuthorId={post.authorId} />}

        {/* Edit Modal */}
        {showEditModal && <EditPostModal post={post} onClose={() => setShowEditModal(false)} />}
      </article>

      {/* ✅ Full Screen Image Viewer (Lightbox) */}
      {viewImage && (
        <div 
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 cursor-zoom-out backdrop-blur-sm"
          onClick={() => setViewImage(null)}
        >
          <button 
            className="absolute top-5 right-5 text-white bg-white/10 hover:bg-white/30 p-2 rounded-full transition z-[110]"
            onClick={(e) => { e.stopPropagation(); setViewImage(null); }}
          >
            <X size={24} />
          </button>
          <img 
            src={viewImage} 
            alt="Full Screen" 
            className="max-w-full max-h-[90vh] object-contain rounded-md shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()} 
          />
        </div>
      )}
    </>
  );
}