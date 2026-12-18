import { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  collection, query, onSnapshot, limit, getDocs, startAfter,
  doc, updateDoc, arrayUnion, arrayRemove, where, orderBy
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import {
  Loader2, Search, TrendingUp, PlusCircle, Image as ImageIcon,
  Video, Smile, AlertCircle, RefreshCw, X, SlidersHorizontal,
  UserPlus, Map, History, Compass, ChevronLeft, ChevronRight,
  Flame, MapPin, Users, EyeOff, Sparkles, Globe, Filter,
  MessageCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

import PostComposer from '../components/PostComposer';
import CreateStoryModal from '../components/CreateStoryModal';
import StoryViewer from '../components/StoryViewer';

const PAGE_SIZE = 10;

const CATEGORIES = [
  { id: 'all', label: 'সব', icon: '🌍' },
  { id: 'photos', label: 'ছবি', icon: '🖼️' },
  { id: 'videos', label: 'ভিডিও', icon: '🎥' },
  { id: 'trekking', label: 'ট্রেকিং', icon: '🥾' },
  { id: 'camping', label: 'ক্যাম্পিং', icon: '⛺' },
  { id: 'beach', label: 'বিচ', icon: '🏖️' },
  { id: 'hill', label: 'হিল', icon: '⛰️' },
];

const DIVISIONS = ['Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Barishal', 'Sylhet', 'Rangpur', 'Mymensingh'];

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
  const [trendingDestinations, setTrendingDestinations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);

  const [activeTab, setActiveTab] = useState('all');
  const [feedTab, setFeedTab] = useState('for-you');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedDivision, setSelectedDivision] = useState('all');

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isStoryOpen, setIsStoryOpen] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState(null);

  const [hiddenPosts, setHiddenPosts] = useState([]);

  const [lastDoc, setLastDoc] = useState(null);
  const lastDocRef = useRef(null);
  const observerTarget = useRef(null);
  const storyScrollRef = useRef(null);

  useEffect(() => {
    const history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    setSearchHistory(history);
    const hidden = JSON.parse(localStorage.getItem('hiddenPosts') || '[]');
    setHiddenPosts(hidden);
  }, []);

  useEffect(() => {
    setSearch(initialQuery);
  }, [initialQuery]);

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
      setError("পোস্ট লোড করতে সমস্যা হয়েছে।");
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

    const fetchTrendingDestinations = async () => {
      try {
        const q = query(
          collection(db, 'destinations'),
          where('status', '==', 'approved'),
          limit(6)
        );
        const snap = await getDocs(q);
        const dests = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setTrendingDestinations(dests);
      } catch (err) {
        console.error("Error loading trending destinations:", err);
      }
    };

    if (user) fetchSuggestedUsers();
    fetchTrendingDestinations();

    return () => unsub();
  }, [user]);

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

  useEffect(() => {
    if (initialQuery) { setStories([]); return; }
    const q = query(collection(db, 'stories'), limit(50));
    const unsub = onSnapshot(q, (snap) => {
      const now = Date.now();
      const fetchedStories = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(story => {
          if (story.expiresAt) {
            const expiry = story.expiresAt.toMillis ? story.expiresAt.toMillis() : new Date(story.expiresAt).getTime();
            return expiry > now;
          }
          return true;
        });
      setStories(fetchedStories);
    }, (err) => console.error("Error loading stories:", err));
    return unsub;
  }, [initialQuery]);

  const scrollStories = (direction) => {
    if (storyScrollRef.current) {
      const scrollAmount = 300;
      storyScrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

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

  const handleNotInterested = (postId) => {
    const newHidden = [...hiddenPosts, postId];
    setHiddenPosts(newHidden);
    localStorage.setItem('hiddenPosts', JSON.stringify(newHidden));
    toast.success('আর এই ধরনের পোস্ট দেখানো হবে না');
  };

  const filteredPosts = useMemo(() => {
    let result = posts;

    result = result.filter(p => !hiddenPosts.includes(p.id));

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
    else if (activeTab !== 'all') {
      result = result.filter(p =>
        (p.category?.toLowerCase() === activeTab) ||
        (Array.isArray(p.hashtags) && p.hashtags.some(tag => tag.toLowerCase() === activeTab))
      );
    }

    if (selectedDivision !== 'all') {
      result = result.filter(p => p.division?.toLowerCase() === selectedDivision.toLowerCase());
    }

    return result;
  }, [posts, initialQuery, activeTab, selectedDivision, hiddenPosts]);

  const followingPosts = useMemo(() => {
    if (feedTab !== 'following') return [];
    const friends = profile?.friends || [];
    return filteredPosts.filter(p => friends.includes(p.authorId));
  }, [filteredPosts, feedTab, profile]);

  const nearbyPosts = useMemo(() => {
    if (feedTab !== 'nearby') return [];
    const myDivision = profile?.division;
    if (!myDivision) return filteredPosts;
    return filteredPosts.filter(p => p.division?.toLowerCase() === myDivision.toLowerCase());
  }, [filteredPosts, feedTab, profile]);

  const displayPosts = feedTab === 'following'
    ? followingPosts
    : feedTab === 'nearby'
      ? nearbyPosts
      : filteredPosts;

  return (
    <div className="max-w-2xl mx-auto p-4 pt-20 pb-24 space-y-6">

      {/* ✅ Search Bar */}
      <div className="relative">
        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            placeholder="হ্যাশট্যাগ, কীওয়ার্ড বা ইউজার খুঁজুন..."
            className="w-full pl-12 pr-4 py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-green/40 shadow-sm"
          />
        </form>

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

      {/* ✅ Feed Tabs: For You / Following / Nearby */}
      {!initialQuery && (
        <div className="flex gap-2 bg-white dark:bg-gray-900 p-1.5 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800">
          {[
            { id: 'for-you', label: 'For You', icon: Sparkles },
            { id: 'following', label: 'Following', icon: Users },
            { id: 'nearby', label: 'Nearby', icon: MapPin },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFeedTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold transition ${
                feedTab === tab.id
                  ? 'bg-brand-green text-white shadow-md'
                  : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <tab.icon size={16} /> {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* ✅ Quick Access Bar - Facebook Style */}
      {!initialQuery && (
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => navigate('/groups')}
            className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-800 hover:border-brand-green transition flex flex-col items-center gap-2"
          >
            <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-full">
              <Users size={24} className="text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-xs font-bold text-gray-800 dark:text-white">Groups</span>
            <span className="text-[10px] text-gray-500">কমিউনিটি</span>
          </button>

          <button
            onClick={() => navigate('/reels')}
            className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-800 hover:border-brand-green transition flex flex-col items-center gap-2"
          >
            <div className="bg-pink-100 dark:bg-pink-900/30 p-3 rounded-full">
              <Video size={24} className="text-pink-600 dark:text-pink-400" />
            </div>
            <span className="text-xs font-bold text-gray-800 dark:text-white">Reels</span>
            <span className="text-[10px] text-gray-500">শর্ট ভিডিও</span>
          </button>

          <button
            onClick={() => navigate('/messages')}
            className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-800 hover:border-brand-green transition flex flex-col items-center gap-2"
          >
            <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-full">
              <MessageCircle size={24} className="text-green-600 dark:text-green-400" />
            </div>
            <span className="text-xs font-bold text-gray-800 dark:text-white">Messages</span>
            <span className="text-[10px] text-gray-500">চ্যাট</span>
          </button>
        </div>
      )}

      {/* ✅ Map Button */}
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
        <button onClick={() => navigate('/tracking')} className="flex items-center gap-2 bg-brand-green/10 text-brand-green px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap">
          <Map size={16} /> মানচিত্রে দেখুন
        </button>
        <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap">
          <Filter size={16} /> ফিল্টার
        </button>
      </div>

      {/* ✅ Division Filter */}
      {showFilters && !initialQuery && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-800">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-2">বিভাগ অনুযায়ী ফিল্টার</p>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button
              onClick={() => setSelectedDivision('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                selectedDivision === 'all'
                  ? 'bg-brand-green text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
              }`}
            >
              সব বিভাগ
            </button>
            {DIVISIONS.map(div => (
              <button
                key={div}
                onClick={() => setSelectedDivision(div)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  selectedDivision === div
                    ? 'bg-brand-green text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                }`}
              >
                {div}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ✅ Suggested Travelers */}
      {!initialQuery && suggestedUsers.length > 0 && (
        <section className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-4">
          <div className="flex items-center gap-2 mb-3">
            <UserPlus size={18} className="text-brand-green" />
            <h2 className="font-bold text-gray-800 dark:text-white">আপনার জন্য ট্রাভেলার</h2>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {suggestedUsers.map(su => (
              <div key={su.id} className="flex flex-col items-center min-w-[80px]">
                <Link to={`/profile/${su.username || su.id}`}>
                  <img src={su.avatar || `https://ui-avatars.com/api/?name=${su.name || 'User'}&background=22c55e&color=fff`} className="w-14 h-14 rounded-full object-cover border-2 border-brand-green" alt={su.name || 'User'} />
                </Link>
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 mt-1 truncate w-full text-center">{su.name || 'Unknown'}</span>
                <button onClick={() => handleFollow(su.id)} className="mt-1 text-[10px] bg-brand-green text-white px-3 py-1 rounded-full font-medium hover:bg-green-700 transition">Follow</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ✅ Stories Section - Facebook Style */}
      {!initialQuery && (
        <section className="mb-4 relative group">
          <button
            onClick={() => scrollStories('left')}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm p-2 rounded-full shadow-md hover:bg-white transition opacity-0 group-hover:opacity-100 hidden md:block"
          >
            <ChevronLeft size={20} className="text-gray-700 dark:text-gray-300" />
          </button>

          <button
            onClick={() => scrollStories('right')}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm p-2 rounded-full shadow-md hover:bg-white transition opacity-0 group-hover:opacity-100 hidden md:block"
          >
            <ChevronRight size={20} className="text-gray-700 dark:text-gray-300" />
          </button>

          <div
            ref={storyScrollRef}
            className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide scroll-smooth"
          >
            {user && (
              <div
                onClick={() => setIsStoryOpen(true)}
                className="relative min-w-[110px] h-[180px] bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-sm border border-gray-200 dark:border-gray-800 cursor-pointer group/card flex-shrink-0 hover:shadow-md transition-all"
              >
                <div className="h-[70%] w-full overflow-hidden">
                  <img
                    src={profile?.avatar || 'https://ui-avatars.com/api/?name=User&background=22c55e&color=fff'}
                    className="w-full h-full object-cover group-hover/card:scale-105 transition duration-300"
                    alt="Your Story"
                  />
                </div>
                <div className="absolute bottom-0 w-full h-[30%] flex flex-col items-center justify-end pb-2 bg-white dark:bg-gray-900">
                  <div className="absolute -top-5 bg-brand-green text-white rounded-full p-1 border-2 border-white dark:border-gray-900 shadow-md">
                    <PlusCircle size={22} />
                  </div>
                  <span className="text-xs font-bold text-gray-800 dark:text-gray-200">Create Story</span>
                </div>
              </div>
            )}

            {stories.map((story, index) => {
              const storyImage = story.mediaUrl || story.image || story.thumbnailUrl;
              const displayImage = storyImage || story.authorAvatar || `https://ui-avatars.com/api/?name=${story.authorName || 'User'}&background=random`;

              let timeAgo = "Just now";
              if (story.createdAt?.toMillis) {
                const diffMins = Math.floor((Date.now() - story.createdAt.toMillis()) / 60000);
                if (diffMins > 60) timeAgo = `${Math.floor(diffMins / 60)}h ago`;
                else if (diffMins > 0) timeAgo = `${diffMins}m ago`;
              }

              return (
                <div
                  key={story.id}
                  onClick={() => setActiveStoryIndex(index)}
                  className="relative min-w-[110px] h-[180px] rounded-2xl overflow-hidden shadow-sm cursor-pointer group/card flex-shrink-0 border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 hover:shadow-md transition-all"
                >
                  <img
                    src={displayImage}
                    className="w-full h-full object-cover group-hover/card:scale-105 transition duration-300"
                    alt={story.authorName || 'Story'}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>

                  <div className="absolute top-2 left-2 p-0.5 rounded-full bg-brand-green shadow-md">
                    <img
                      src={story.authorAvatar || `https://ui-avatars.com/api/?name=${story.authorName || 'User'}&background=random`}
                      className="w-8 h-8 rounded-full border-2 border-white object-cover"
                      alt=""
                    />
                  </div>

                  {story.mediaType === 'video' && (
                    <div className="absolute top-2 right-2 bg-black/60 text-white p-1 rounded-full backdrop-blur-sm">
                      <Video size={12} />
                    </div>
                  )}

                  <div className="absolute bottom-2 left-2 right-2 text-white">
                    <p className="text-xs font-bold truncate">{story.authorName || 'Unknown'}</p>
                    <p className="text-[10px] text-white/80">{timeAgo}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ✅ Trending Destinations */}
      {!initialQuery && trendingDestinations.length > 0 && feedTab === 'for-you' && (
        <section className="mb-4">
          <h2 className="font-bold flex items-center gap-2 mb-3 text-gray-800 dark:text-white">
            <Flame size={18} className="text-orange-500" /> ট্রেন্ডিং গন্তব্য
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
            {trendingDestinations.map(dest => (
              <div
                key={dest.id}
                onClick={() => navigate(`/places/${dest.id}`)}
                className="relative min-w-[200px] h-[140px] rounded-2xl overflow-hidden cursor-pointer group shadow-sm"
              >
                <img
                  src={dest.coverPhoto || dest.image || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800'}
                  alt={dest.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <h3 className="font-bold text-sm leading-tight truncate">{dest.name}</h3>
                  <p className="text-xs flex items-center gap-1 mt-0.5 opacity-90">
                    <MapPin size={10} /> {dest.district}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ✅ Create Post Input */}
      {!initialQuery && user && (
        <section className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-4">
          <div className="flex items-center gap-3">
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
          {CATEGORIES.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition ${activeTab === tab.id ? 'bg-brand-green text-white' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ✅ Posts Feed */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 animate-pulse">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700"></div>
                <div className="flex-1">
                  <div className="h-3 w-32 bg-gray-200 dark:bg-gray-700 rounded mb-1.5"></div>
                  <div className="h-2 w-20 bg-gray-200 dark:bg-gray-700 rounded"></div>
                </div>
              </div>
              <div className="h-3 w-full bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
              <div className="h-3 w-2/3 bg-gray-200 dark:bg-gray-700 rounded mb-3"></div>
              <div className="aspect-video bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
            </div>
          ))}
        </div>
      ) : displayPosts.length > 0 ? (
        <div className="space-y-4">
          {displayPosts.map((post) => (
            <div key={post.id} className="relative group">
              <PostCard post={post} />
              <button
                onClick={() => handleNotInterested(post.id)}
                className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition bg-white/90 dark:bg-gray-800/90 text-gray-500 p-2 rounded-full shadow hover:text-red-500"
                title="Not Interested"
              >
                <EyeOff size={16} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-2xl p-10 text-center text-gray-500 flex flex-col items-center">
          <Compass size={48} className="text-gray-300 dark:text-gray-700 mb-4" />
          <p>
            {feedTab === 'following'
              ? 'আপনি এখনো কাউকে ফলো করেননি।'
              : feedTab === 'nearby'
                ? 'আপনার এলাকায় কোনো পোস্ট নেই।'
                : 'কোনো পোস্ট পাওয়া যায়নি।'}
          </p>
          {user && feedTab === 'for-you' && (
            <button onClick={() => setIsComposerOpen(true)} className="mt-4 bg-brand-green text-white text-sm px-4 py-2 rounded-xl font-semibold">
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