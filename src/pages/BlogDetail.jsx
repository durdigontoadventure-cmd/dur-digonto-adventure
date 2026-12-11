import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Heart, MessageCircle, Calendar, Eye, 
  Loader2, Share2, Tag, Send, Trash2, MapPin, 
  DollarSign, Clock, Route, AlertCircle, RefreshCw,
  Bookmark, ChevronUp, X
} from 'lucide-react';
import { 
  doc, getDoc, updateDoc, arrayUnion, arrayRemove, increment,
  collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { timeAgo } from '../lib/dateUtils';
import toast from 'react-hot-toast';

export default function BlogDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  
  const [blog, setBlog] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [likePending, setLikePending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // ✅ View Counter Track (একবার ভিউ হয়ে গেলে আর বাড়বে না)
  const viewTracked = useRef(false);

  useEffect(() => {
    const fetchBlog = async () => {
      try {
        const docRef = doc(db, 'blogs', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          setBlog({ id: docSnap.id, ...data });
          
          // ✅ Session Storage চেক করে ভিউ বাড়ানো
          if (!viewTracked.current) {
            const viewKey = `viewed_blog_${id}`;
            if (!sessionStorage.getItem(viewKey)) {
              await updateDoc(docRef, { views: increment(1) });
              sessionStorage.setItem(viewKey, 'true');
              setBlog(prev => ({ ...prev, views: (prev.views || 0) + 1 }));
            }
            viewTracked.current = true;
          }
        } else {
          setError('ব্লগটি খুঁজে পাওয়া যায়নি।');
        }
      } catch (err) {
        console.error(err);
        setError('ব্লগটি লোড করতে সমস্যা হয়েছে। ইন্টারনেট চেক করুন।');
      } finally {
        setLoading(false);
      }
    };
    fetchBlog();

    // ✅ Optimized Comment Fetch (শুধু এই ব্লগের কমেন্ট)
    const q = query(
      collection(db, 'blogComments'),
      where('blogId', '==', id),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(q, (snap) => {
      setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setCommentsLoading(false);
    }, (err) => {
      console.error("Comment Error:", err);
      setCommentsLoading(false);
    });

    // Scroll to top button listener
    const handleScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener('scroll', handleScroll);

    window.scrollTo(0, 0);
    return () => {
      unsub();
      window.removeEventListener('scroll', handleScroll);
    };
  }, [id]);

  // ✅ Like Logic with Pending State (Race Condition Fix)
  const handleLike = async () => {
    if (!user) return toast.error('লাইক করতে লগইন করুন!');
    if (likePending) return;

    setLikePending(true);
    const docRef = doc(db, 'blogs', id);
    const isLiked = blog.likes?.includes(user.uid);

    try {
      if (isLiked) {
        await updateDoc(docRef, { likes: arrayRemove(user.uid), likesCount: increment(-1) });
        setBlog(prev => ({ ...prev, likes: prev.likes.filter(uid => uid !== user.uid), likesCount: Math.max((prev.likesCount || 1) - 1, 0) }));
      } else {
        await updateDoc(docRef, { likes: arrayUnion(user.uid), likesCount: increment(1) });
        setBlog(prev => ({ ...prev, likes: [...(prev.likes || []), user.uid], likesCount: (prev.likesCount || 0) + 1 }));
      }
    } catch (err) {
      toast.error('লাইক করতে সমস্যা হয়েছে');
    } finally {
      setLikePending(false);
    }
  };

  // ✅ Save/Bookmark Logic
  const handleSave = async () => {
    if (!user) return toast.error('সেভ করতে লগইন করুন!');
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        savedPosts: saved ? arrayRemove(id) : arrayUnion(id)
      });
      setSaved(!saved);
      toast.success(saved ? 'সেভ থেকে সরানো হয়েছে' : 'সেভ করা হয়েছে');
    } catch (err) {
      toast.error('সেভ করতে সমস্যা হয়েছে');
    }
  };

  // ✅ Share Logic with Error Handling
  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: blog.title, url });
      } catch (e) {
        console.log('Share cancelled');
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        toast.success('লিংক কপি হয়েছে!');
      } catch (err) {
        toast.error('লিংক কপি করা যায়নি');
      }
    }
  };

  // ✅ Comment Add with Local State Sync
  const handleComment = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('কমেন্ট করতে লগইন করুন!');
    if (!commentText.trim()) return;
    if (commentText.length > 500) return toast.error('কমেন্ট ৫০০ অক্ষরের কম হতে হবে');

    setSubmitting(true);
    try {
      const newCommentData = {
        blogId: id,
        authorId: user.uid,
        authorName: profile?.name || 'User',
        authorAvatar: profile?.avatar || '',
        text: commentText.trim(),
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, 'blogComments'), newCommentData);
      await updateDoc(doc(db, 'blogs', id), { commentCount: increment(1) });
      
      setBlog(prev => ({ ...prev, commentCount: (prev.commentCount || 0) + 1 }));
      setCommentText('');
      toast.success('কমেন্ট যোগ হয়েছে!');
    } catch (err) {
      toast.error('কমেন্ট করতে সমস্যা হয়েছে');
    } finally {
      setSubmitting(false);
    }
  };

  // ✅ Comment Delete with Count Sync
  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('আপনি কি কমেন্টটি ডিলিট করতে চান?')) return;
    try {
      await deleteDoc(doc(db, 'blogComments', commentId));
      await updateDoc(doc(db, 'blogs', id), { commentCount: increment(-1) });
      
      setBlog(prev => ({ ...prev, commentCount: Math.max((prev.commentCount || 1) - 1, 0) }));
      toast.success('কমেন্ট ডিলিট হয়েছে');
    } catch (err) {
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ Advanced YouTube Parser (Shorts, Live, Embed supported)
  const getYouTubeEmbedUrl = (url) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|live\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}?rel=0` : null;
  };

  if (loading) return <div className="flex justify-center items-center min-h-screen"><Loader2 className="animate-spin text-brand-green" size={40} /></div>;

  // ✅ Error State UI
  if (error) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy flex flex-col items-center justify-center p-4">
        <AlertCircle size={60} className="text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">ওহ! কিছু সমস্যা হয়েছে</h2>
        <p className="text-gray-500 mb-6 text-center">{error}</p>
        <div className="flex gap-3">
          <button onClick={() => navigate('/blog')} className="btn-outline px-6">ব্লগে ফিরে যান</button>
          <button onClick={() => window.location.reload()} className="btn-primary flex items-center gap-2 px-6">
            <RefreshCw size={16} /> আবার চেষ্টা করুন
          </button>
        </div>
      </div>
    );
  }

  if (!blog) return null;

  const isLiked = blog.likes?.includes(user?.uid);
  const isAuthor = blog.authorId === user?.uid;
  const embedUrl = getYouTubeEmbedUrl(blog.youtubeUrl);

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-20 font-sans relative">
      <div className="max-w-4xl mx-auto px-4">
        
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-green mb-4 mt-4 font-medium transition">
          <ArrowLeft size={16} /> ব্লগে ফিরে যান
        </button>

        <article className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800">
          
          <div className="relative h-64 md:h-[450px] bg-gray-200">
            <img src={blog.coverImage || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} alt={blog.title} className="w-full h-full object-cover" loading="lazy" />
            <div className="absolute top-4 left-4 bg-brand-green text-white px-3 py-1.5 rounded-lg text-xs font-bold uppercase shadow-sm">
              {blog.category}
            </div>
          </div>

          <div className="p-6 md:p-10">
            <h1 className="text-3xl md:text-5xl font-extrabold text-gray-800 dark:text-white mb-6 leading-tight">{blog.title}</h1>
            
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-gray-100 dark:border-gray-800 mb-8">
              <Link to={`/profile/${blog.authorId}`} className="flex items-center gap-3 group">
                <img src={blog.authorAvatar || `https://ui-avatars.com/api/?name=${blog.authorName}`} alt="" className="w-12 h-12 rounded-full object-cover border-2 border-brand-green group-hover:opacity-90 transition" />
                <div>
                  <p className="font-bold text-gray-800 dark:text-white group-hover:text-brand-green transition">{blog.authorName}</p>
                  <p className="text-xs text-gray-500 flex items-center gap-3 mt-0.5">
                    <span className="flex items-center gap-1"><Calendar size={12}/> {timeAgo(blog.createdAt)}</span>
                    <span className="flex items-center gap-1"><Eye size={12}/> {blog.views || 0} views</span>
                    <span className="flex items-center gap-1"><Clock size={12}/> {blog.readingTime || 1} min read</span>
                  </p>
                </div>
              </Link>
              
              <div className="flex gap-2">
                <button onClick={handleSave} className={`p-2.5 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition ${saved ? 'text-brand-green' : 'text-gray-600 dark:text-gray-400'}`} title="Save">
                  <Bookmark size={18} className={saved ? 'fill-brand-green' : ''} />
                </button>
                <button onClick={handleShare} className="p-2.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition" title="Share">
                  <Share2 size={18} />
                </button>
                <button onClick={handleLike} disabled={likePending} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg font-bold text-sm transition ${isLiked ? 'bg-red-50 text-red-500 dark:bg-red-500/10' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'} ${likePending ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <Heart size={18} className={isLiked ? 'fill-red-500' : ''} /> {blog.likesCount || 0}
                </button>
              </div>
            </div>

            {(blog.district || blog.estimatedCost || blog.tripDate) && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                {blog.district && (
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <MapPin size={16} className="text-brand-green shrink-0"/> 
                    <div><p className="text-[10px] text-gray-500 uppercase font-bold">জেলা</p><p className="font-semibold">{blog.district}</p></div>
                  </div>
                )}
                {blog.estimatedCost > 0 && (
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <DollarSign size={16} className="text-brand-green shrink-0"/> 
                    <div><p className="text-[10px] text-gray-500 uppercase font-bold">খরচ</p><p className="font-semibold">৳ {blog.estimatedCost}</p></div>
                  </div>
                )}
                {blog.tripDate && (
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <Calendar size={16} className="text-brand-green shrink-0"/> 
                    <div><p className="text-[10px] text-gray-500 uppercase font-bold">তারিখ</p><p className="font-semibold">{blog.tripDate}</p></div>
                  </div>
                )}
              </div>
            )}

            {blog.route && (
              <div className="mb-8 flex items-start gap-2 bg-brand-green/5 dark:bg-brand-green/10 p-4 rounded-xl text-sm border border-brand-green/20">
                <Route size={18} className="text-brand-green shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] text-gray-500 uppercase font-bold mb-0.5">রুট</p>
                  <p className="font-medium text-gray-800 dark:text-gray-200">{blog.route}</p>
                </div>
              </div>
            )}

            <div className="prose dark:prose-invert max-w-none mb-8">
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap text-base md:text-lg">{blog.content}</p>
            </div>

            {blog.videoUrl && (
              <div className="mb-8 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 bg-black">
                <video src={blog.videoUrl} controls className="w-full max-h-[500px] object-contain" />
              </div>
            )}

            {embedUrl && (
              <div className="mb-8 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 aspect-video relative">
                <iframe 
                  src={embedUrl} 
                  title="YouTube video player" 
                  frameBorder="0" 
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                  allowFullScreen
                  className="absolute inset-0 w-full h-full"
                ></iframe>
              </div>
            )}

            {blog.imageUrls && blog.imageUrls.length > 0 && (
              <div className="mb-8">
                <h3 className="font-bold text-lg text-gray-800 dark:text-white mb-3">গ্যালারি</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {blog.imageUrls.map((img, i) => (
                    <img key={i} src={img} alt={`Gallery ${i}`} className="w-full h-40 md:h-48 object-cover rounded-xl shadow-sm hover:opacity-90 transition cursor-pointer" loading="lazy" />
                  ))}
                </div>
              </div>
            )}

            {blog.tags?.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-6 border-t border-gray-100 dark:border-gray-800">
                {blog.tags.map((tag, i) => (
                  <span key={i} className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-3 py-1.5 rounded-full font-medium flex items-center gap-1">
                    <Tag size={10}/> {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </article>

        {/* Comments Section */}
        <div className="mt-8 bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6 md:p-8">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-2">
            <MessageCircle size={22} className="text-brand-green"/> কমেন্ট ({blog.commentCount || 0})
          </h2>

          <form onSubmit={handleComment} className="mb-8">
            <div className="flex gap-3">
              <img src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name || 'U'}`} alt="" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
              <div className="flex-1 relative">
                <input 
                  type="text" 
                  value={commentText} 
                  onChange={(e) => setCommentText(e.target.value)} 
                  placeholder="একটি কমেন্ট লিখুন..." 
                  maxLength={500}
                  className="w-full pl-4 pr-12 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green text-sm dark:text-white" 
                />
                <button type="submit" disabled={submitting || !commentText.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 bg-brand-green text-white p-2 rounded-lg hover:bg-green-800 transition disabled:opacity-50">
                  <Send size={16} />
                </button>
              </div>
            </div>
          </form>

          <div className="space-y-4">
            {commentsLoading ? (
              <p className="text-center text-gray-500 text-sm py-4 flex items-center justify-center gap-2">
                <Loader2 size={16} className="animate-spin"/> কমেন্ট লোড হচ্ছে...
              </p>
            ) : comments.length === 0 ? (
              <p className="text-center text-gray-500 text-sm py-4">কোনো কমেন্ট নেই। প্রথম কমেন্ট করুন!</p>
            ) : (
              comments.map(c => (
                <div key={c.id} className="flex gap-3">
                  <img src={c.authorAvatar || `https://ui-avatars.com/api/?name=${c.authorName}`} alt="" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
                  <div className="flex-1">
                    <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl">
                      <div className="flex justify-between items-start mb-1">
                        <p className="font-bold text-sm text-gray-800 dark:text-white">{c.authorName}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-gray-500">{timeAgo(c.createdAt)}</span>
                          {(c.authorId === user?.uid || isAuthor) && (
                            <button onClick={() => handleDeleteComment(c.id)} className="text-red-400 hover:text-red-600 p-1">
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{c.text}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* ✅ Scroll to Top Button */}
      {showScrollTop && (
        <button 
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 p-3 bg-brand-green text-white rounded-full shadow-lg hover:bg-green-700 transition z-50 animate-fade-in"
        >
          <ChevronUp size={24} />
        </button>
      )}
    </div>
  );
}