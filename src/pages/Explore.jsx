import { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { collection, query, onSnapshot, limit, getDocs, startAfter, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import { 
  Loader2, Search, TrendingUp, PlusCircle, Image as ImageIcon, 
  Video, Smile, AlertCircle, RefreshCw, X, SlidersHorizontal, 
  UserPlus, Map, History, Compass
} from 'lucide-react';
import toast from 'react-hot-toast';

import PostComposer from '../components/PostComposer';
import CreateStoryModal from '../components/CreateStoryModal';
import StoryViewer from '../components/StoryViewer';

const PAGE_SIZE = 10;

export default function Explore() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const initialQuery = searchParams.get('q') || '';
  
  const [search, setSearch] = useState(initialQuery);
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]); 
  const [allTags, setAllTags] = useState([]); 
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [searchHistory, setSearchHistory] = useState([]); 
  
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);
  
  const [activeTab, setActiveTab] = useState('all'); 
  const [showSuggestions, setShowSuggestions] = useState(false); 

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isStoryOpen, setIsStoryOpen] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState(null); 

  const [lastDoc, setLastDoc] = useState(null);
  const lastDocRef = useRef(null);
  const observerTarget = useRef(null);

  // ✅ লোকাল স্টোরেজ থেকে সার্চ হিস্ট্রি লোড
  useEffect(() => {
    const history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    setSearchHistory(history);
  }, []);

  // ✅ URL Sync
  useEffect(() => {
    setSearch(initialQuery);
  }, [initialQuery]);

  // ✅ Initial Posts & Suggested Users Fetch
  useEffect(() => {
    setLoading(true);
    setError(null);
    setHasMore(true);
    
    const q = query(collection(db, 'posts'), limit(PAGE_SIZE));
    const unsub = onSnapshot(q, (snap) => {
      let fetchedPosts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const tags = [...new Set(fetchedPosts.flatMap(p => p.hashtags || []))].slice(0, 8);
      setAllTags(tags);
      setPosts(fetchedPosts);
      setLastDoc(snap.docs[snap.docs.length - 1]);
      lastDocRef.current = snap.docs[snap.docs.length - 1];
      setLoading(false);
    }, (err) => {
      console.error("Error loading posts:", err);
      setError("পোস্ট লোড করতে সমস্যা হয়েছে। ইন্টারনেট বা পারমিশন চেক করুন।");
      setLoading(false);
    });

    const fetchSuggestedUsers = async () => {
      try {
        const usersRef = collection(db, 'users');
        const snap = await getDocs(query(usersRef, limit(10)));
        const users = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(u => u.id !== user?.uid && !u.friends?.includes(user?.uid));
        setSuggestedUsers(users.slice(0, 5));
      } catch (err) {
        console.error("Error loading suggested users:", err);
      }
    };
    if (user) fetchSuggestedUsers();

    return () => unsub();
  }, [user]);

  // ✅ Load More
  const handleLoadMore = async () => {
    if (!lastDocRef.current || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const q = query(collection(db, 'posts'), limit(PAGE_SIZE), startAfter(lastDocRef.current));
      const snap = await getDocs(q);
      const newPosts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setPosts(prev => [...prev, ...newPosts]);
      setLastDoc(snap.docs[snap.docs.length - 1]);
      lastDocRef.current = snap.docs[snap.docs.length - 1];
      setHasMore(snap.docs.length === PAGE_SIZE);
    } catch (err) {
      console.error("Error loading more posts:", err);
    } finally {
      setLoadingMore(false);
    }
  };

  // ✅ Infinite Scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore) {
          handleLoadMore();
        }
      },
      { threshold: 0.5 }
    );
    if (observerTarget.current) observer.observe(observerTarget.current);
    return () => { if (observerTarget.current) observer.unobserve(observerTarget.current); };
  }, [hasMore, loading, loadingMore]);

  // ✅ Stories Load
  useEffect(() => {
    if (initialQuery) { setStories([]); return; }
    const q = query(collection(db, 'stories'), limit(50));
    const unsub = onSnapshot(q, (snap) => {
      const now = Date.now();
      const fetchedStories = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(story => {
          if (story.expiresAt) return story.expiresAt.toMillis() > now;
          if (story.createdAt) return (now - story.createdAt.toMillis()) < 24 * 60 * 60 * 1000;
          return true;
        });
      setStories(fetchedStories);
    }, (err) => console.error("Error loading stories:", err));
    return unsub;
  }, [initialQuery]);

  // ✅ সার্চ হ্যান্ডলার
  const handleSearch = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    const normalized = search.trim().replace(/^#/, '');
    
    if (normalized) {
      const newHistory = [normalized, ...searchHistory.filter(h => h !== normalized)].slice(0, 5);
      setSearchHistory(newHistory);
      localStorage.setItem('searchHistory', JSON.stringify(newHistory));
      
      navigate(`/explore?q=${encodeURIComponent(normalized.toLowerCase())}`);
    } else {
      navigate('/explore');
    }
  };

  const handleHistoryClick = (term) => {
    setSearch(term);
    setShowSuggestions(false);
    navigate(`/explore?q=${encodeURIComponent(term.toLowerCase())}`);
  };

  // ✅ ফলো করার ফাংশন
  const handleFollow = async (targetUserId) => {
    if (!user) return toast.error('লগইন করুন');
    try {
      await updateDoc(doc(db, 'users', user.uid), { friends: arrayUnion(targetUserId) });
      toast.success('ফলো করা হয়েছে!');
      setSuggestedUsers(prev => prev.filter(u => u.id !== targetUserId));
    } catch (err) {
      toast.error('ফলো করতে সমস্যা হয়েছে');
    }
  };

  // ✅ ফিল্টার করা পোস্ট
  const filteredPosts = useMemo(() => {
    let result = posts;
    
    if (initialQuery) {
      const searchLower = initialQuery.toLowerCase();
      result = result.filter(post => 
        (typeof post.caption === 'string' && post.caption.toLowerCase().includes(searchLower)) ||
        (typeof post.content === 'string' && post.content.toLowerCase().includes(searchLower)) ||
        (Array.isArray(post.hashtags) && post.hashtags.some(tag => tag.toLowerCase().includes(searchLower)))
      );
    }
    
    if (activeTab === 'photos') result = result.filter(p => p.imageUrl || p.media?.[0]);
    else if (activeTab === 'videos') result = result.filter(p => p.mediaType === 'video' || p.videoUrl);
    
    if (activeTab !== 'all' && activeTab !== 'photos' && activeTab !== 'videos') {
      result = result.filter(p => 
        (p.category?.toLowerCase() === activeTab) || 
        (Array.isArray(p.hashtags) && p.hashtags.some(tag => tag.toLowerCase() === activeTab))
      );
    }

    return result;
  }, [posts, initialQuery, activeTab]);

  const categories = [
    { id: 'all', label: 'সব' },
    { id: 'photos', label: 'ছবি' },
    { id: 'videos', label: 'ভিডিও' },
    { id: 'trekking', label: 'ট্রেকিং' },
    { id: 'camping', label: 'ক্যাম্পিং' },
    { id: 'beach', label: 'বিচ' }
  ];

  return (
    <div className="max-w-2xl mx-auto p-4 pt-20 pb-24 space-y-6">
      
      {/* ✅ Search Bar with History Suggestions */}
      <div className="relative">
        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            placeholder="হ্যাশট্যাগ বা কীওয়ার্ড খুঁজুন..."
            className="w-full pl-12 pr-4 py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-green/40 shadow-sm"
          />
        </form>

        {/* Search History Suggestions */}
        {showSuggestions && searchHistory.length > 0 && !search && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-lg z-50 p-2">
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-2 px-2">
              <History size={12} /> সার্চ হিস্ট্রি
            </div>
            {searchHistory.map((term, i) => (
              <button
                key={i}
                onClick={() => handleHistoryClick(term)}
                className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-2"
              >
                <Search size={14} className="text-gray-400" /> {term}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ✅ Map Integration Button & Suggested Users */}
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
        <button onClick={() => navigate('/tracking')} className="flex items-center gap-2 bg-brand-green/10 text-brand-green px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap">
          <Map size={16} /> মানচিত্রে দেখুন
        </button>
      </div>

      {/* ✅ Suggested Travelers Section */}
      {!initialQuery && suggestedUsers.length > 0 && (
        <section className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-4">
          <div className="flex items-center gap-2 mb-3">
            <UserPlus size={18} className="text-brand-green" />
            <h2 className="font-bold text-gray-800 dark:text-white">আপনার জন্য ট্রাভেলার</h2>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {suggestedUsers.map(su => (
              <div key={su.id} className="flex flex-col items-center min-w-[80px]">
                <Link to={`/profile/${su.id}`}>
                  {/* ✅ ফিক্স: su.avatar না থাকলে ui-avatars ব্যবহার */}
                  <img src={su.avatar || `https://ui-avatars.com/api/?name=${su.name || 'User'}&background=22c55e&color=fff`} className="w-14 h-14 rounded-full object-cover border-2 border-brand-green" alt={su.name || 'User'} />
                </Link>
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 mt-1 truncate w-full text-center">{su.name || 'Unknown'}</span>
                <button onClick={() => handleFollow(su.id)} className="mt-1 text-[10px] bg-brand-green text-white px-3 py-1 rounded-full font-medium hover:bg-green-700 transition">Follow</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ✅ Stories */}
      {!initialQuery && (
        <section className="mb-2">
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {user && (
              <div onClick={() => setIsStoryOpen(true)} className="relative min-w-[105px] h-[170px] bg-white dark:bg-gray-900 rounded-xl overflow-hidden shadow-sm border border-gray-200 dark:border-gray-800 cursor-pointer group flex-shrink-0">
                <div className="h-3/4 w-full overflow-hidden">
                  {/* ✅ ফিক্স: profile?.avatar না থাকলে ui-avatars */}
                  <img src={profile?.avatar || 'https://ui-avatars.com/api/?name=User&background=22c55e&color=fff'} className="w-full h-full object-cover group-hover:scale-110 transition duration-300" alt="Your Story" />
                </div>
                <div className="absolute bottom-0 w-full h-1/4 flex flex-col items-center justify-center bg-white dark:bg-gray-900">
                  <div className="absolute -top-4 bg-brand-green text-white rounded-full p-1 border-2 border-white dark:border-gray-900"><PlusCircle size={20} /></div>
                  <span className="text-xs font-semibold mt-2 text-gray-700 dark:text-gray-300">Create Story</span>
                </div>
              </div>
            )}
            {stories.map((story, index) => {
              // ✅ ফিক্স: ইমেজ সোর্সের জন্য ফলব্যাক লজিক
              const thumbUrl = story.mediaType === 'video' 
                ? (story.thumbnailUrl || 'https://via.placeholder.com/150') 
                : (story.mediaUrl || story.image);
              
              const safeThumbUrl = thumbUrl || `https://ui-avatars.com/api/?name=${story.authorName || 'Story'}&background=random`;
              const safeAuthorAvatar = story.authorAvatar || `https://ui-avatars.com/api/?name=${story.authorName || 'User'}&background=random`;

              return (
                <div key={story.id} onClick={() => setActiveStoryIndex(index)} className="relative min-w-[105px] h-[170px] rounded-xl overflow-hidden shadow-sm cursor-pointer group flex-shrink-0 border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800">
                  <img src={safeThumbUrl} className="w-full h-full object-cover group-hover:scale-110 transition duration-300" alt={story.authorName || 'Story'} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                  <div className="absolute top-2 left-2 p-0.5 rounded-full bg-brand-green">
                    <img src={safeAuthorAvatar} className="w-8 h-8 rounded-full border-2 border-white object-cover" alt="" />
                  </div>
                  <span className="absolute bottom-3 left-2 right-2 text-white text-xs font-semibold truncate">{story.authorName || 'Unknown'}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ✅ Create Post Input */}
      {!initialQuery && user && (
        <section className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-4">
          <div className="flex items-center gap-3">
            {/* ✅ ফিক্স: profile?.avatar না থাকলে ui-avatars */}
            <img src={profile?.avatar || 'https://ui-avatars.com/api/?name=User&background=22c55e&color=fff'} className="w-10 h-10 rounded-full object-cover" alt="Profile" />
            <button onClick={() => setIsComposerOpen(true)} className="flex-1 text-left bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 px-4 py-2.5 rounded-full text-sm font-medium transition">
              What's on your mind, {profile?.name?.split(' ')[0] || 'Traveler'}?
            </button>
          </div>
        </section>
      )}

      {/* ✅ Dynamic Trending Tags */}
      {!initialQuery && allTags.length > 0 && (
        <div>
          <h2 className="font-bold flex items-center gap-2 mb-3">
            <TrendingUp size={18} className="text-brand-orange" /> ট্রেন্ডিং
          </h2>
          <div className="flex flex-wrap gap-2">
            {allTags.map((tag) => (
              <button key={tag} onClick={() => { setSearch(tag); navigate(`/explore?q=${encodeURIComponent(tag.toLowerCase())}`); }} className="bg-gray-100 dark:bg-gray-800 hover:bg-brand-green hover:text-white px-4 py-2 rounded-xl text-sm font-medium transition">
                #{tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ✅ Category Filters */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-gray-800 pb-2">
        <SlidersHorizontal size={18} className="text-gray-500" />
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {categories.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap capitalize transition ${activeTab === tab.id ? 'bg-brand-green text-white' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ✅ Posts Feed */}
      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-green" size={32} /></div>
      ) : filteredPosts.length > 0 ? (
        <div className="space-y-4">
          {filteredPosts.map((post) => <PostCard key={post.id} post={post} />)}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-2xl p-10 text-center text-gray-500 flex flex-col items-center">
          <Compass size={48} className="text-gray-300 dark:text-gray-700 mb-4" />
          <p>কোনো পোস্ট পাওয়া যায়নি।</p>
          {user && (
            <button onClick={() => setIsComposerOpen(true)} className="mt-4 btn-primary text-sm px-4 py-2">
              প্রথম পোস্ট করুন
            </button>
          )}
        </div>
      )}

      {/* ✅ Infinite Scroll Trigger */}
      {hasMore && !loading && !initialQuery && (
        <div ref={observerTarget} className="flex justify-center py-6">
          {loadingMore && <Loader2 className="animate-spin text-brand-green" size={24} />}
        </div>
      )}

      {/* Modals */}
      {isComposerOpen && <PostComposer onClose={() => setIsComposerOpen(false)} />}
      {isStoryOpen && <CreateStoryModal onClose={() => setIsStoryOpen(false)} />}
      {activeStoryIndex !== null && (
        <StoryViewer stories={stories} initialIndex={activeStoryIndex} onClose={() => setActiveStoryIndex(null)} />
      )}
    </div>
  );
}