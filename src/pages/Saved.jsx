import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  doc, updateDoc, arrayRemove, arrayUnion, collection, query, where, getDocs, documentId 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { bangladeshData } from '../data/bangladeshData';
import { 
  MapPin, Search, CheckCircle2, Circle, Map as MapIcon, List, 
  ChevronDown, ChevronRight, Trophy, Loader2, Heart, Hotel, 
  Image as ImageIcon, BookOpen, Calendar, Trash2, Navigation, Download, X
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import toast from 'react-hot-toast';
import { toPng } from 'html-to-image'; 
import TravelMapPoster from '../components/TravelMapPoster'; 

// ✅ ম্যাপের মার্কার আইকন ফিক্স
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const TABS = [
  { id: 'checklist', label: 'Visited 64', icon: CheckCircle2 },
  { id: 'places', label: 'Places', icon: MapPin, field: 'savedSpots', coll: 'destinations' },
  { id: 'hotels', label: 'Hotels', icon: Hotel, field: 'savedHotels', coll: 'hotels' },
  { id: 'posts', label: 'Posts', icon: ImageIcon, field: 'savedPosts', coll: 'posts' },
  { id: 'blogs', label: 'Blogs', icon: BookOpen, field: 'savedBlogs', coll: 'blogs' },
  { id: 'events', label: 'Events', icon: Calendar, field: 'savedEvents', coll: 'events' },
];

export default function Saved() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('checklist');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [loading, setLoading] = useState(true);
  const [expandedDivision, setExpandedDivision] = useState('Dhaka');
  
  const [savedData, setSavedData] = useState({
    places: [], hotels: [], posts: [], blogs: [], events: []
  });

  const posterRef = useRef(null);
  const [showPosterModal, setShowPosterModal] = useState(false);

  // ✅ নতুন: পোস্টারের ব্যাকগ্রাউন্ড স্টেট
  const [posterBg, setPosterBg] = useState('#f7f3e8');
  const [customBgImage, setCustomBgImage] = useState('');

  const visitedDistricts = Array.isArray(profile?.visitedDistricts) ? profile.visitedDistricts : [];

  useEffect(() => {
    if (!user || !profile) return;

    const fetchSavedItems = async () => {
      setLoading(true);
      try {
        const fetchCollectionData = async (ids, collectionName) => {
          if (!Array.isArray(ids) || ids.length === 0) return [];
          
          const chunks = [];
          for (let i = 0; i < ids.length; i += 10) chunks.push(ids.slice(i, i + 10));
          
          let allData = [];
          for (const chunk of chunks) {
            try {
              const q = query(collection(db, collectionName), where(documentId(), 'in', chunk));
              const snap = await getDocs(q);
              allData = [...allData, ...snap.docs.map(d => ({ id: d.id, ...d.data() }))];
            } catch (err) {
              console.warn(`Collection ${collectionName} not found.`);
            }
          }
          return allData;
        };

        const [places, hotels, posts, blogs, events] = await Promise.all([
          fetchCollectionData(profile?.savedSpots, 'destinations'),
          fetchCollectionData(profile?.savedHotels, 'hotels'),
          fetchCollectionData(profile?.savedPosts, 'posts'),
          fetchCollectionData(profile?.savedBlogs, 'blogs'),
          fetchCollectionData(profile?.savedEvents, 'events'),
        ]);

        setSavedData({ places, hotels, posts, blogs, events });
      } catch (error) {
        console.error("Error fetching saved items:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSavedItems();
  }, [user, profile]);

  // ✅ পোস্টার ডাউনলোড লজিক
  const downloadPoster = async () => {
    if (posterRef.current === null) return;
    
    toast.loading('পোস্টার তৈরি হচ্ছে...', { id: 'poster' });
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));

      const dataUrl = await toPng(posterRef.current, { 
        cacheBust: true, 
        quality: 1,
        pixelRatio: 2,
        skipFonts: true,
        fontEmbedCSS: '',
      });
      
      const link = document.createElement('a');
      link.download = `Dur-Digonto-Travel-Map-${profile?.name || 'User'}.png`;
      link.href = dataUrl;
      link.click();
      
      toast.success('পোস্টার ডাউনলোড হয়েছে!', { id: 'poster' });
    } catch (err) {
      console.error(err);
      toast.error('পোস্টার তৈরি করতে সমস্যা হয়েছে', { id: 'poster' });
    }
  };

  const handleUnsave = async (e, id, tabId) => {
    e.preventDefault();
    e.stopPropagation();
    
    const fieldMap = {
      places: 'savedSpots',
      hotels: 'savedHotels',
      posts: 'savedPosts',
      blogs: 'savedBlogs',
      events: 'savedEvents'
    };

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        [fieldMap[tabId]]: arrayRemove(id)
      });
      
      setSavedData(prev => ({
        ...prev,
        [tabId]: prev[tabId].filter(item => item.id !== id)
      }));
      
      toast.success('সেভ থেকে সরানো হয়েছে');
    } catch (error) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  const toggleVisited = async (districtName) => {
    if (!user) return toast.error('লগইন করুন');
    const isVisited = visitedDistricts.includes(districtName);
    
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        visitedDistricts: isVisited ? arrayRemove(districtName) : arrayUnion(districtName)
      });
      if (!isVisited) toast.success(`${districtName} ভিজিটেড লিস্টে যোগ হয়েছে! 🎉`);
    } catch (error) {
      toast.error('সেভ করতে সমস্যা হয়েছে');
    }
  };

  const handleDirections = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    const lat = item.lat || item.latitude;
    const lng = item.lng || item.longitude;
    
    if (!lat || !lng) return toast.error('এই আইটেমের লোকেশন পাওয়া যায়নি');
    navigate('/tracking', { state: { destination: { lat, lng, name: item.name || item.title } } });
  };

  const filteredDistricts = bangladeshData.map(div => ({
    ...div,
    districts: div.districts.filter(d => d.toLowerCase().includes(search.toLowerCase()))
  })).filter(div => div.districts.length > 0);

  const currentTabData = activeTab !== 'checklist' ? savedData[activeTab] || [] : [];
  const filteredItems = currentTabData.filter(item => 
    (item.name || item.title || item.caption || '').toLowerCase().includes(search.toLowerCase())
  );

  const progressPercent = Math.round((visitedDistricts.length / 64) * 100);

  return (
    <div className="bg-[#f7f8f7] dark:bg-brand-navy min-h-screen pb-24 pt-20 font-sans">
      <div className="max-w-5xl mx-auto px-4">
        
        {/* Header */}
        <div className="flex justify-between items-end mb-6">
          <div>
            <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
              <Heart className="text-red-500 fill-red-500" size={24} /> Saved Items
            </h1>
            <p className="text-sm text-brand-stone mt-1">আপনার পছন্দের সবকিছু এক জায়গায়</p>
          </div>
        </div>

        {/* ✅ 64 District Progress Card */}
        {activeTab === 'checklist' && (
          <div className="bg-gradient-to-r from-brand-green to-green-700 rounded-2xl p-6 text-white shadow-lg mb-6 relative overflow-hidden">
            <div className="absolute -right-4 -top-4 opacity-20">
              <Trophy size={120} />
            </div>
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-center md:text-left">
                <p className="text-green-100 text-sm font-semibold mb-1">Your Exploration Progress</p>
                <h2 className="text-4xl font-extrabold">{visitedDistricts.length} <span className="text-xl font-normal text-green-100">/ 64 Districts</span></h2>
              </div>
              
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setShowPosterModal(true)}
                  className="bg-white text-brand-green px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-gray-100 transition shadow-md"
                >
                  <Download size={18} /> Download Map
                </button>

                <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border-4 border-white/30">
                  <span className="text-2xl font-bold">{progressPercent}%</span>
                </div>
              </div>
            </div>
            <div className="mt-4 h-2.5 bg-black/20 rounded-full overflow-hidden">
              <div className="h-full bg-yellow-400 rounded-full transition-all duration-1000" style={{ width: `${progressPercent}%` }}></div>
            </div>
          </div>
        )}

        {/* ✅ Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-800 mb-6 overflow-x-auto hide-scrollbar">
          {TABS.map(tab => (
            <button 
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setSearch(''); }}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-bold whitespace-nowrap transition border-b-2 ${
                activeTab === tab.id ? 'text-brand-green border-brand-green' : 'text-gray-500 border-transparent hover:text-brand-charcoal'
              }`}
            >
              <tab.icon size={16} /> {tab.label} 
              {tab.id !== 'checklist' && `(${savedData[tab.id]?.length || 0})`}
            </button>
          ))}
        </div>

        {/* Search & View Toggle */}
        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder={activeTab === 'checklist' ? "জেলা খুঁজুন..." : `Search in saved ${activeTab}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm outline-none focus:border-brand-green shadow-sm dark:text-white"
            />
          </div>
          
          {(activeTab === 'places' || activeTab === 'hotels') && (
            <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl p-1 shrink-0">
              <button onClick={() => setViewMode('grid')} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition ${viewMode === 'grid' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}><List size={16} /> List</button>
              <button onClick={() => setViewMode('map')} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition ${viewMode === 'map' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}><MapIcon size={16} /> Map</button>
            </div>
          )}
        </div>

        {/* ✅ Content Area */}
        {loading && activeTab !== 'checklist' ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={40} /></div>
        ) : activeTab === 'checklist' ? (
          
          <div className="space-y-3">
            {filteredDistricts.length === 0 ? (
              <div className="text-center py-10 bg-white dark:bg-gray-900 rounded-2xl"><p className="text-gray-500">কোনো জেলা খুঁজে পাওয়া যায়নি।</p></div>
            ) : (
              filteredDistricts.map((divisionData) => {
                const isExpanded = expandedDivision === divisionData.division || search.length > 0;
                const visitedInDiv = divisionData.districts.filter(d => visitedDistricts.includes(d)).length;

                return (
                  <div key={divisionData.division} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden shadow-sm">
                    <button onClick={() => setExpandedDivision(isExpanded && !search ? null : divisionData.division)} className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${visitedInDiv === divisionData.districts.length ? 'bg-brand-green text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500'}`}><MapPin size={16} /></div>
                        <div className="text-left">
                          <h3 className="font-bold text-brand-charcoal dark:text-white">{divisionData.division} Division</h3>
                          <p className="text-xs text-brand-stone">{visitedInDiv} / {divisionData.districts.length} জেলা ভিজিটেড</p>
                        </div>
                      </div>
                      {isExpanded ? <ChevronDown size={20} className="text-gray-400" /> : <ChevronRight size={20} className="text-gray-400" />}
                    </button>
                    {isExpanded && (
                      <div className="p-2 grid grid-cols-1 sm:grid-cols-2 gap-1">
                        {divisionData.districts.map(district => {
                          const isVisited = visitedDistricts.includes(district);
                          return (
                            <button key={district} onClick={() => toggleVisited(district)} className={`flex items-center justify-between p-3 rounded-xl transition ${isVisited ? 'bg-brand-green/10 border border-brand-green/30' : 'hover:bg-gray-50 dark:hover:bg-gray-800 border border-transparent'}`}>
                              <div className="flex items-center gap-3">
                                {isVisited ? <CheckCircle2 size={20} className="text-brand-green fill-brand-green/20" /> : <Circle size={20} className="text-gray-300" />}
                                <span className={`text-sm font-medium ${isVisited ? 'text-brand-green' : 'text-brand-charcoal dark:text-gray-300'}`}>{district}</span>
                              </div>
                              {isVisited && <span className="text-[10px] font-bold bg-brand-green text-white px-2 py-0.5 rounded-full">Visited</span>}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

        ) : viewMode === 'map' && (activeTab === 'places' || activeTab === 'hotels') ? (
          
          <div className="h-[60vh] w-full rounded-2xl overflow-hidden shadow-lg border border-gray-200 dark:border-gray-800 relative z-0">
            <MapContainer center={filteredItems[0]?.lat ? [filteredItems[0].lat, filteredItems[0].lng] : [23.6850, 90.3563]} zoom={7} style={{ height: '100%', width: '100%' }}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {filteredItems.map(item => (
                (item.lat && item.lng) && (
                  <Marker key={item.id} position={[item.lat, item.lng]}>
                    <Popup>
                      <div className="w-40">
                        <img src={item.coverPhoto || item.cover} className="w-full h-20 object-cover rounded-md mb-2" alt="" />
                        <h3 className="font-bold text-sm">{item.name}</h3>
                        <button onClick={(e) => handleDirections(e, item)} className="mt-2 w-full bg-brand-green text-white text-xs py-1.5 rounded-md font-bold">Get Directions</button>
                      </div>
                    </Popup>
                  </Marker>
                )
              ))}
            </MapContainer>
          </div>

        ) : (
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.length === 0 ? (
              <div className="col-span-full bg-white dark:bg-gray-900 rounded-2xl p-16 text-center border border-gray-100 dark:border-gray-800">
                <Heart size={48} className="mx-auto text-gray-300 mb-4" />
                <h3 className="text-xl font-bold text-brand-charcoal dark:text-white mb-2">কোনো সেভ করা {activeTab} নেই</h3>
                <p className="text-gray-500 text-sm mb-6">আপনি এখনো কোনো {activeTab} সেভ করেননি।</p>
                <button onClick={() => navigate(`/${activeTab === 'places' ? 'places' : activeTab}`)} className="bg-brand-green text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-800 transition">
                  Explore {activeTab}
                </button>
              </div>
            ) : (
              filteredItems.map(item => (
                <div key={item.id} className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden group relative">
                  <div className="absolute top-3 right-3 z-10 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition">
                    <button onClick={(e) => handleUnsave(e, item.id, activeTab)} className="bg-white/90 dark:bg-gray-800/90 text-red-500 p-2 rounded-full shadow hover:bg-white transition" title="Unsave"><Trash2 size={16} /></button>
                    {(activeTab === 'places' || activeTab === 'hotels') && (
                      <button onClick={(e) => handleDirections(e, item)} className="bg-brand-green text-white p-2 rounded-full shadow" title="Directions"><Navigation size={16} /></button>
                    )}
                  </div>

                  {activeTab === 'posts' ? (
                    <Link to={`/explore?post=${item.id}`} className="block">
                      <img src={item.media?.[0] || item.image} className="w-full h-48 object-cover" alt="" />
                      <div className="p-4">
                        <p className="text-sm line-clamp-2 text-brand-charcoal dark:text-gray-300">{item.caption}</p>
                        <div className="flex items-center gap-2 mt-3 text-xs text-gray-500">
                          <img src={item.authorAvatar} className="w-5 h-5 rounded-full" alt="" />
                          <span>{item.authorName}</span>
                        </div>
                      </div>
                    </Link>
                  ) : activeTab === 'blogs' ? (
                    <Link to={`/blog/${item.id}`} className="block">
                      <img src={item.coverImage || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800'} className="w-full h-48 object-cover" alt="" />
                      <div className="p-4">
                        <h3 className="font-bold text-lg text-brand-charcoal dark:text-white line-clamp-2">{item.title}</h3>
                        <p className="text-xs text-gray-500 mt-2">{item.authorName}</p>
                      </div>
                    </Link>
                  ) : activeTab === 'events' ? (
                    <Link to={`/events`} className="block">
                      <img src={item.cover} className="w-full h-48 object-cover" alt="" />
                      <div className="p-4">
                        <h3 className="font-bold text-lg text-brand-charcoal dark:text-white truncate">{item.title}</h3>
                        <p className="text-xs text-gray-500 mt-1 flex items-center gap-1"><MapPin size={12}/> {item.location}</p>
                        <p className="text-xs font-bold text-brand-orange mt-2">{item.date}</p>
                      </div>
                    </Link>
                  ) : (
                    <Link to={`/places/${item.id}`} className="block">
                      <img src={item.coverPhoto || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} className="w-full h-48 object-cover" alt="" />
                      <div className="p-4">
                        <h3 className="font-bold text-lg text-brand-charcoal dark:text-white truncate">{item.name}</h3>
                        <p className="text-xs text-gray-500 mt-1 flex items-center gap-1"><MapPin size={12}/> {item.district || item.location}</p>
                        <div className="flex justify-between items-center mt-3">
                          <span className="text-xs font-bold text-brand-orange flex items-center gap-1">⭐ {item.rating || '4.5'}</span>
                          <span className="text-xs font-bold text-brand-green">{activeTab === 'hotels' ? `৳ ${item.price}/night` : 'View Details'}</span>
                        </div>
                      </div>
                    </Link>
                  )}
                </div>
              ))
            )}
          </div>
        )}

      </div>

      {/* ✅ Poster Preview Modal with Background Selector */}
      {showPosterModal && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex flex-col items-center justify-center p-4 overflow-y-auto">
          
          <div className="w-full max-w-4xl flex justify-between items-center mb-4">
            <h2 className="text-white font-bold text-xl">Travel Map Poster Preview</h2>
            <button onClick={() => setShowPosterModal(false)} className="text-white bg-red-500 p-2 rounded-full hover:bg-red-600 transition">
              <X size={24} />
            </button>
          </div>

          {/* ✅ Background Selector */}
          <div className="w-full max-w-4xl bg-gray-800 rounded-xl p-4 mb-4">
            <p className="text-white font-semibold text-sm mb-3">পোস্টারের ব্যাকগ্রাউন্ড সিলেক্ট করুন:</p>
            
            <div className="flex flex-wrap gap-3 mb-3">
              {['#f7f3e8', '#ffffff', '#e8f5e9', '#fff3e0', '#fce4ec', '#e3f2fd', '#f3e5f5'].map((color) => (
                <button
                  key={color}
                  onClick={() => setPosterBg(color)}
                  className={`w-10 h-10 rounded-full border-2 transition ${posterBg === color ? 'border-brand-green ring-2 ring-brand-green' : 'border-gray-600'}`}
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="কাস্টম ব্যাকগ্রাউন্ড ইমেজ URL (ঐচ্ছিক)"
                value={customBgImage}
                onChange={(e) => setCustomBgImage(e.target.value)}
                className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-green"
              />
            </div>
          </div>

          <div className="overflow-auto max-h-[55vh] w-full flex justify-center bg-gray-100 p-4 rounded-xl shadow-2xl">
            <div className="scale-[0.4] sm:scale-[0.5] md:scale-[0.6] origin-top">
              <TravelMapPoster 
                ref={posterRef} 
                profile={profile} 
                visitedDistricts={visitedDistricts}
                bgColor={posterBg}
                bgImage={customBgImage}
              />
            </div>
          </div>

          <button 
            onClick={downloadPoster}
            className="mt-6 bg-brand-green text-white px-8 py-3.5 rounded-xl font-bold text-lg flex items-center gap-2 shadow-[0_4px_20px_rgba(22,163,74,0.4)] hover:bg-green-800 hover:scale-105 transition"
          >
            <Download size={22} /> ডাউনলোড করুন (PNG)
          </button>
        </div>
      )}

    </div>
  );
}