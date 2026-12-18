import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  collection, query, where, onSnapshot, getDocs, doc,
  updateDoc, arrayUnion, arrayRemove
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import {
  Search, MapPin, Star, Heart, Navigation, Loader2, Hotel as HotelIcon,
  Map as MapIcon, List, Filter, Wifi, UtensilsCrossed, Car, Waves,
  Dumbbell, Clock, DollarSign, Users, Bed, ChevronRight, SlidersHorizontal,
  CheckCircle2, X, Phone, Mail, Globe, ShieldCheck, Flame, TrendingUp
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import toast from 'react-hot-toast';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const HOTEL_TYPES = [
  { id: 'all', label: 'All Hotels', icon: '🏨' },
  { id: 'luxury', label: 'Luxury', icon: '⭐' },
  { id: 'resort', label: 'Resort', icon: '🏖️' },
  { id: 'budget', label: 'Budget', icon: '💰' },
  { id: 'guesthouse', label: 'Guest House', icon: '🏠' },
  { id: 'homestay', label: 'Homestay', icon: '🏡' },
  { id: 'cottage', label: 'Cottage', icon: '🛖' },
  { id: 'camping', label: 'Camping', icon: '⛺' },
];

const PRICE_RANGES = [
  { id: 'all', label: 'All Prices', min: 0, max: Infinity },
  { id: 'under-2000', label: 'Under ৳2,000', min: 0, max: 2000 },
  { id: '2000-5000', label: '৳2,000 - ৳5,000', min: 2000, max: 5000 },
  { id: '5000-10000', label: '৳5,000 - ৳10,000', min: 5000, max: 10000 },
  { id: 'above-10000', label: 'Above ৳10,000', min: 10000, max: Infinity },
];

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * (Math.PI/180)) * Math.cos(lat2 * (Math.PI/180)) * Math.sin(dLon/2) * Math.sin(dLon/2);
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))).toFixed(1);
};

