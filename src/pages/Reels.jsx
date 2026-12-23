import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  collection, query, orderBy, limit, onSnapshot, getDocs,
  doc, updateDoc, increment, arrayUnion, arrayRemove, addDoc,
  serverTimestamp, deleteDoc
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../lib/cloudinary';
import {
  Heart, MessageCircle, Share2, Bookmark, Volume2, VolumeX,
  Play, Pause, Plus, Upload, X, Send, Trash2, MapPin, Music,
  Loader2, ChevronUp, ChevronDown, UserPlus, Check, Eye,
  MoreVertical, Flag, Clock, Users, Sparkles
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function Reels() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(false); // ✅ সাউন্ডসহ চালু
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadData, setUploadData] = useState({
    video: null,
    caption: '',
    hashtags: '',
    location: '',
  });
  const [uploadProgress, setUploadProgress] = useState(0);

  const containerRef = useRef(null);
  const videoRefs = useRef({});

  // ✅ রিলস ও পোস্ট ভিডিও লোড (ক্লায়েন্ট সাইডে সর্ট)
  useEffect(() => {
    setLoading(true);
    let reelsData = [];
    let postsData = [];

    const updateReels = () => {
      const combined = [...reelsData, ...postsData].sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || 0;
        const bTime = b.createdAt?.toMillis?.() || 0;
        return bTime - aTime;
      });
      setReels(combined);
      setLoading(false);
    };

    // reels কালেকশন থেকে লোড
    const unsubReels = onSnapshot(
      query(collection(db, 'reels'), limit(30)),
      (snap) => {
        reelsData = snap.docs.map(d => ({ id: d.id, ...d.data(), source: 'reels' }));
        updateReels();
      },
      (err) => {
        console.error("Error loading reels:", err);
        updateReels();
      }
    );

    // posts কালেকশন থেকে ভিডিও লোড
    const unsubPosts = onSnapshot(
      query(collection(db, 'posts'), limit(50)),
      (snap) => {
        postsData = snap.docs
          .map(d => ({ id: d.id, ...d.data(), source: 'posts' }))
          .filter(p => {
            const hasVideoUrl = p.videoUrl || p.mediaUrl;
            const isVideoType = p.mediaType === 'video' || p.type === 'video';
            const hasMediaArray = Array.isArray(p.media) && p.media.some(m =>
              typeof m === 'string' && (m.includes('.mp4') || m.includes('.mov') || m.includes('video'))
            );
            const hasImageUrlVideo = p.imageUrl && (p.imageUrl.includes('.mp4') || p.imageUrl.includes('video'));

            return hasVideoUrl || isVideoType || hasMediaArray || hasImageUrlVideo;
          });
        updateReels();
      },
      (err) => {
        console.error("Error loading posts:", err);
        updateReels();
      }
    );

    return () => { unsubReels(); unsubPosts(); };
  }, []);

  // ✅ ভিডিও অটো প্লে (সাউন্ড হ্যান্ডলিংসহ)
  useEffect(() => {
    if (reels.length === 0) return;

    Object.values(videoRefs.current).forEach((video, idx) => {
      if (!video) return;
      if (idx === activeIndex) {
        video.muted = muted;
        video.play().catch((err) => {
          // ব্রাউজার অটোপ্লে ব্লক করলে মিউট করে চালানোর চেষ্টা
          if (err.name === 'NotAllowedError') {
            video.muted = true;
            setMuted(true);
            video.play().catch(() => {});
          }
        });
      } else {
        video.pause();
        video.currentTime = 0;
      }
    });
  }, [activeIndex, reels, muted]);

  // ✅ ভিডিওতে ক্লিক করলে প্লে/পজ এবং আনমিউট
  const handleVideoClick = (index) => {
    const v = videoRefs.current[index];
    if (!v) return;
    if (v.paused) {
      v.muted = false;
      setMuted(false);
      v.play();
    } else {
      v.pause();
    }
  };

  // ✅ Swipe Up/Down
  const handleScroll = (e) => {
    const container = e.target;
    const scrollTop = container.scrollTop;
    const height = container.clientHeight;
    const newIndex = Math.round(scrollTop / height);
    if (newIndex !== activeIndex) {
      setActiveIndex(newIndex);
    }
  };

  // ✅ Like
  const handleLike = async (reel) => {
    if (!user) return toast.error('লগইন করুন');
    const isLiked = reel.likes?.includes(user.uid);
    try {
      await updateDoc(doc(db, reel.source === 'reels' ? 'reels' : 'posts', reel.id), {
        likes: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
        likesCount: increment(isLiked ? -1 : 1),
      });
    } catch (err) {
      toast.error('লাইক করতে সমস্যা হয়েছে');
    }
  };

  // ✅ Save
  const handleSave = async (reel) => {
    if (!user) return toast.error('লগইন করুন');
    const isSaved = profile?.savedReels?.includes(reel.id);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        savedReels: isSaved ? arrayRemove(reel.id) : arrayUnion(reel.id),
      });
      toast.success(isSaved ? 'সেভ থেকে সরানো হয়েছে' : 'সেভ করা হয়েছে');
    } catch (err) {
      toast.error('সেভ করতে সমস্যা হয়েছে');
    }
  };

  // ✅ Share
  const handleShare = async (reel) => {
    const url = `${window.location.origin}/reels?reel=${reel.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: reel.caption, url });
      } catch (e) {}
    } else {
      await navigator.clipboard.writeText(url);
      toast.success('লিংক কপি হয়েছে!');
    }
  };

  // ✅ Follow
  const handleFollow = async (creatorId) => {
    if (!user) return toast.error('লগইন করুন');
    const isFollowing = profile?.friends?.includes(creatorId);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        friends: isFollowing ? arrayRemove(creatorId) : arrayUnion(creatorId),
      });
      toast.success(isFollowing ? 'আনফলো করা হয়েছে' : 'ফলো করা হয়েছে');
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ Comments লোড
  const openComments = async (reel) => {
    setShowComments(true);
    setCommentsLoading(true);
    try {
      const q = query(collection(db, reel.source === 'reels' ? 'reels' : 'posts', reel.id, 'comments'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error(err);
    } finally {
      setCommentsLoading(false);
    }
  };

  // ✅ Comment পাঠানো
  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !user) return;
    const reel = reels[activeIndex];
    if (!reel) return;

    try {
      await addDoc(collection(db, reel.source === 'reels' ? 'reels' : 'posts', reel.id, 'comments'), {
        reelId: reel.id,
        authorId: user.uid,
        authorName: profile?.name || 'User',
        authorAvatar: profile?.avatar || '',
        text: commentText.trim(),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, reel.source === 'reels' ? 'reels' : 'posts', reel.id), {
        commentsCount: increment(1),
      });
      setCommentText('');
      toast.success('কমেন্ট যোগ হয়েছে');
      openComments(reel);
    } catch (err) {
      toast.error('কমেন্ট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ Comment ডিলিট
  const handleDeleteComment = async (commentId) => {
    const reel = reels[activeIndex];
    if (!reel || !window.confirm('কমেন্ট ডিলিট করতে চান?')) return;
    try {
      await deleteDoc(doc(db, reel.source === 'reels' ? 'reels' : 'posts', reel.id, 'comments', commentId));
      await updateDoc(doc(db, reel.source === 'reels' ? 'reels' : 'posts', reel.id), {
        commentsCount: increment(-1),
      });
      openComments(reel);
      toast.success('কমেন্ট ডিলিট হয়েছে');
    } catch (err) {
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ ভিডিও আপলোড
  const handleVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) return toast.error('শুধু ভিডিও ফাইল দিন');
    if (file.size > 100 * 1024 * 1024) return toast.error('ভিডিও ১০০ MB এর কম হতে হবে');

    setUploading(true);
    setUploadProgress(0);
    try {
      const res = await uploadToCloudinary(
        file,
        (percent) => setUploadProgress(percent),
        'dda/reels',
        'video'
      );
      setUploadData(prev => ({ ...prev, video: res.url }));
      toast.success('ভিডিও আপলোড হয়েছে');
    } catch (err) {
      console.error(err);
      toast.error('ভিডিও আপলোড করতে সমস্যা হয়েছে');
    } finally {
      setUploading(false);
    }
  };

  // ✅ রিল পাবলিশ
  const handlePublishReel = async () => {
    if (!uploadData.video) return toast.error('ভিডিও আপলোড করুন');
    if (!user) return toast.error('লগইন করুন');

    setUploading(true);
    try {
      const hashtags = uploadData.hashtags
        .split(',')
        .map(t => t.trim().replace(/^#/, ''))
        .filter(Boolean);

      await addDoc(collection(db, 'reels'), {
        creatorId: user.uid,
        creatorName: profile?.name || 'User',
        creatorAvatar: profile?.avatar || '',
        creatorUsername: profile?.username || '',
        videoUrl: uploadData.video,
        caption: uploadData.caption,
        hashtags,
        location: uploadData.location,
        likes: [],
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        viewsCount: 0,
        createdAt: serverTimestamp(),
      });

      toast.success('রিল পাবলিশ হয়েছে! 🎉');
      setShowUpload(false);
      setUploadData({ video: null, caption: '', hashtags: '', location: '' });
    } catch (err) {
      console.error(err);
      toast.error('পাবলিশ করতে সমস্যা হয়েছে');
    } finally {
      setUploading(false);
    }
  };

  const currentReel = reels[activeIndex];
  const isFollowing = (creatorId) => profile?.friends?.includes(creatorId);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="animate-spin text-white" size={48} />
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white p-4">
        <Sparkles size={64} className="text-gray-600 mb-4" />
        <h2 className="text-xl font-bold mb-2">কোনো রিল নেই</h2>
        <p className="text-gray-400 mb-6 text-center">প্রথম রিলটি আপনিই তৈরি করুন!</p>
        <button
          onClick={() => setShowUpload(true)}
          className="bg-brand-green text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-green-700 transition"
        >
          <Plus size={18} /> রিল আপলোড করুন
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black relative">

      <button
        onClick={() => setShowUpload(true)}
        className="fixed top-20 right-4 z-40 bg-brand-green text-white p-3 rounded-full shadow-lg hover:scale-105 transition hidden md:flex items-center justify-center"
        title="Upload Reel"
      >
        <Plus size={24} />
      </button>

      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="h-screen overflow-y-scroll snap-y snap-mandatory scrollbar-hide"
      >
        {reels.map((reel, index) => {
          const isLiked = reel.likes?.includes(user?.uid);
          const isSaved = profile?.savedReels?.includes(reel.id);
          const creatorFollowing = isFollowing(reel.creatorId || reel.authorId);
          const isOwnReel = (reel.creatorId || reel.authorId) === user?.uid;
          const videoUrl = reel.videoUrl || reel.mediaUrl || reel.media?.[0] || reel.imageUrl;
          const creatorName = reel.creatorName || reel.authorName || 'User';
          const creatorAvatar = reel.creatorAvatar || reel.authorAvatar || '';
          const creatorUsername = reel.creatorUsername || reel.authorUsername || '';

          return (
            <div
              key={`${reel.source}-${reel.id}`}
              className="relative h-screen w-full snap-start flex items-center justify-center bg-black"
            >
              <video
                ref={(el) => (videoRefs.current[index] = el)}
                src={videoUrl}
                className="w-full h-full object-contain"
                loop
                muted={muted}
                playsInline
                onClick={() => handleVideoClick(index)}
              />

              <div className="absolute top-4 right-4 z-20 flex gap-2">
                <button
                  onClick={() => setMuted(!muted)}
                  className="bg-black/50 backdrop-blur-md p-2.5 rounded-full text-white hover:bg-black/70 transition"
                >
                  {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>
              </div>

              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

              <div className="absolute bottom-20 right-4 z-20 flex flex-col items-center gap-5">
                <div className="relative">
                  <Link to={`/profile/${reel.creatorId || reel.authorId}`}>
                    <img
                      src={creatorAvatar || `https://ui-avatars.com/api/?name=${creatorName}`}
                      alt={creatorName}
                      className="w-12 h-12 rounded-full object-cover border-2 border-white"
                    />
                  </Link>
                  {!isOwnReel && (
                    <button
                      onClick={() => handleFollow(reel.creatorId || reel.authorId)}
                      className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full flex items-center justify-center text-white text-xs ${
                        creatorFollowing ? 'bg-gray-600' : 'bg-brand-green'
                      }`}
                    >
                      {creatorFollowing ? <Check size={12} /> : <Plus size={12} />}
                    </button>
                  )}
                </div>

                <button
                  onClick={() => handleLike(reel)}
                  className="flex flex-col items-center gap-1 text-white"
                >
                  <div className={`p-2 rounded-full ${isLiked ? 'bg-red-500' : 'bg-black/50 backdrop-blur-md'}`}>
                    <Heart size={22} className={isLiked ? 'fill-white' : ''} />
                  </div>
                  <span className="text-xs font-semibold">{reel.likesCount || 0}</span>
                </button>

                <button
                  onClick={() => openComments(reel)}
                  className="flex flex-col items-center gap-1 text-white"
                >
                  <div className="p-2 rounded-full bg-black/50 backdrop-blur-md">
                    <MessageCircle size={22} />
                  </div>
                  <span className="text-xs font-semibold">{reel.commentsCount || 0}</span>
                </button>

                <button
                  onClick={() => handleShare(reel)}
                  className="flex flex-col items-center gap-1 text-white"
                >
                  <div className="p-2 rounded-full bg-black/50 backdrop-blur-md">
                    <Share2 size={22} />
                  </div>
                  <span className="text-xs font-semibold">Share</span>
                </button>

                <button
                  onClick={() => handleSave(reel)}
                  className="flex flex-col items-center gap-1 text-white"
                >
                  <div className={`p-2 rounded-full ${isSaved ? 'bg-brand-green' : 'bg-black/50 backdrop-blur-md'}`}>
                    <Bookmark size={22} className={isSaved ? 'fill-white' : ''} />
                  </div>
                  <span className="text-xs font-semibold">Save</span>
                </button>
              </div>

              <div className="absolute bottom-6 left-4 right-20 z-20 text-white">
                <Link to={`/profile/${reel.creatorId || reel.authorId}`} className="flex items-center gap-2 mb-2">
                  <img
                    src={creatorAvatar || `https://ui-avatars.com/api/?name=${creatorName}`}
                    alt={creatorName}
                    className="w-10 h-10 rounded-full object-cover border-2 border-white"
                  />
                  <div>
                    <p className="font-bold text-sm">{creatorName}</p>
                    <p className="text-xs opacity-80">@{creatorUsername || 'user'}</p>
                  </div>
                </Link>

                {reel.caption && (
                  <p className="text-sm mb-1 line-clamp-2">{reel.caption}</p>
                )}

                {reel.hashtags?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {reel.hashtags.map((tag, idx) => (
                      <span key={idx} className="text-xs font-semibold text-blue-300">#{tag}</span>
                    ))}
                  </div>
                )}

                {reel.location && (
                  <p className="text-xs flex items-center gap-1 opacity-80">
                    <MapPin size={12} /> {reel.location}
                  </p>
                )}

                <p className="text-xs flex items-center gap-1 opacity-60 mt-1">
                  <Eye size={12} /> {reel.viewsCount || 0} views
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">নতুন রিল আপলোড</h2>
              <button
                onClick={() => setShowUpload(false)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">ভিডিও *</label>
                <div className="mt-1 relative h-48 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center">
                  {uploadData.video ? (
                    <>
                      <video src={uploadData.video} className="w-full h-full object-cover" controls />
                      <button
                        onClick={() => setUploadData(prev => ({ ...prev, video: null }))}
                        className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full"
                      >
                        <X size={16} />
                      </button>
                    </>
                  ) : (
                    <div className="text-center text-gray-400">
                      {uploading ? (
                        <>
                          <Loader2 className="animate-spin mx-auto mb-2" size={32} />
                          <p className="text-sm">{uploadProgress}% আপলোড হচ্ছে...</p>
                        </>
                      ) : (
                        <>
                          <Upload size={32} className="mx-auto mb-2" />
                          <p className="text-sm">ভিডিও সিলেক্ট করুন</p>
                          <p className="text-xs mt-1">সর্বোচ্চ ১০০ MB</p>
                        </>
                      )}
                    </div>
                  )}
                  {!uploading && !uploadData.video && (
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">ক্যাপশন</label>
                <textarea
                  value={uploadData.caption}
                  onChange={(e) => setUploadData(prev => ({ ...prev, caption: e.target.value }))}
                  rows={3}
                  placeholder="আপনার ভিডিওর বর্ণনা লিখুন..."
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">হ্যাশট্যাগ (কমা দিয়ে আলাদা করুন)</label>
                <input
                  type="text"
                  value={uploadData.hashtags}
                  onChange={(e) => setUploadData(prev => ({ ...prev, hashtags: e.target.value }))}
                  placeholder="Sajek, Travel, Bangladesh"
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">লোকেশন</label>
                <input
                  type="text"
                  value={uploadData.location}
                  onChange={(e) => setUploadData(prev => ({ ...prev, location: e.target.value }))}
                  placeholder="Sajek Valley, Rangamati"
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                />
              </div>

              <button
                onClick={handlePublishReel}
                disabled={uploading || !uploadData.video}
                className="w-full bg-brand-green text-white py-3 rounded-xl font-bold hover:bg-green-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {uploading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                পাবলিশ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comments Modal */}
      {showComments && currentReel && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end md:items-center justify-center" onClick={() => setShowComments(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-t-2xl md:rounded-2xl w-full md:max-w-lg max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            
            <div className="flex justify-between items-center p-4 border-b dark:border-gray-800">
              <h3 className="font-bold text-gray-800 dark:text-white">
                কমেন্ট ({currentReel.commentsCount || 0})
              </h3>
              <button onClick={() => setShowComments(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {commentsLoading ? (
                <div className="flex justify-center py-6">
                  <Loader2 className="animate-spin text-brand-green" size={24} />
                </div>
              ) : comments.length === 0 ? (
                <p className="text-center text-gray-500 text-sm py-6">কোনো কমেন্ট নেই। প্রথম কমেন্ট করুন!</p>
              ) : (
                comments.map(comment => (
                  <div key={comment.id} className="flex gap-3">
                    <img
                      src={comment.authorAvatar || `https://ui-avatars.com/api/?name=${comment.authorName}`}
                      alt={comment.authorName}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm text-gray-800 dark:text-white">{comment.authorName}</p>
                        {(comment.authorId === user?.uid || currentReel.creatorId === user?.uid) && (
                          <button onClick={() => handleDeleteComment(comment.id)} className="text-red-400 hover:text-red-600">
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-300">{comment.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {user && (
              <form onSubmit={handleComment} className="p-3 border-t dark:border-gray-800 flex gap-2">
                <img
                  src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name}`}
                  className="w-8 h-8 rounded-full object-cover"
                  alt=""
                />
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="কমেন্ট লিখুন..."
                  className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full px-4 py-2 text-sm outline-none dark:text-white"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="bg-brand-green text-white p-2 rounded-full disabled:opacity-50"
                >
                  <Send size={16} />
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}