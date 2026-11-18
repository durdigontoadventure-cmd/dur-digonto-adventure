import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import { 
  Loader2, Search, TrendingUp, PlusCircle, Image as ImageIcon, 
  Video, Smile 
} from 'lucide-react';

import PostComposer from '../components/PostComposer';
import CreateStoryModal from '../components/CreateStoryModal';
import StoryViewer from '../components/StoryViewer';

export default function Explore() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  
  const [search, setSearch] = useState(initialQuery);
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]); 
  const [loading, setLoading] = useState(true);

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isStoryOpen, setIsStoryOpen] = useState(false);
  
  // ✅ সিঙ্গেল অবজেক্টের বদলে ইনডেক্স স্টেট ব্যবহার করা হলো
  const [activeStoryIndex, setActiveStoryIndex] = useState(null); 

  const trendingTags = ['Sajek', 'Bandarban', 'Trekking', 'Camping', 'Sundarban', 'Nature'];

  // ✅ ১. পোস্ট লোড
  useEffect(() => {
    setLoading(true);
    let q;
    if (initialQuery) {
      q = query(
        collection(db, 'posts'),
        where('hashtags', 'array-contains', initialQuery.toLowerCase()),
        limit(30)
      );
    } else {
      q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(30));
    }

    const unsub = onSnapshot(q, (snap) => {
      setPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (err) => {
      console.error("Error loading posts:", err);
      setLoading(false);
    });
    return unsub;
  }, [initialQuery]);

  // ✅ ২. স্টোরি লোড
  useEffect(() => {
    const q = query(collection(db, 'stories'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setStories(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.error("Error loading stories:", err));
    return unsub;
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/explore?q=${search.trim()}`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 pt-20 pb-24 space-y-6">
      
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="হ্যাশট্যাগ খুঁজুন (যেমন: Sajek)..."
          className="w-full pl-12 pr-4 py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-green/40 shadow-sm"
        />
      </form>

      {/* ✅ Stories Section */}
      {!initialQuery && (
        <section className="mb-2">
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {/* Your Story Card */}
            <div 
              onClick={() => setIsStoryOpen(true)}
              className="relative min-w-[105px] h-[170px] bg-white dark:bg-gray-900 rounded-xl overflow-hidden shadow-sm border border-gray-200 dark:border-gray-800 cursor-pointer group flex-shrink-0"
            >
              <div className="h-3/4 w-full overflow-hidden">
                <img src={profile?.avatar || 'https://ui-avatars.com/api/?name=User'} className="w-full h-full object-cover group-hover:scale-110 transition duration-300" alt="Your Story" />
              </div>
              <div className="absolute bottom-0 w-full h-1/4 flex flex-col items-center justify-center bg-white dark:bg-gray-900">
                <div className="absolute -top-4 bg-brand-green text-white rounded-full p-1 border-2 border-white dark:border-gray-900">
                  <PlusCircle size={20} />
                </div>
                <span className="text-xs font-semibold mt-2 text-gray-700 dark:text-gray-300">Create Story</span>
              </div>
            </div>

            {/* Others Story Cards */}
            {stories.length > 0 ? (
              stories.map((story, index) => {
                const thumbUrl = story.mediaUrl || story.image || story.imageUrl || story.url || (Array.isArray(story.media) ? story.media[0] : null);
                
                return (
                  <div 
                    key={story.id} 
                    onClick={() => setActiveStoryIndex(index)} // ✅ ইনডেক্স পাস করা হলো
                    className="relative min-w-[105px] h-[170px] rounded-xl overflow-hidden shadow-sm cursor-pointer group flex-shrink-0 border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800"
                  >
                    <img 
                      src={thumbUrl || story.authorAvatar || 'https://ui-avatars.com/api/?name=User'} 
                      className={`w-full h-full object-cover group-hover:scale-110 transition duration-300 ${!thumbUrl ? 'opacity-50 blur-sm' : ''}`} 
                      alt={story.authorName || 'Story'} 
                    />
                    
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                    
                    <div className="absolute top-2 left-2 p-0.5 rounded-full bg-brand-green">
                      <img src={story.authorAvatar || 'https://ui-avatars.com/api/?name=User'} className="w-8 h-8 rounded-full border-2 border-white object-cover" alt="" />
                    </div>
                    
                    <span className="absolute bottom-3 left-2 right-2 text-white text-xs font-semibold truncate">
                      {story.authorName || 'User'}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="flex items-center justify-center min-w-[105px] h-[170px] rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-center px-2">
                <p className="text-[10px] text-gray-500">কোনো স্টোরি নেই</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ✅ Create Post Input */}
      {!initialQuery && user && (
        <section className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-4">
          <div className="flex items-center gap-3">
            <img src={profile?.avatar || 'https://ui-avatars.com/api/?name=User'} className="w-10 h-10 rounded-full object-cover" alt="Profile" />
            <button onClick={() => setIsComposerOpen(true)} className="flex-1 text-left bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 px-4 py-2.5 rounded-full text-sm font-medium transition">
              What's on your mind, {profile?.name?.split(' ')[0] || 'Traveler'}?
            </button>
          </div>
          <div className="flex items-center justify-around border-t border-gray-100 dark:border-gray-800 mt-3 pt-3">
            <button onClick={() => setIsComposerOpen(true)} className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 px-3 py-2 rounded-lg text-sm font-semibold transition">
              <ImageIcon size={20} className="text-green-500" /> Photo
            </button>
            <button onClick={() => navigate('/reels')} className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 px-3 py-2 rounded-lg text-sm font-semibold transition">
              <Video size={20} className="text-red-500" /> Reels
            </button>
            <button onClick={() => setIsComposerOpen(true)} className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 px-3 py-2 rounded-lg text-sm font-semibold transition">
              <Smile size={20} className="text-yellow-500" /> Feeling
            </button>
          </div>
        </section>
      )}

      {/* Trending Tags */}
      {!initialQuery && (
        <div>
          <h2 className="font-bold flex items-center gap-2 mb-3">
            <TrendingUp size={18} className="text-brand-orange" /> ট্রেন্ডিং
          </h2>
          <div className="flex flex-wrap gap-2">
            {trendingTags.map((tag) => (
              <button key={tag} onClick={() => { setSearch(tag); navigate(`/explore?q=${tag}`); }} className="bg-gray-100 dark:bg-gray-800 hover:bg-brand-green hover:text-white px-4 py-2 rounded-xl text-sm font-medium transition">
                #{tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Posts Header */}
      <div className="flex items-center justify-between border-b dark:border-gray-800 pb-2">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">
          {initialQuery ? `#${initialQuery}` : 'সাম্প্রতিক পোস্ট'}
        </h1>
        <span className="text-sm text-gray-500">{posts.length}টি পোস্ট</span>
      </div>

      {/* Posts Feed */}
      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-green" size={32} /></div>
      ) : posts.length > 0 ? (
        <div className="space-y-4">
          {posts.map((post) => <PostCard key={post.id} post={post} />)}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-2xl p-10 text-center text-gray-500">
          কোনো পোস্ট পাওয়া যায়নি। প্রথম পোস্টটি তুমি করো! 🚀
        </div>
      )}

      {/* ✅ Modals */}
      {isComposerOpen && <PostComposer onClose={() => setIsComposerOpen(false)} />}
      {isStoryOpen && <CreateStoryModal onClose={() => setIsStoryOpen(false)} />}
      
      {/* ✅ StoryViewer (নতুন প্রপস: stories এবং initialIndex) */}
      {activeStoryIndex !== null && (
        <StoryViewer 
          stories={stories} 
          initialIndex={activeStoryIndex} 
          onClose={() => setActiveStoryIndex(null)} 
        />
      )}
    </div>
  );
}