export default function Hotels() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeType, setActiveType] = useState('all');
  const [priceRange, setPriceRange] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [nearbyMode, setNearbyMode] = useState(false);
  const [currentPos, setCurrentPos] = useState(null);
  const [selectedHotel, setSelectedHotel] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [sortBy, setSortBy] = useState('rating');

  // ✅ হোটেল লোড
  useEffect(() => {
    setLoading(true);
    try {
      const q = query(
        collection(db, 'hotels'),
        where('status', '==', 'approved')
      );

      const unsub = onSnapshot(q, (snap) => {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setHotels(data);
        setLoading(false);
      }, (error) => {
        console.error("Error fetching hotels:", error);
        setLoading(false);
      });

      return () => unsub();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  }, []);

  // ✅ GPS লোকেশন
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCurrentPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => console.log('GPS not available')
      );
    }
  }, []);

  const savedHotels = profile?.savedHotels || [];

  // ✅ সেভ/আনসেভ
  const toggleSave = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return toast.error('লগইন করুন');
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        savedHotels: savedHotels.includes(id) ? arrayRemove(id) : arrayUnion(id),
      });
      toast.success(savedHotels.includes(id) ? 'সেভ থেকে সরানো হয়েছে' : 'সেভ করা হয়েছে ❤️');
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ ফিল্টার ও সার্চ
  let filtered = hotels.filter((h) => {
    const matchType = activeType === 'all' || h.type === activeType;
    const matchSearch =
      h.name?.toLowerCase().includes(search.toLowerCase()) ||
      h.district?.toLowerCase().includes(search.toLowerCase()) ||
      h.area?.toLowerCase().includes(search.toLowerCase()) ||
      h.division?.toLowerCase().includes(search.toLowerCase());

    const range = PRICE_RANGES.find(r => r.id === priceRange) || PRICE_RANGES[0];
    const hotelPrice = h.roomTypes?.[0]?.price || h.price || 0;
    const matchPrice = hotelPrice >= range.min && hotelPrice <= range.max;

    return matchType && matchSearch && matchPrice;
  });

  // ✅ Nearby
  if (nearbyMode && currentPos) {
    filtered = filtered
      .map(h => ({
        ...h,
        distance: calculateDistance(currentPos.lat, currentPos.lng, h.lat, h.lng)
      }))
      .sort((a, b) => (a.distance || 9999) - (b.distance || 9999));
  }

  // ✅ Sorting
  if (sortBy === 'rating') {
    filtered = [...filtered].sort((a, b) => (b.userRating || b.rating || 0) - (a.userRating || a.rating || 0));
  } else if (sortBy === 'price-low') {
    filtered = [...filtered].sort((a, b) => (a.roomTypes?.[0]?.price || 0) - (b.roomTypes?.[0]?.price || 0));
  } else if (sortBy === 'price-high') {
    filtered = [...filtered].sort((a, b) => (b.roomTypes?.[0]?.price || 0) - (a.roomTypes?.[0]?.price || 0));
  }

  const trendingHotels = hotels.filter(h => h.trending).slice(0, 5);
  const featuredHotels = hotels.filter(h => h.featured).slice(0, 6);

  const openDetail = (hotel) => {
    setSelectedHotel(hotel);
    setShowDetailModal(true);
  };

  const handleDirections = (hotel) => {
    if (!hotel.lat || !hotel.lng) return toast.error('লোকেশন পাওয়া যায়নি');
    navigate('/tracking', {
      state: { destination: { lat: hotel.lat, lng: hotel.lng, name: hotel.name } }
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-[#f7f8f7] dark:bg-brand-navy">
        <Loader2 className="animate-spin text-brand-green" size={40} />
      </div>
    );
  }

  return (
    <div className="bg-[#f7f8f7] dark:bg-brand-navy min-h-screen pb-24 pt-20 font-sans">
      
      {/* Header */}
      <div className="max-w-6xl mx-auto px-4 mb-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <HotelIcon className="text-brand-green" /> Hotels & Resorts
            </h1>
            <p className="text-sm text-gray-500 mt-1">আপনার আরামদায়ক থাকার জায়গা খুঁজুন</p>
          </div>
          {user && (
            <button
              onClick={() => navigate('/destinations/add')}
              className="bg-brand-green text-white px-4 py-2.5 rounded-xl font-semibold text-sm hover:bg-green-700 transition flex items-center gap-2"
            >
              <HotelIcon size={16} /> হোটেল যোগ করুন
            </button>
          )}
        </div>
      </div>

      {/* Trending Hotels */}
      {!search && activeType === 'all' && trendingHotels.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 mb-6">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-3">
            <Flame className="text-orange-500" /> Trending Hotels
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
            {trendingHotels.map(hotel => (
              <div
                key={hotel.id}
                onClick={() => openDetail(hotel)}
                className="min-w-[240px] h-[180px] rounded-2xl relative overflow-hidden cursor-pointer group shadow-md"
              >
                <img
                  src={hotel.coverPhoto || hotel.image || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'}
                  alt=""
                  className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <h3 className="font-bold text-base leading-tight">{hotel.name}</h3>
                  <p className="text-xs flex items-center gap-1 mt-1 opacity-90">
                    <MapPin size={12} /> {hotel.district}
                  </p>
                </div>
                <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                  <Star size={10} className="fill-yellow-400 text-yellow-400" />
                  {hotel.userRating || hotel.rating || '4.5'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Featured Hotels */}
      {!search && activeType === 'all' && featuredHotels.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 mb-6">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-3">
            <Star className="text-yellow-500" /> Featured Hotels
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredHotels.map(hotel => (
              <div
                key={hotel.id}
                onClick={() => openDetail(hotel)}
                className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden cursor-pointer group hover:shadow-md transition"
              >
                <div className="aspect-video overflow-hidden relative">
                  <img
                    src={hotel.coverPhoto || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'}
                    alt=""
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <span className="absolute top-2 left-2 bg-yellow-500 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1">
                    <Star size={10} className="fill-white" /> Featured
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-base text-gray-800 dark:text-white truncate">{hotel.name}</h3>
                  <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                    <MapPin size={12} /> {hotel.district}
                  </p>
                  <div className="flex justify-between items-center mt-3">
                    <span className="text-sm font-bold text-brand-green">
                      ৳ {hotel.roomTypes?.[0]?.price || hotel.price || 'N/A'}/night
                    </span>
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Star size={12} className="fill-yellow-400 text-yellow-400" /> {hotel.userRating || hotel.rating || '4.5'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="sticky top-16 z-30 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 px-4 py-3 mb-6">
        <div className="max-w-6xl mx-auto flex flex-col gap-3">
          <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="flex items-center gap-2 w-full md:w-auto flex-1">
              <div className="relative flex-1 md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="হোটেল, জেলা বা এলাকা খুঁজুন..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green"
                />
              </div>
              <button
                onClick={() => setNearbyMode(!nearbyMode)}
                className={`p-2.5 rounded-xl border flex items-center gap-2 transition font-semibold text-sm ${nearbyMode ? 'bg-brand-green text-white border-brand-green' : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-white border-transparent'}`}
              >
                <Navigation size={18} /> <span className="hidden sm:inline">Nearby</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
              >
                <option value="rating">সর্বোচ্চ রেটিং</option>
                <option value="price-low">কম দাম</option>
                <option value="price-high">বেশি দাম</option>
              </select>

              <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-lg transition ${viewMode === 'grid' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}
                >
                  <List size={18} />
                </button>
                <button
                  onClick={() => setViewMode('map')}
                  className={`p-2 rounded-lg transition ${viewMode === 'map' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500'}`}
                >
                  <MapIcon size={18} />
                </button>
              </div>
            </div>
          </div>

          {/* Type Filters */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            <Filter size={16} className="text-gray-400 min-w-max" />
            {HOTEL_TYPES.map(type => (
              <button
                key={type.id}
                onClick={() => setActiveType(type.id)}
                className={`whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  activeType === type.id
                    ? 'bg-brand-green text-white shadow-md'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                }`}
              >
                {type.icon} {type.label}
              </button>
            ))}
          </div>

          {/* Price Range */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            <DollarSign size={16} className="text-gray-400 min-w-max" />
            {PRICE_RANGES.map(range => (
              <button
                key={range.id}
                onClick={() => setPriceRange(range.id)}
                className={`whitespace-nowrap px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  priceRange === range.id
                    ? 'bg-brand-green text-white shadow-md'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4">
        {viewMode === 'map' && (
          <div className="h-[70vh] w-full rounded-2xl overflow-hidden shadow-lg border border-gray-200 dark:border-gray-800 relative z-0">
            <MapContainer
              center={currentPos ? [currentPos.lat, currentPos.lng] : [23.6850, 90.3563]}
              zoom={currentPos ? 10 : 7}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {filtered.map(hotel => (
                hotel.lat && hotel.lng && (
                  <Marker key={hotel.id} position={[hotel.lat, hotel.lng]}>
                    <Popup>
                      <div className="w-48">
                        <img
                          src={hotel.coverPhoto || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400'}
                          alt=""
                          className="w-full h-24 object-cover rounded-md mb-2"
                        />
                        <h3 className="font-bold text-sm m-0">{hotel.name}</h3>
                        <p className="text-xs text-gray-500 m-0">{hotel.district}</p>
                        <p className="text-xs font-bold text-brand-green mt-1">
                          ৳ {hotel.roomTypes?.[0]?.price || hotel.price || 'N/A'}/night
                        </p>
                        <button
                          onClick={() => openDetail(hotel)}
                          className="mt-2 w-full bg-brand-green text-white text-xs py-1.5 rounded-md font-bold"
                        >
                          View Details
                        </button>
                      </div>
                    </Popup>
                  </Marker>
                )
              ))}
            </MapContainer>
          </div>
        )}

        {viewMode === 'grid' && (
          filtered.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map(hotel => (
                <div
                  key={hotel.id}
                  onClick={() => openDetail(hotel)}
                  className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden group hover:shadow-md transition cursor-pointer"
                >
                  <div className="aspect-video overflow-hidden relative">
                    <img
                      src={hotel.coverPhoto || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'}
                      alt={hotel.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
                      <div className="flex flex-col gap-1">
                        {hotel.featured && (
                          <span className="bg-yellow-500 text-white text-[10px] font-bold px-2 py-1 rounded-full">
                            ⭐ Featured
                          </span>
                        )}
                        {nearbyMode && hotel.distance && (
                          <span className="bg-black/60 text-white text-[10px] font-bold px-2 py-1 rounded-full">
                            {hotel.distance} KM
                          </span>
                        )}
                      </div>
                      <button
                        onClick={(e) => toggleSave(e, hotel.id)}
                        className="p-2 bg-black/50 backdrop-blur rounded-full text-white hover:bg-black/70"
                      >
                        <Heart size={16} className={savedHotels.includes(hotel.id) ? 'fill-red-500 text-red-500' : ''} />
                      </button>
                    </div>
                  </div>

                  <div className="p-4">
                    <h3 className="font-bold text-lg text-gray-800 dark:text-white truncate">{hotel.name}</h3>
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                      <MapPin size={12} /> {hotel.area || hotel.district} {hotel.division && `, ${hotel.division}`}
                    </p>
                    <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                      {hotel.shortDescription || 'আরামদায়ক থাকার ব্যবস্থা'}
                    </p>

                    <div className="flex flex-wrap gap-1 mt-3">
                      {hotel.amenities?.slice(0, 3).map((a, i) => (
                        <span key={i} className="text-[10px] bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">
                          {a}
                        </span>
                      ))}
                      {hotel.amenities?.length > 3 && (
                        <span className="text-[10px] text-gray-500">+{hotel.amenities.length - 3}</span>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center">
                      <span className="text-sm font-bold text-brand-green">
                        ৳ {hotel.roomTypes?.[0]?.price || hotel.price || 'N/A'}<span className="text-xs font-normal text-gray-500">/night</span>
                      </span>
                      <span className="text-xs text-yellow-600 font-bold flex items-center gap-1">
                        <Star size={12} className="fill-yellow-400 text-yellow-400" /> {hotel.userRating || hotel.rating || '4.5'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-10 text-center text-gray-500 border border-gray-100 dark:border-gray-800 flex flex-col items-center">
              <HotelIcon size={48} className="text-gray-300 mb-4" />
              <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">কোনো হোটেল পাওয়া যায়নি!</h3>
              <p className="text-sm mt-1">অন্য কোনো ফিল্টার বা নাম দিয়ে সার্চ করুন।</p>
            </div>
          )
        )}
      </div>

      {/* ✅ Detail Modal */}
      {showDetailModal && selectedHotel && (
        <div
          className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowDetailModal(false)}
        >
          <div
            className="bg-white dark:bg-gray-900 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Cover Image */}
            <div className="relative h-64">
              <img
                src={selectedHotel.coverPhoto || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200'}
                alt={selectedHotel.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <button
                onClick={() => setShowDetailModal(false)}
                className="absolute top-3 right-3 bg-black/60 text-white p-2 rounded-full hover:bg-black/80"
              >
                <X size={20} />
              </button>
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <h2 className="text-2xl font-extrabold">{selectedHotel.name}</h2>
                <p className="text-sm flex items-center gap-1 mt-1 opacity-90">
                  <MapPin size={14} /> {selectedHotel.area || selectedHotel.district}
                </p>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {/* Rating & Type */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-brand-green text-white text-xs font-bold px-3 py-1 rounded-full">
                  {selectedHotel.type || 'Hotel'}
                </span>
                <span className="bg-yellow-100 text-yellow-700 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                  <Star size={12} className="fill-yellow-500 text-yellow-500" />
                  {selectedHotel.userRating || selectedHotel.rating || '4.5'} ({selectedHotel.totalReviews || 0} reviews)
                </span>
              </div>

              {/* Description */}
              {selectedHotel.description && (
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-white mb-2">বর্ণনা</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-wrap">
                    {selectedHotel.description}
                  </p>
                </div>
              )}

              {/* Room Types */}
              {selectedHotel.roomTypes?.length > 0 && (
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
                    <Bed size={18} /> রুমের ধরন
                  </h3>
                  <div className="space-y-2">
                    {selectedHotel.roomTypes.map((room, idx) => (
                      <div key={idx} className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl flex justify-between items-center">
                        <div>
                          <p className="font-semibold text-gray-800 dark:text-white">{room.name}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            {room.capacity} জন • {room.amenities?.join(', ') || 'Basic'}
                          </p>
                        </div>
                        <p className="font-bold text-brand-green text-lg">৳ {room.price}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Amenities */}
              {selectedHotel.amenities?.length > 0 && (
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-white mb-3">সুবিধাসমূহ</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedHotel.amenities.map((a, idx) => (
                      <span key={idx} className="text-xs bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 px-3 py-1.5 rounded-full font-medium">
                        ✓ {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Contact */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedHotel.phone && (
                  <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl flex items-center gap-2">
                    <Phone size={16} className="text-brand-green" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{selectedHotel.phone}</span>
                  </div>
                )}
                {selectedHotel.email && (
                  <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl flex items-center gap-2">
                    <Mail size={16} className="text-brand-green" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{selectedHotel.email}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col md:flex-row gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
                <button
                  onClick={() => handleDirections(selectedHotel)}
                  className="flex-1 bg-brand-green text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-700 transition"
                >
                  <Navigation size={18} /> Get Directions
                </button>
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    navigate(`/hotel/${selectedHotel.id}`);
                  }}
                  className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 transition"
                >
                  <Eye size={18} /> Full Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}