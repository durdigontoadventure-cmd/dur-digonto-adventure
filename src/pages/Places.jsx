import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, MapPin, Star, Heart, Navigation, Loader2, 
  Map as MapIcon, List, CheckCircle2, Filter, Flame, User,
  Sparkles, Clock, TrendingUp, Compass, Award, ChevronRight
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { collection, query, where, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { bangladeshData } from '../data/bangladeshData';
import toast from 'react-hot-toast';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const CATEGORIES = [
  { id: 'all', label: 'All Places', icon: '🌍' },
  { id: 'Hill', label: 'Hill & Mountains', icon: '⛰️' },
  { id: 'Beach', label: 'Sea & Beach', icon: '🏖️' },
  { id: 'Waterfall', label: 'Waterfalls', icon: '💧' },
  { id: 'Forest', label: 'Forest & Nature', icon: '🌲' },
  { id: 'Historical', label: 'Historical', icon: '🏛️' },
  { id: 'Haor', label: 'Haor & River', icon: '🚣' },
  { id: 'Resort', label: 'Resort & Hotel', icon: '🏨' },
  { id: 'Other', label: 'Other Places', icon: '📌' },
];

const DIVISIONS = ['Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Barishal', 'Sylhet', 'Rangpur', 'Mymensingh'];

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * (Math.PI/180)) * Math.cos(lat2 * (Math.PI/180)) * Math.sin(dLon/2) * Math.sin(dLon/2);
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))).toFixed(1);
};

