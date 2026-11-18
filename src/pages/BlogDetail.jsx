import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Heart, MessageCircle, Calendar, Eye, 
  Loader2, Share2, Tag, Send, Trash2, MapPin, 
  DollarSign, ShieldAlert, PlayCircle
} from 'lucide-react';
import { 
  doc, getDoc, updateDoc, arrayUnion, arrayRemove, increment,
  collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc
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
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchBlog = async () => {
      try {
        const docRef = doc(db, 'blogs', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setBlog({ id: docSnap.id, ...docSnap.data() });
          await updateDoc(docRef, { views: increment(1) });
        } else {
          toast.error('Blog not found!');
          navigate('/blog');
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchBlog();

    const commentsRef = query(collection(db, 'blogComments'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(commentsRef, (snap) => {
      setComments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })).filter(c => c.blogId === id));
    });

    window.scrollTo(0, 0);
    return () => unsub();
  }, [id, navigate]);

  const handleLike = async () => {
    if (!user) return toast.error('Please login to like!');
    const docRef = doc(db, 'blogs', id);
    const isLiked = blog.likes?.includes(user.uid);

    try {
      if (isLiked) {
        await updateDoc(docRef, { likes: arrayRemove(user.uid), likesCount: increment(-1) });
      } else {
        await updateDoc(docRef, { likes: arrayUnion(user.uid), likesCount: increment(1) });
      }
    } catch (error) {
      toast.error('Action failed');
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Link copied!');
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('Please login to comment!');
    if (!commentText.trim()) return;

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'blogComments'), {
        blogId: id,
        authorId: user.uid,
        authorName: profile?.name || 'User',
        authorAvatar: profile?.avatar || '',
        text: commentText.trim(),
        createdAt: serverTimestamp()
      });
      await updateDoc(doc(db, 'blogs', id), { commentCount: increment(1) });
      toast.success('Comment added!');
      setCommentText('');
    } catch (error) {
      toast.error('Failed to comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await deleteDoc(doc(db, 'blogComments', commentId));
      await updateDoc(doc(db, 'blogs', id), { commentCount: increment(-1) });
      toast.success('Comment deleted');
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  // YouTube ভিডিও আইডি বের করার ফাংশন
  const getYouTubeEmbedUrl = (url) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
  };

  if (loading) return <div className="flex justify-center items-center min-h-screen"><Loader2 className="animate-spin text-brand-green" size={40} /></div>;
  if (!blog) return null;

  const isLiked = blog.likes?.includes(user?.uid);
  const isAuthor = blog.authorId === user?.uid;
  const embedUrl = getYouTubeEmbedUrl(blog.youtubeUrl);

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-20 font-sans">
      
      <div className="max-w-4xl mx-auto px-4">
        
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-green mb-4 mt-4">
          <ArrowLeft size={16} /> Back to Blogs
        </button>

        <article className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800">
          
          {/* Cover */}
          <div className="relative h-64 md:h-[450px] bg-gray-200">
            <img src={blog.coverImage || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} alt={blog.title} className="w-full h-full object-cover" />
            <div className="absolute top-4 left-4 bg-brand-green text-white px-3 py-1.5 rounded-lg text-xs font-bold uppercase">{blog.category}</div>
          </div>

          {/* Content */}
          <div className="p-6 md:p-10">
            
            <h1 className="text-3xl md:text-5xl font-extrabold text-gray-800 dark:text-white mb-6 leading-tight">{blog.title}</h1>
            
            {/* Author & Meta */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-gray-100 dark:border-gray-800 mb-8">
              <Link to={`/profile/${blog.authorUsername || blog.authorId}`} className="flex items-center gap-3">
                <img src={blog.authorAvatar || `https://ui-avatars.com/api/?name=${blog.authorName}`} alt="" className="w-12 h-12 rounded-full object-cover border-2 border-brand-green" />
                <div>
                  <p className="font-bold text-gray-800 dark:text-white">{blog.authorName}</p>
                  <p className="text-xs text-gray-500 flex items-center gap-3 mt-0.5">
                    <span className="flex items-center gap-1"><Calendar size={12}/> {timeAgo(blog.createdAt)}</span>
                    <span className="flex items-center gap-1"><Eye size={12}/> {blog.views || 0} views</span>
                  </p>
                </div>
              </Link>
              
              <div className="flex gap-2">
                <button onClick={handleShare} className="p-2.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 transition" title="Share">
                  <Share2 size={18} />
                </button>
                <button onClick={handleLike} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg font-bold text-sm transition ${isLiked ? 'bg-red-50 text-red-500' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200'}`}>
                  <Heart size={18} className={isLiked ? 'fill-red-500' : ''} /> {blog.likesCount || 0}
                </button>
              </div>
            </div>

            {/* Travel Info Badges */}
            {(blog.destination || blog.budget || blog.difficulty) && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                {blog.destination && (
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <MapPin size={16} className="text-brand-green shrink-0"/> 
                    <div><p className="text-[10px] text-gray-500 uppercase font-bold">Destination</p><p className="font-semibold">{blog.destination}</p></div>
                  </div>
                )}
                {blog.budget && (
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <DollarSign size={16} className="text-brand-green shrink-0"/> 
                    <div><p className="text-[10px] text-gray-500 uppercase font-bold">Budget</p><p className="font-semibold">৳ {blog.budget}</p></div>
                  </div>
                )}
                {blog.bestTime && (
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <Calendar size={16} className="text-brand-green shrink-0"/> 
                    <div><p className="text-[10px] text-gray-500 uppercase font-bold">Best Time</p><p className="font-semibold">{blog.bestTime}</p></div>
                  </div>
                )}
                {blog.difficulty && (
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <ShieldAlert size={16} className="text-brand-green shrink-0"/> 
                    <div><p className="text-[10px] text-gray-500 uppercase font-bold">Difficulty</p><p className="font-semibold">{blog.difficulty}</p></div>
                  </div>
                )}
              </div>
            )}

            {/* Blog Content */}
            <div className="prose dark:prose-invert max-w-none mb-8">
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap text-base md:text-lg">{blog.content}</p>
            </div>

            {/* Video (File Upload) */}
            {blog.videoUrl && (
              <div className="mb-8 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 bg-black">
                <video src={blog.videoUrl} controls className="w-full max-h-[500px] object-contain" />
              </div>
            )}

            {/* YouTube Video Embed */}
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

            {/* Gallery Images */}
            {blog.galleryImages && blog.galleryImages.length > 0 && (
              <div className="mb-8">
                <h3 className="font-bold text-lg text-gray-800 dark:text-white mb-3">Photo Gallery</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {blog.galleryImages.map((img, i) => (
                    <img key={i} src={img} alt={`Gallery ${i}`} className="w-full h-40 object-cover rounded-xl shadow-sm hover:opacity-90 transition cursor-pointer" />
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            {blog.tags?.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-6 border-t border-gray-100 dark:border-gray-800">
                {blog.tags.map((tag, i) => (
                  <span key={i} className="text-xs bg-brand-green/10 text-brand-green px-3 py-1.5 rounded-full font-semibold flex items-center gap-1">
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
            <MessageCircle size={22} className="text-brand-green"/> Comments ({blog.commentCount || 0})
          </h2>

          {/* Comment Form */}
          <form onSubmit={handleComment} className="mb-8">
            <div className="flex gap-3">
              <img src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name || 'U'}`} alt="" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
              <div className="flex-1 relative">
                <input 
                  type="text" 
                  value={commentText} 
                  onChange={(e) => setCommentText(e.target.value)} 
                  placeholder="Write a comment..." 
                  className="w-full pl-4 pr-12 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green text-sm dark:text-white" 
                />
                <button type="submit" disabled={submitting || !commentText.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 bg-brand-green text-white p-2 rounded-lg hover:bg-green-800 transition disabled:opacity-50">
                  <Send size={16} />
                </button>
              </div>
            </div>
          </form>

          {/* Comment List */}
          <div className="space-y-4">
            {comments.length === 0 ? (
              <p className="text-center text-gray-500 text-sm py-4">No comments yet. Be the first!</p>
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
                            <button onClick={() => handleDeleteComment(c.id)} className="text-red-400 hover:text-red-600">
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{c.text}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}