import { useState, useEffect, useRef } from 'react';
import { 
  collection, query, where, onSnapshot, 
  doc, updateDoc, arrayUnion, arrayRemove, increment, addDoc, serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { 
  Heart, MessageCircle, Send, Music, Volume2, VolumeX, 
  MapPin, Bookmark, Eye, X, Loader2, Play 
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function Reels() {
  const { user, profile } = useAuth();
  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('foryou');

  useEffect(() => {
    setLoading(true);
    // ✅ blogs কালেকশন থেকে ডাটা আনা হচ্ছে
    const q = query(
      collection(db, 'blogs'),
      where('status', '==', 'published')
    );

    const unsub = onSnapshot(q, (snap) => {
      const allBlogs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      
      // ✅ শুধু ভিডিও (videoUrl বা youtubeUrl) থাকা পোস্টগুলো ফিল্টার করা হচ্ছে
      let videoBlogs = allBlogs.filter(blog => blog.videoUrl || blog.youtubeUrl);
      
      // ✅ Following ট্যাবের জন্য ফিল্টার
      if (activeTab === 'following' && profile?.following?.length > 0) {
        videoBlogs = videoBlogs.filter(blog => profile.following.includes(blog.authorId));
      }

      // নতুন ভিডিও আগে দেখাবে
      videoBlogs.sort((a, b) => {
        const timeA = a.createdAt?.toMillis?.() || 0;
        const timeB = b.createdAt?.toMillis?.() || 0;
        return timeB - timeA;
      });

      setReels(videoBlogs);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return unsub;
  }, [activeTab, profile?.following]);

  if (loading) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center bg-black">
        <Loader2 className="animate-spin text-brand-green" size={40} />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] bg-black relative">
      
      {/* Top Tabs */}
      <div className="absolute top-4 left-0 right-0 z-40 flex justify-center gap-6 pointer-events-none">
        <button 
          onClick={() => setActiveTab('foryou')}
          className={`pointer-events-auto text-sm font-bold pb-1 transition ${activeTab === 'foryou' ? 'text-white border-b-2 border-white drop-shadow-md' : 'text-white/60'}`}
        >
          For You
        </button>
        <button 
          onClick={() => setActiveTab('following')}
          className={`pointer-events-auto text-sm font-bold pb-1 transition ${activeTab === 'following' ? 'text-white border-b-2 border-white drop-shadow-md' : 'text-white/60'}`}
        >
          Following
        </button>
      </div>

      {reels.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-white px-4 text-center">
          <Play size={48} className="mb-4 text-gray-600" />
          <h2 className="text-xl font-bold mb-2">কোনো Reels নেই</h2>
          <p className="text-gray-400 text-sm mb-6">ব্লগে ভিডিও পোস্ট করলে এখানে দেখা যাবে!</p>
          <Link to="/blog" className="bg-brand-green text-white px-6 py-2.5 rounded-full font-semibold">
            ভিডিও পোস্ট করুন
          </Link>
        </div>
      ) : (
        <div className="h-full bg-black overflow-y-scroll snap-y snap-mandatory hide-scrollbar">
          {reels.map((reel) => (
            <ReelItem key={reel.id} reel={reel} currentUser={user} profile={profile} />
          ))}
        </div>
      )}
    </div>
  );
}

function ReelItem({ reel, currentUser, profile }) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  
  const [liked, setLiked] = useState(reel.likes?.includes(currentUser?.uid));
  const [likeCount, setLikeCount] = useState(reel.likesCount || 0);
  const [saved, setSaved] = useState(profile?.savedPosts?.includes(reel.id));
  const [showHeart, setShowHeart] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');

  const lastTap = useRef(0);
  const handleVideoTap = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    
    if (now - lastTap.current < DOUBLE_TAP_DELAY) {
      if (!liked) toggleLike();
      setShowHeart(true);
      setTimeout(() => setShowHeart(false), 800);
    } else {
      if (isPlaying) {
        videoRef.current?.pause();
        setIsPlaying(false);
      } else {
        videoRef.current?.play().catch(() => {});
        setIsPlaying(true);
      }
    }
    lastTap.current = now;
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          videoRef.current?.play().catch(() => {});
          setIsPlaying(true);
          if (currentUser) {
            // ✅ blogs কালেকশনে ভিউ বাড়ানো
            const ref = doc(db, 'blogs', reel.id);
            updateDoc(ref, { views: increment(1) }).catch(() => {});
          }
        } else {
          videoRef.current?.pause();
          setIsPlaying(false);
        }
      },
      { threshold: 0.6 }
    );
    if (videoRef.current) observer.observe(videoRef.current);
    return () => observer.disconnect();
  }, [reel.id, currentUser]);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const p = (videoRef.current.currentTime / videoRef.current.duration) * 100;
      setProgress(p || 0);
    }
  };

  const toggleLike = async () => {
    if (!currentUser) return toast.error('লগইন করুন');
    try {
      const ref = doc(db, 'blogs', reel.id);
      await updateDoc(ref, {
        likes: liked ? arrayRemove(currentUser.uid) : arrayUnion(currentUser.uid),
        likesCount: likeCount + (liked ? -1 : 1)
      });
      setLiked(!liked);
      setLikeCount(c => c + (liked ? -1 : 1));
    } catch (error) { console.error(error); }
  };

  const toggleSave = async () => {
    if (!currentUser) return toast.error('লগইন করুন');
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        savedPosts: saved ? arrayRemove(reel.id) : arrayUnion(reel.id),
      });
      setSaved(!saved);
      toast.success(saved ? 'সেভ থেকে সরানো হয়েছে' : 'সেভ করা হয়েছে');
    } catch (error) { console.error(error); }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/blog/${reel.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'DDA Reel', text: reel.title, url }); } catch (e) {}
    } else {
      navigator.clipboard.writeText(url);
      toast.success('লিংক কপি হয়েছে');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!currentUser) return toast.error('লগইন করুন');
    if (!commentText.trim()) return;

    try {
      await addDoc(collection(db, 'blogComments'), {
        blogId: reel.id,
        authorId: currentUser.uid,
        authorName: profile?.name || 'User',
        authorAvatar: profile?.avatar || '',
        text: commentText.trim(),
        createdAt: serverTimestamp(),
      });
      
      await updateDoc(doc(db, 'blogs', reel.id), {
        commentCount: increment(1)
      });
      
      setCommentText('');
      toast.success('কমেন্ট যোগ হয়েছে!');
    } catch (error) {
      console.error(error);
      toast.error('কমেন্ট করতে সমস্যা হয়েছে');
    }
  };

  const getYouTubeEmbedUrl = (url) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}?autoplay=1&mute=1&controls=0&modestbranding=1` : null;
  };
  const embedUrl = getYouTubeEmbedUrl(reel.youtubeUrl);

  return (
    <div className="relative w-full h-full snap-start flex items-center justify-center bg-black overflow-hidden">
      
      {/* Progress Bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-white/20 z-40">
        <div className="h-full bg-white transition-all duration-200" style={{ width: `${progress}%` }} />
      </div>

      {/* Video Player */}
      <div className="w-full h-full relative" onClick={handleVideoTap}>
        {reel.videoUrl ? (
          <video
            ref={videoRef}
            src={reel.videoUrl}
            className="w-full h-full object-contain"
            loop
            playsInline
            muted={muted}
            onTimeUpdate={handleTimeUpdate}
            poster={reel.coverImage}
          />
        ) : embedUrl ? (
          <iframe 
            src={embedUrl}
            title="YouTube video" 
            frameBorder="0" 
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
            allowFullScreen
            className="w-full h-full object-contain pointer-events-none"
          ></iframe>
        ) : null}

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/80 pointer-events-none" />
      </div>

      {/* Double Tap Heart */}
      {showHeart && (
        <div className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none">
          <Heart size={100} className="text-white fill-white animate-ping" />
        </div>
      )}

      {/* Play Icon */}
      {!isPlaying && reel.videoUrl && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="w-16 h-16 bg-black/50 rounded-full flex items-center justify-center backdrop-blur-sm">
            <div className="w-0 h-0 border-t-[8px] border-t-transparent border-l-[14px] border-l-white border-b-[8px] border-b-transparent ml-1"></div>
          </div>
        </div>
      )}

      {/* Sound Toggle */}
      {reel.videoUrl && (
        <button 
          onClick={(e) => { e.stopPropagation(); setMuted(!muted); }} 
          className="absolute top-16 right-4 z-30 bg-black/40 p-2.5 rounded-full text-white backdrop-blur-sm hover:bg-black/60 transition"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      )}

      {/* Overlay Info (Bottom Left) */}
      <div className="absolute bottom-4 left-4 right-16 z-20 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <img src={reel.authorAvatar || `https://ui-avatars.com/api/?name=${reel.authorName}`} className="w-10 h-10 rounded-full border-2 border-white object-cover" alt="" />
          <Link to={`/profile/${reel.authorId}`} className="text-white font-bold text-sm hover:underline">{reel.authorName}</Link>
          <button className="border border-white text-white text-[10px] px-2 py-0.5 rounded-md hover:bg-white/20 ml-1">Follow</button>
        </div>
        
        <p className="text-white text-sm font-semibold line-clamp-2">{reel.title}</p>
        <p className="text-white/80 text-xs line-clamp-2">{reel.excerpt || reel.content?.substring(0, 80)}...</p>
        
        {reel.district && (
          <p className="text-gray-300 text-xs flex items-center gap-1">
            <MapPin size={12} /> {reel.district}
          </p>
        )}

        <div className="flex items-center gap-3 text-xs text-white/80 mt-1">
          <span className="flex items-center gap-1"><Eye size={12} /> {reel.views || 0} views</span>
          <div className="flex items-center gap-1 bg-white/20 px-2 py-1 rounded-full backdrop-blur-sm">
            <Music size={12} /> Original Audio
          </div>
        </div>
      </div>

      {/* Action Buttons (Right Side) */}
      <div className="absolute right-3 bottom-10 flex flex-col items-center gap-5 z-20">
        <button onClick={toggleLike} className="flex flex-col items-center gap-1 group">
          <div className="p-3 bg-black/40 rounded-full group-hover:bg-black/60 transition backdrop-blur-sm">
            <Heart size={26} className={liked ? 'fill-red-500 text-red-500' : 'text-white'} />
          </div>
          <span className="text-xs font-semibold text-white">{likeCount}</span>
        </button>
        
        <button onClick={() => setShowComments(true)} className="flex flex-col items-center gap-1 group">
          <div className="p-3 bg-black/40 rounded-full group-hover:bg-black/60 transition backdrop-blur-sm">
            <MessageCircle size={26} className="text-white" />
          </div>
          <span className="text-xs font-semibold text-white">{reel.commentCount || 0}</span>
        </button>
        
        <button onClick={handleShare} className="flex flex-col items-center gap-1 group">
          <div className="p-3 bg-black/40 rounded-full group-hover:bg-black/60 transition backdrop-blur-sm">
            <Send size={26} className="text-white" />
          </div>
          <span className="text-xs font-semibold text-white">Share</span>
        </button>

        <button onClick={toggleSave} className="flex flex-col items-center gap-1 group">
          <div className="p-3 bg-black/40 rounded-full group-hover:bg-black/60 transition backdrop-blur-sm">
            <Bookmark size={26} className={saved ? 'fill-white text-white' : 'text-white'} />
          </div>
        </button>
      </div>

      {/* Comment Bottom Sheet */}
      {showComments && (
        <div className="absolute inset-0 bg-black/60 z-50 flex flex-col justify-end">
          <div className="bg-white dark:bg-gray-900 rounded-t-3xl h-2/3 flex flex-col animate-in slide-in-from-bottom-full duration-300">
            <div className="flex justify-between items-center p-4 border-b dark:border-gray-800">
              <h3 className="font-bold text-brand-charcoal dark:text-white">কমেন্টস ({reel.commentCount || 0})</h3>
              <button onClick={() => setShowComments(false)}><X size={20} className="text-gray-500" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-gray-800">
              <p className="text-center text-gray-500 text-sm py-4">কমেন্ট লোড হচ্ছে...</p>
            </div>
            
            <form onSubmit={handleAddComment} className="p-3 border-t dark:border-gray-800 flex gap-2 bg-white dark:bg-gray-900">
              <img src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name}`} className="w-8 h-8 rounded-full" alt="" />
              <input 
                value={commentText} 
                onChange={(e) => setCommentText(e.target.value)} 
                placeholder="একটি কমেন্ট লিখুন..." 
                className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full px-4 text-sm outline-none text-gray-800 dark:text-white" 
              />
              <button type="submit" className="text-brand-green font-bold text-sm px-2">Post</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}