export default function Places() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [placesData, setPlacesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [nearbyMode, setNearbyMode] = useState(false);
  const [currentPos, setCurrentPos] = useState(null);
  const [selectedDivision, setSelectedDivision] = useState('all');
  const [activeSection, setActiveSection] = useState('all'); // 'all', 'hidden-gems', 'recent', 'top-rated'

  useEffect(() => {
    try {
      const q = query(
        collection(db, 'destinations'), 
        where('status', '==', 'approved')
      );
      
      const unsub = onSnapshot(q, (snap) => {
        setPlacesData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        setLoading(false);
      }, (error) => {
        console.error("Error fetching places:", error);
        setLoading(false);
      });
      
      return () => unsub();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCurrentPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => console.log('GPS not available')
      );
    }
  }, []);

  const savedSpots = profile?.savedSpots || [];
  const visitedSpots = profile?.visitedSpots || [];
  
  const toggleSave = async (e, id) => {
    e.preventDefault(); e.stopPropagation();
    if (!user) return toast.error('লগইন করুন');
    await updateDoc(doc(db, 'users', user.uid), {
      savedSpots: savedSpots.includes(id) ? arrayRemove(id) : arrayUnion(id),
    });
    toast.success(savedSpots.includes(id) ? 'সেভ থেকে সরানো হয়েছে' : 'সেভ করা হয়েছে ❤️');
  };

  const toggleVisited = async (e, id) => {
    e.preventDefault(); e.stopPropagation();
    if (!user) return toast.error('লগইন করুন');
    await updateDoc(doc(db, 'users', user.uid), {
      visitedSpots: visitedSpots.includes(id) ? arrayRemove(id) : arrayUnion(id),
    });
    toast.success(visitedSpots.includes(id) ? 'ভিজিটেড লিস্ট থেকে সরানো হয়েছে' : 'অভিনন্দন! নতুন ব্যাজ আনলক হয়েছে 🏅');
  };

  let filtered = placesData.filter((s) => {
    const matchCat = activeCategory === 'all' || s.category?.toLowerCase().includes(activeCategory.toLowerCase());
    const matchSearch = (s.name?.toLowerCase().includes(search.toLowerCase())) || 
                        (s.district?.toLowerCase().includes(search.toLowerCase())) ||
                        (s.division?.toLowerCase().includes(search.toLowerCase()));
    const matchDivision = selectedDivision === 'all' || s.division?.toLowerCase() === selectedDivision.toLowerCase();
    return matchCat && matchSearch && matchDivision;
  });

  if (nearbyMode && currentPos) {
    filtered = filtered.map(spot => ({ 
      ...spot, 
      distance: calculateDistance(currentPos.lat, currentPos.lng, spot.lat, spot.lng) 
    })).sort((a, b) => (a.distance || 9999) - (b.distance || 9999));
  }

  // ✅ সেকশন ভিত্তিক ফিল্টার
  const getSectionPlaces = () => {
    if (activeSection === 'hidden-gems') {
      return [...filtered].sort((a, b) => (a.rating || 0) - (b.rating || 0)).slice(0, 6);
    }
    if (activeSection === 'recent') {
      return [...filtered].sort((a, b) => {
        const dateA = a.createdAt?.toMillis?.() || 0;
        const dateB = b.createdAt?.toMillis?.() || 0;
        return dateB - dateA;
      }).slice(0, 6);
    }
    if (activeSection === 'top-rated') {
      return [...filtered].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 6);
    }
    return filtered;
  };

  const trendingPlaces = placesData.filter(p => (p.rating || 0) >= 4.5).slice(0, 5);
  const hiddenGems = [...placesData].sort((a, b) => (a.rating || 0) - (b.rating || 0)).slice(0, 6);
  const recentlyAdded = [...placesData].sort((a, b) => {
    const dateA = a.createdAt?.toMillis?.() || 0;
    const dateB = b.createdAt?.toMillis?.() || 0;
    return dateB - dateA;
  }).slice(0, 6);
  const topRated = [...placesData].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 6);

  if (loading) return (
    <div className="flex justify-center items-center min-h-screen bg-[#f7f8f7] dark:bg-brand-navy">
      <Loader2 className="animate-spin text-brand-green" size={40} />
    </div>
  );

  return (
    <div className="bg-[#f7f8f7] dark:bg-brand-navy min-h-screen pb-24 font-sans">
      
      {/* ✅ Trending Destinations */}
      {!search && activeCategory === 'all' && !nearbyMode && trendingPlaces.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 pt-6">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-3">
            <Flame className="text-orange-500" /> Trending Destinations
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
            {trendingPlaces.map(spot => (
              <div key={spot.id} onClick={() => navigate(`/places/${spot.id}`)} className="min-w-[200px] h-[260px] rounded-2xl relative overflow-hidden cursor-pointer group shadow-md">
                <img src={spot.coverPhoto || spot.image || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} alt="" className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <h3 className="font-bold text-lg leading-tight">{spot.name}</h3>
                  <p className="text-xs flex items-center gap-1 mt-1"><MapPin size={12} /> {spot.district}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ✅ Hidden Gems */}
      {!search && activeCategory === 'all' && !nearbyMode && hiddenGems.length > 0 && (
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-3">
            <Sparkles className="text-purple-500" /> Hidden Gems (কম পরিচিত সুন্দর জায়গা)
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
            {hiddenGems.map(spot => (
              <div key={spot.id} onClick={() => navigate(`/places/${spot.id}`)} className="min-w-[180px] h-[220px] rounded-2xl relative overflow-hidden cursor-pointer group shadow-md">
                <img src={spot.coverPhoto || spot.image || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} alt="" className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <h3 className="font-bold text-sm leading-tight truncate">{spot.name}</h3>
                  <p className="text-[10px] flex items-center gap-1 mt-1"><MapPin size={10} /> {spot.district}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ✅ Recently Added */}
      {!search && activeCategory === 'all' && !nearbyMode && recentlyAdded.length > 0 && (
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-3">
            <Clock className="text-blue-500" /> Recently Added Places
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
            {recentlyAdded.map(spot => (
              <div key={spot.id} onClick={() => navigate(`/places/${spot.id}`)} className="min-w-[180px] h-[220px] rounded-2xl relative overflow-hidden cursor-pointer group shadow-md">
                <img src={spot.coverPhoto || spot.image || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} alt="" className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <h3 className="font-bold text-sm leading-tight truncate">{spot.name}</h3>
                  <p className="text-[10px] flex items-center gap-1 mt-1"><MapPin size={10} /> {spot.district}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ✅ Top Rated */}
      {!search && activeCategory === 'all' && !nearbyMode && topRated.length > 0 && (
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-3">
            <Award className="text-yellow-500" /> Top Rated Places
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
            {topRated.map(spot => (
              <div key={spot.id} onClick={() => navigate(`/places/${spot.id}`)} className="min-w-[180px] h-[220px] rounded-2xl relative overflow-hidden cursor-pointer group shadow-md">
                <img src={spot.coverPhoto || spot.image || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} alt="" className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                  <Star size={10} className="fill-yellow-400 text-yellow-400" /> {spot.rating || '4.5'}
                </div>
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <h3 className="font-bold text-sm leading-tight truncate">{spot.name}</h3>
                  <p className="text-[10px] flex items-center gap-1 mt-1"><MapPin size={10} /> {spot.district}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ✅ Explore by Division */}
      {!search && activeCategory === 'all' && !nearbyMode && (
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-3">
            <Compass className="text-brand-green" /> Explore by Division
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide">
            <button 
              onClick={() => setSelectedDivision('all')} 
              className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition ${selectedDivision === 'all' ? 'bg-brand-green text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}
            >
              সব বিভাগ
            </button>
            {DIVISIONS.map(div => (
              <button 
                key={div}
                onClick={() => setSelectedDivision(div)} 
                className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition ${selectedDivision === div ? 'bg-brand-green text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}
              >
                {div}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ✅ Sticky Search & Filter Bar */}
      <div className="sticky top-16 z-30 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 px-4 py-3 mt-4">
        <div className="max-w-6xl mx-auto flex flex-col gap-3">
          <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="flex items-center gap-2 w-full md:w-auto flex-1">
              <div className="relative flex-1 md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-stone" size={18} />
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="স্পট, জেলা বা বিভাগ খুঁজুন..." className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <button onClick={() => setNearbyMode(!nearbyMode)} className={`p-2.5 rounded-xl border flex items-center gap-2 transition font-semibold text-sm ${nearbyMode ? 'bg-brand-green text-white border-brand-green' : 'bg-gray-100 dark:bg-gray-800 text-brand-charcoal dark:text-white border-transparent'}`}>
                <Navigation size={18} /> <span className="hidden sm:inline">Nearby</span>
              </button>
            </div>
            <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl p-1 self-end md:self-auto">
              <button onClick={() => setViewMode('grid')} className={`p-2 rounded-lg transition ${viewMode === 'grid' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}><List size={18} /></button>
              <button onClick={() => setViewMode('map')} className={`p-2 rounded-lg transition ${viewMode === 'map' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}><MapIcon size={18} /></button>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            <Filter size={16} className="text-gray-400 min-w-max" />
            {CATEGORIES.map(cat => (
              <button key={cat.id} onClick={() => setActiveCategory(cat.id)} className={`whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${activeCategory === cat.id ? 'bg-brand-green text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}>
                {cat.icon} {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 pt-6">
        {viewMode === 'map' && (
          <div className="h-[70vh] w-full rounded-2xl overflow-hidden shadow-lg border border-gray-200 dark:border-gray-800 relative z-0">
            <MapContainer center={currentPos ? [currentPos.lat, currentPos.lng] : [23.6850, 90.3563]} zoom={currentPos ? 10 : 7} style={{ height: '100%', width: '100%' }}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {filtered.map((spot) => (
                <Marker key={spot.id} position={[spot.lat || 23.68, spot.lng || 90.35]}>
                  <Popup>
                    <div className="w-48">
                      <img src={spot.coverPhoto || spot.image || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} className="w-full h-24 object-cover rounded-md mb-2" alt="" />
                      <h3 className="font-bold text-sm m-0">{spot.name}</h3>
                      <p className="text-xs text-gray-500 m-0">{spot.district}</p>
                      <button onClick={() => navigate(`/places/${spot.id}`)} className="mt-2 w-full bg-brand-green text-white text-xs py-1.5 rounded-md font-bold">View Details</button>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        )}

        {viewMode === 'grid' && (
          filtered.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((spot) => (
                <div key={spot.id} onClick={() => navigate(`/places/${spot.id}`)} className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden group hover:shadow-md transition cursor-pointer">
                  <div className="aspect-video overflow-hidden relative">
                    <img src={spot.coverPhoto || spot.image || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" alt={spot.name} />
                    
                    <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
                      <div className="flex flex-col gap-1">
                        {spot.featured && <span className="bg-yellow-500 text-white text-[10px] font-bold px-2 py-1 rounded-full">⭐ Featured</span>}
                        {visitedSpots.includes(spot.id) && <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1"><CheckCircle2 size={10} /> Visited</span>}
                        {spot.distance && nearbyMode && <span className="bg-black/60 text-white text-[10px] font-bold px-2 py-1 rounded-full">{spot.distance} KM</span>}
                      </div>
                      <button onClick={(e) => toggleSave(e, spot.id)} className="p-2 bg-black/50 backdrop-blur rounded-full text-white hover:bg-black/70"><Heart size={16} className={savedSpots.includes(spot.id) ? 'fill-red-500 text-red-500' : ''} /></button>
                    </div>
                  </div>

                  <div className="p-4">
                    <h3 className="font-bold text-lg text-brand-charcoal dark:text-white truncate">{spot.name}</h3>
                    <p className="text-xs text-brand-stone flex items-center gap-1 mt-1"><MapPin size={12} /> {spot.district} {spot.division && `, ${spot.division}`}</p>
                    <p className="text-sm text-brand-stone mt-2 line-clamp-2">{spot.shortDescription || 'বিস্তারিত দেখতে ক্লিক করুন'}</p>
                    
                    <div className="mt-4 pt-3 border-t border-brand-cloud dark:border-gray-800 flex justify-between items-center">
                      <span className="text-xs text-brand-orange font-bold flex items-center gap-1"><Star size={12} className="fill-brand-orange" /> {spot.rating || 'New'}</span>
                      <span className="text-xs text-gray-500 flex items-center gap-1"><User size={12}/> {spot.authorName || 'Admin'}</span>
                    </div>

                    <div className="flex gap-2 mt-3">
                      <button onClick={(e) => toggleVisited(e, spot.id)} className={`w-full py-2 rounded-xl text-xs font-bold border transition ${visitedSpots.includes(spot.id) ? 'bg-blue-50 border-blue-200 text-blue-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                        {visitedSpots.includes(spot.id) ? 'Visited' : 'Check-in'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-10 text-center text-gray-500 border border-gray-100 dark:border-gray-800 flex flex-col items-center">
              <MapPin size={48} className="text-gray-300 mb-4" />
              <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">কোনো স্পট পাওয়া যায়নি!</h3>
              <p className="text-sm mt-1">অন্য কোনো ক্যাটাগরি বা নাম দিয়ে সার্চ করুন।</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}