import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  collection, query, where, onSnapshot, limit, 
  getDocs, startAfter, orderBy, deleteDoc, doc 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { 
  PlusCircle, Search, BookOpen, Clock, Eye, LayoutGrid, 
  List, TrendingUp, AlertCircle, RefreshCw, Edit, Trash2, X 
} from 'lucide-react';
import { timeAgo } from '../lib/dateUtils';
import { BLOG_CATEGORIES, truncate } from '../lib/blogUtils';
import BlogComposer from '../components/BlogComposer';
import SkeletonCard from '../components/SkeletonCard';
import toast from 'react-hot-toast';

const PAGE_SIZE = 9; // একবারে ৯টি পোস্ট লোড হবে

export default function Blog() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showComposer, setShowComposer] = useState(false);
  
  // Search & Filter State
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const [viewMode, setViewMode] = useState('grid');

  // Pagination State
  const [lastDoc, setLastDoc] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // ✅ Search Debounce (টাইপ করার সময় বারবার সার্চ হবে না)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  // ✅ Data Fetch Function
  const fetchBlogs = async (isLoadMore = false) => {
    try {
      if (isLoadMore) setLoadingMore(true);
      else setLoading(true);

      let q = query(
        collection(db, 'blogs'),
        where('status', '==', 'published'),
        orderBy('createdAt', 'desc'),
        limit(PAGE_SIZE)
      );

      // Pagination Logic
      if (isLoadMore && lastDoc) {
        q = query(q, startAfter(lastDoc));
      }

      const snap = await getDocs(q);
      const newBlogs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      
      if (isLoadMore) {
        setBlogs(prev => [...prev, ...newBlogs]);
      } else {
        setBlogs(newBlogs);
      }

      setLastDoc(snap.docs[snap.docs.length - 1]);
      setHasMore(snap.docs.length === PAGE_SIZE);
      setError(null);
    } catch (err) {
      console.error(err);
      setError(err.message || 'ডাটা লোড করতে সমস্যা হয়েছে। ইন্টারনেট চেক করুন।');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // Initial Load
  useEffect(() => {
    fetchBlogs(false);
  }, []);

  // ✅ Delete Blog Function
  const handleDelete = async (e, blogId) => {
    e.preventDefault(); // Link-এ ক্লিক হওয়া আটকাতে
    if (!window.confirm('আপনি কি এই পোস্টটি ডিলিট করতে চান?')) return;
    
    try {
      await deleteDoc(doc(db, 'blogs', blogId));
      setBlogs(prev => prev.filter(b => b.id !== blogId));
      toast.success('পোস্ট ডিলিট হয়েছে');
    } catch (err) {
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ Search & Filter Logic (Author Name এবং Tags সহ)
  let filtered = blogs.filter(b => {
    const s = debouncedSearch.toLowerCase();
    const matchSearch = 
      b.title?.toLowerCase().includes(s) ||
      b.content?.toLowerCase().includes(s) ||
      b.district?.toLowerCase().includes(s) ||
      b.authorName?.toLowerCase().includes(s) || // ✅ Author search
      b.category?.toLowerCase().includes(s) ||   // ✅ Category search
      (Array.isArray(b.tags) && b.tags.some(t => t.toLowerCase().includes(s))); // ✅ Array check

    const matchCat = activeCategory === 'all' || b.category === activeCategory;
    return matchSearch && matchCat;
  });

  if (sortBy === 'popular') {
    filtered.sort((a, b) => (b.views || 0) - (a.views || 0));
  }

  // ✅ Featured Logic (List View তে Featured পোস্ট আলাদা হবে না)
  const featured = (activeCategory === 'all' && !debouncedSearch && viewMode === 'grid') 
    ? filtered.find(b => b.featured) || filtered[0] 
    : null;

  const displayBlogs = filtered.filter(b => {
    if (featured && viewMode === 'grid' && activeCategory === 'all' && !debouncedSearch) {
      return b.id !== featured.id;
    }
    return true;
  });

  // ✅ Trending Tags Filter (লিংক বাদ দেওয়া)
  const allTags = [...new Set(blogs.flatMap(b => b.tags || []))]
    .filter(tag => tag && !tag.startsWith('http') && tag.length < 20)
    .slice(0, 8);

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-6 pb-20 pt-20">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">Travel Blog</h1>
          <p className="text-sm text-brand-stone">ভ্রমণ গাইড, গল্প ও টিপস</p>
        </div>
        {user && (
          <button onClick={() => setShowComposer(true)} className="btn-primary flex items-center gap-1.5 text-sm px-4 py-2">
            <PlusCircle size={16} /> নতুন পোস্ট
          </button>
        )}
      </div>

      {/* Filters & Search */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-stone" size={16} />
            <input
              type="text"
              placeholder="শিরোনাম, লেখক, জেলা বা ট্যাগ..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10 pr-10 w-full"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500">
                <X size={16} />
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input w-auto">
              <option value="latest">সর্বশেষ</option>
              <option value="popular">জনপ্রিয়</option>
            </select>
            
            <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
              <button onClick={() => setViewMode('grid')} className={`p-2 rounded-lg transition ${viewMode === 'grid' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}>
                <LayoutGrid size={18} />
              </button>
              <button onClick={() => setViewMode('list')} className={`p-2 rounded-lg transition ${viewMode === 'list' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}>
                <List size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
          <button onClick={() => setActiveCategory('all')} className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-semibold transition ${activeCategory === 'all' ? 'bg-brand-green text-white' : 'border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300'}`}>
            সব
          </button>
          {BLOG_CATEGORIES.map(c => (
            <button key={c.id} onClick={() => setActiveCategory(c.id)} className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-semibold transition ${activeCategory === c.id ? 'bg-brand-green text-white' : 'border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300'}`}>
              {c.icon} {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Trending Tags */}
      {allTags.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-bold text-brand-charcoal dark:text-white flex items-center gap-1"><TrendingUp size={16} className="text-brand-orange"/> ট্রেন্ডিং:</span>
          {allTags.map(tag => (
            <button key={tag} onClick={() => setSearch(tag)} className="text-xs bg-brand-green/10 text-brand-green px-3 py-1 rounded-full hover:bg-brand-green/20 transition">
              #{tag}
            </button>
          ))}
        </div>
      )}

      {/* ✅ Error State with Retry Button */}
      {error && !loading ? (
        <div className="card p-10 text-center flex flex-col items-center justify-center">
          <AlertCircle size={48} className="text-red-500 mb-4" />
          <h3 className="text-lg font-bold text-brand-charcoal dark:text-white mb-2">ডাটা লোড করতে সমস্যা হয়েছে</h3>
          <p className="text-sm text-brand-stone mb-4">{error}</p>
          <button onClick={() => fetchBlogs(false)} className="btn-primary flex items-center gap-2">
            <RefreshCw size={16} /> আবার চেষ্টা করুন
          </button>
        </div>
      ) : loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <>
          {/* Featured Blog */}
          {featured && (
            <div className="relative group">
              <Link to={`/blog/${featured.id}`} className="card overflow-hidden grid md:grid-cols-2 hover:shadow-lg transition animate-fade-in">
                <div className="aspect-video md:aspect-auto overflow-hidden">
                  <img src={featured.coverImage || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800'} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" alt={featured.title} />
                </div>
                <div className="p-6 flex flex-col justify-center">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="bg-brand-orange text-white text-xs px-2 py-1 rounded font-bold">⭐ Featured</span>
                    <span className="text-xs text-brand-stone">{BLOG_CATEGORIES.find(c => c.id === featured.category)?.name}</span>
                  </div>
                  <h2 className="text-2xl font-bold text-brand-charcoal dark:text-white mb-2">{featured.title}</h2>
                  <p className="text-sm text-brand-stone line-clamp-3">{truncate(featured.content, 200)}</p>
                  <div className="flex items-center gap-3 mt-4 text-xs text-brand-stone">
                    <img src={featured.authorAvatar || `https://ui-avatars.com/api/?name=${featured.authorName}`} className="w-6 h-6 rounded-full" alt="" />
                    <span>{featured.authorName}</span>
                    <span>• {timeAgo(featured.createdAt)}</span>
                  </div>
                </div>
              </Link>
            </div>
          )}

          {/* Blog Grid/List */}
          {displayBlogs.length > 0 ? (
            <div className={viewMode === 'grid' ? "grid sm:grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-4"}>
              {displayBlogs.map((blog) => (
                <div key={blog.id} className="relative group">
                  <Link to={`/blog/${blog.id}`} className={`card overflow-hidden animate-fade-in hover:shadow-md transition ${viewMode === 'list' ? 'flex flex-row' : ''}`}>
                    <div className={`overflow-hidden ${viewMode === 'list' ? 'w-1/3 aspect-auto' : 'aspect-video'}`}>
                      <img 
                        src={blog.coverImage || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800'} 
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500" 
                        alt={blog.title} 
                        loading="lazy"
                      />
                    </div>
                    <div className={`p-4 ${viewMode === 'list' ? 'w-2/3 flex flex-col justify-center' : ''}`}>
                      <span className="text-xs text-brand-green font-semibold">{BLOG_CATEGORIES.find(c => c.id === blog.category)?.name}</span>
                      <h3 className="font-bold text-brand-charcoal dark:text-white mt-1 line-clamp-2 leading-tight">{blog.title}</h3>
                      <p className="text-xs text-brand-stone mt-2 line-clamp-2">{truncate(blog.excerpt || blog.content, 100)}</p>
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-brand-cloud dark:border-gray-800 text-xs text-brand-stone">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1"><Clock size={12} /> {blog.readingTime || 1} min</span>
                          <span className="flex items-center gap-1"><Eye size={12} /> {blog.views || 0}</span>
                        </div>
                        <span className="font-medium text-brand-charcoal dark:text-gray-300">{blog.authorName}</span>
                      </div>
                    </div>
                  </Link>

                  {/* ✅ Owner Actions (Edit/Delete) */}
                  {user && (user.uid === blog.authorId) && (
                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button 
                        onClick={(e) => { e.preventDefault(); navigate(`/blog/edit/${blog.id}`); }}
                        className="p-1.5 bg-white/90 dark:bg-gray-800/90 text-blue-500 rounded-full hover:bg-blue-50 dark:hover:bg-blue-900/30 shadow-sm"
                        title="Edit"
                      >
                        <Edit size={14} />
                      </button>
                      <button 
                        onClick={(e) => handleDelete(e, blog.id)}
                        className="p-1.5 bg-white/90 dark:bg-gray-800/90 text-red-500 rounded-full hover:bg-red-50 dark:hover:bg-red-900/30 shadow-sm"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="card p-10 text-center text-brand-stone">
              <BookOpen size={48} className="mx-auto mb-4 opacity-30" />
              <p>কোনো ব্লগ পোস্ট পাওয়া যায়নি।</p>
              {(search || activeCategory !== 'all') && (
                <button onClick={() => { setSearch(''); setActiveCategory('all'); }} className="mt-4 text-brand-green font-semibold hover:underline">
                  ফিল্টার রিসেট করুন
                </button>
              )}
            </div>
          )}

          {/* ✅ Load More Button (Pagination) */}
          {hasMore && !debouncedSearch && activeCategory === 'all' && (
            <div className="flex justify-center mt-6">
              <button 
                onClick={() => fetchBlogs(true)} 
                disabled={loadingMore}
                className="btn-outline flex items-center gap-2 px-6 py-2.5"
              >
                {loadingMore && <RefreshCw className="animate-spin" size={16} />}
                {loadingMore ? 'লোড হচ্ছে...' : 'আরও পোস্ট দেখুন'}
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal */}
      {showComposer && <BlogComposer onClose={() => { setShowComposer(false); fetchBlogs(false); }} />}
    </div>
  );
}