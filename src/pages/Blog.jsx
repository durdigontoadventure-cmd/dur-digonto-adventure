import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { PlusCircle, Loader2, Search, BookOpen, Clock, Eye, LayoutGrid, List, TrendingUp } from 'lucide-react';
import { timeAgo } from '../lib/dateUtils';
import { BLOG_CATEGORIES, truncate } from '../lib/blogUtils';
import BlogComposer from '../components/BlogComposer';
import SkeletonCard from '../components/SkeletonCard';

export default function Blog() {
  const { user } = useAuth();
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showComposer, setShowComposer] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const [viewMode, setViewMode] = useState('grid'); // ✅ নতুন

  useEffect(() => {
    const q = query(
      collection(db, 'blogs'),
      where('status', '==', 'published'),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setBlogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, []);

  let filtered = blogs.filter(b => {
    const matchSearch = b.title?.toLowerCase().includes(search.toLowerCase()) ||
                       b.content?.toLowerCase().includes(search.toLowerCase()) ||
                       b.district?.includes(search) ||
                       b.tags?.some(t => t.toLowerCase().includes(search.toLowerCase()));
    const matchCat = activeCategory === 'all' || b.category === activeCategory;
    return matchSearch && matchCat;
  });

  if (sortBy === 'popular') {
    filtered.sort((a, b) => (b.views || 0) - (a.views || 0));
  }

  const featured = filtered.find(b => b.featured) || filtered[0];

  // ✅ ট্রেন্ডিং ট্যাগ (সব ব্লগের ট্যাগ থেকে ইউনিক ট্যাগ বের করা)
  const allTags = [...new Set(blogs.flatMap(b => b.tags || []))].slice(0, 8);

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-6 pb-20 pt-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">Travel Blog</h1>
          <p className="text-sm text-brand-stone">ভ্রমণ গাইড, গল্প ও টিপস</p>
        </div>
        {user && (
          <button onClick={() => setShowComposer(true)} className="btn-primary flex items-center gap-1 text-sm">
            <PlusCircle size={16} /> নতুন পোস্ট
          </button>
        )}
      </div>

      <div className="card p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-stone" size={16} />
            <input
              type="text"
              placeholder="শিরোনাম, জেলা বা ট্যাগ..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <div className="flex gap-2">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input w-auto">
              <option value="latest">সর্বশেষ</option>
              <option value="popular">জনপ্রিয়</option>
            </select>
            
            {/* ✅ View Toggle */}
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

        {/* Category Chips */}
        <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
          <button onClick={() => setActiveCategory('all')} className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm ${activeCategory === 'all' ? 'bg-brand-green text-white' : 'btn-outline'}`}>
            সব
          </button>
          {BLOG_CATEGORIES.map(c => (
            <button key={c.id} onClick={() => setActiveCategory(c.id)} className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm ${activeCategory === c.id ? 'bg-brand-green text-white' : 'btn-outline'}`}>
              {c.icon} {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* ✅ Trending Tags */}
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

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <>
          {featured && activeCategory === 'all' && !search && viewMode === 'grid' && (
            <Link to={`/blog/${featured.id}`} className="card overflow-hidden group grid md:grid-cols-2 hover:shadow-lg transition animate-fade-in">
              <div className="aspect-video overflow-hidden">
                <img src={featured.coverImage || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800'} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" alt={featured.title} />
              </div>
              <div className="p-6 flex flex-col justify-center">
                <div className="flex items-center gap-2 mb-3">
                  <span className="bg-brand-orange text-white text-xs px-2 py-1 rounded">⭐ Featured</span>
                  <span className="text-xs text-brand-stone">{BLOG_CATEGORIES.find(c => c.id === featured.category)?.name}</span>
                </div>
                <h2 className="text-2xl font-bold text-brand-charcoal dark:text-white mb-2">{featured.title}</h2>
                <p className="text-sm text-brand-stone line-clamp-3">{truncate(featured.content, 200)}</p>
                <div className="flex items-center gap-3 mt-4 text-xs text-brand-stone">
                  <img src={featured.authorAvatar || `https://ui-avatars.com/api/?name=${featured.authorName}`} className="w-6 h-6 rounded-full" alt="" />
                  <span>{featured.authorName}</span>
                  <span>• {timeAgo(featured.createdAt)}</span>
                  <span className="flex items-center gap-1"><Clock size={12} /> {featured.readingTime} min</span>
                </div>
              </div>
            </Link>
          )}

          {filtered.length > 0 ? (
            <div className={viewMode === 'grid' ? "grid sm:grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-4"}>
              {filtered.filter(b => b.id !== featured?.id || activeCategory !== 'all' || search).map((blog) => (
                <Link to={`/blog/${blog.id}`} key={blog.id} className={`card overflow-hidden group animate-fade-in ${viewMode === 'list' ? 'flex flex-row' : ''}`}>
                  <div className={`overflow-hidden ${viewMode === 'list' ? 'w-1/3 aspect-auto' : 'aspect-video'}`}>
                    <img src={blog.coverImage || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800'} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" alt={blog.title} />
                  </div>
                  <div className={`p-4 ${viewMode === 'list' ? 'w-2/3 flex flex-col justify-center' : ''}`}>
                    <span className="text-xs text-brand-green font-semibold">{BLOG_CATEGORIES.find(c => c.id === blog.category)?.name}</span>
                    <h3 className="font-bold text-brand-charcoal dark:text-white mt-1 line-clamp-2">{blog.title}</h3>
                    <p className="text-xs text-brand-stone mt-2 line-clamp-2">{truncate(blog.excerpt || blog.content, 100)}</p>
                    <div className="flex items-center gap-3 mt-3 pt-3 border-t border-brand-cloud dark:border-gray-800 text-xs text-brand-stone">
                      <span className="flex items-center gap-1"><Clock size={12} /> {blog.readingTime} min</span>
                      <span className="flex items-center gap-1"><Eye size={12} /> {blog.views || 0}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="card p-10 text-center text-brand-stone">
              <BookOpen size={48} className="mx-auto mb-4 opacity-30" />
              <p>কোনো ব্লগ পোস্ট পাওয়া যায়নি।</p>
            </div>
          )}
        </>
      )}

      {showComposer && <BlogComposer onClose={() => setShowComposer(false)} />}
    </div>
  );
}