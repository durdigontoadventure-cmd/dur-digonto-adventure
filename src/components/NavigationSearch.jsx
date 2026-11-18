import { useState, useEffect, useRef } from 'react';
import { Search, X, Navigation, MapPin, Loader2, Clock, Car, Footprints, Bike } from 'lucide-react';
import toast from 'react-hot-toast';

const TRAVEL_MODES = [
  { id: 'driving', icon: Car, label: 'Car' },
  { id: 'walking', icon: Footprints, label: 'Walk' },
  { id: 'cycling', icon: Bike, label: 'Bike' },
];

export default function NavigationSearch({ currentPos, onRouteFound, onClear }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [mode, setMode] = useState('driving'); // Car, Walk, Bike
  const [recentSearches, setRecentSearches] = useState([]);
  
  const searchTimeout = useRef(null);
  const dropdownRef = useRef(null);

  // ক্লিক আউটসাইড ড্রপডাউন বন্ধ করা
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ✅ লাইভ সার্চ (Auto-suggestions)
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    if (searchTimeout.current) clearTimeout(searchTimeout.current);

    searchTimeout.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`);
        const data = await res.json();
        setResults(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }, 500);

    return () => clearTimeout(searchTimeout.current);
  }, [query]);

  // ✅ রুট তৈরি করা (OSRM API)
  const calculateRoute = async (destLat, destLng, destName) => {
    if (!currentPos) return toast.error('আপনার লোকেশন পাওয়া যাচ্ছে না');
    
    setLoading(true);
    setShowDropdown(false);
    
    try {
      // OSRM API Call (Open Source Routing Machine)
      const res = await fetch(`https://router.project-osrm.org/route/v1/${mode}/${currentPos.lng},${currentPos.lat};${destLng},${destLat}?overview=full&geometries=geojson`);
      const data = await res.json();

      if (data.routes && data.routes.length > 0) {
        // কনভার্ট GeoJSON coordinates to Leaflet array [lat, lng]
        const coords = data.routes[0].geometry.coordinates.map(coord => [coord[1], coord[0]]);
        const distance = (data.routes[0].distance / 1000).toFixed(1);
        const duration = Math.round(data.routes[0].duration / 60);

        onRouteFound({
          coords,
          destination: [destLat, destLng],
          name: destName,
          distance,
          duration
        });

        // সাম্প্রতিক সার্চে সেভ করা
        const newRecent = [{ name: destName, lat: destLat, lng: destLng }, ...recentSearches.filter(r => r.name !== destName)].slice(0, 3);
        setRecentSearches(newRecent);
        localStorage.setItem('recent_searches', JSON.stringify(newRecent));

        toast.success(`রুট পাওয়া গেছে: ${distance} কিমি, ${duration} মিনিট`);
      }
    } catch (err) {
      toast.error('রুট বের করা যাচ্ছে না। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setShowDropdown(false);
    onClear();
  };

  return (
    <div className="absolute top-4 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:w-[400px] z-50" ref={dropdownRef}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
        
        {/* Search Input */}
        <div className="flex items-center p-3 gap-3">
          <Search className="text-gray-400 shrink-0" size={20} />
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setShowDropdown(true); }}
            onFocus={() => setShowDropdown(true)}
            placeholder="কোথায় যেতে চান?"
            className="flex-1 bg-transparent outline-none text-base font-medium text-brand-charcoal dark:text-white placeholder:text-gray-400"
          />
          
          {query && (
            <button onClick={handleClear} className="p-1 bg-gray-100 dark:bg-gray-800 rounded-full text-gray-500 hover:text-red-500 transition">
              <X size={16} />
            </button>
          )}

          <button 
            onClick={() => {
              if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition((pos) => {
                  setQuery('আমার লোকেশন');
                  // এখানে বর্তমান লোকেশন থেকে রুট বের করার লজিক বসতে পারে
                });
              }
            }} 
            className="p-2 text-brand-blue hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-full transition"
          >
            <Navigation size={18} />
          </button>
        </div>

        {/* Dropdown Menu */}
        {showDropdown && (query || recentSearches.length > 0) && (
          <div className="border-t dark:border-gray-800 bg-white dark:bg-gray-900 max-h-[60vh] overflow-y-auto">
            
            {/* Recent Searches */}
            {!query && recentSearches.length > 0 && (
              <div className="p-2">
                <p className="text-xs font-bold text-gray-500 mb-2 px-2 flex items-center gap-2"><Clock size={12}/> সাম্প্রতিক সার্চ</p>
                {recentSearches.map((r, i) => (
                  <button key={i} onClick={() => calculateRoute(r.lat, r.lng, r.name)} className="w-full text-left p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg flex items-center gap-3 transition">
                    <MapPin size={16} className="text-gray-400" />
                    <span className="text-sm text-brand-charcoal dark:text-gray-300 truncate">{r.name}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Live Results */}
            {query && (
              <div className="p-2">
                {loading ? (
                  <div className="flex justify-center py-4"><Loader2 className="animate-spin text-brand-green" size={20} /></div>
                ) : results.length > 0 ? (
                  results.map((r) => (
                    <button 
                      key={r.place_id} 
                      onClick={() => calculateRoute(r.lat, r.lon, r.display_name)} 
                      className="w-full text-left p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg flex items-start gap-3 transition"
                    >
                      <MapPin size={16} className="text-brand-green mt-1 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-brand-charcoal dark:text-white">{r.name || r.display_name.split(',')[0]}</p>
                        <p className="text-xs text-gray-500 line-clamp-1">{r.display_name}</p>
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="text-center text-sm text-gray-500 py-4">কোনো ফলাফল পাওয়া যায়নি</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Travel Modes (Only visible when a route is active or just to select) */}
        <div className="flex border-t dark:border-gray-800 p-1">
          {TRAVEL_MODES.map((m) => (
            <button 
              key={m.id} 
              onClick={() => setMode(m.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-semibold transition ${mode === m.id ? 'bg-brand-green/10 text-brand-green' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
            >
              <m.icon size={16} /> {m.label}
            </button>
          ))}
        </div>

      </div>
    </div>
  );
}