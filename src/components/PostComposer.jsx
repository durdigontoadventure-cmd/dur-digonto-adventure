import { useState, useEffect, useRef } from 'react';
import { 
  X, MapPin, Loader2, Image as ImageIcon, Trash2, Globe, 
  Smile, ChevronDown, Video as VideoIcon, Map as MapIcon, 
  Navigation, Search, Check
} from 'lucide-react';
import { collection, addDoc, serverTimestamp, doc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { uploadMultipleFiles } from '../lib/cloudinary';
import toast from 'react-hot-toast';

// ✅ ম্যাপের জন্য ইমপোর্ট
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';

// ✅ ম্যাপের মার্কার আইকন ফিক্স
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const FEELINGS = [
  { emoji: '😊', label: 'Happy' },
  { emoji: '😍', label: 'Loved' },
  { emoji: '😎', label: 'Cool' },
  { emoji: '🥳', label: 'Celebrating' },
  { emoji: '🚗', label: 'Travelling' },
  { emoji: '⛰️', label: 'Exploring' },
];

// ✅ ম্যাপে ক্লিক করলে পজিশন নেওয়ার জন্য কম্পোনেন্ট
function LocationMarker({ position, setPosition, setLocationName }) {
  const map = useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      setPosition([lat, lng]);
      
      // Reverse Geocoding (লোকেশনের নাম বের করা)
      fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
        .then(res => res.json())
        .then(data => {
          const placeName = data.display_name ? data.display_name.split(',')[0] + ', ' + (data.display_name.split(',')[1] || '') : 'Unknown Location';
          setLocationName(placeName);
        })
        .catch(() => setLocationName(`${lat.toFixed(3)}, ${lng.toFixed(3)}`));
      
      map.flyTo(e.latlng, map.getZoom());
    },
  });

  return position === null ? null : (
    <Marker position={position}></Marker>
  );
}

// ✅ সার্চ রেজাল্ট থেকে ম্যাপ মুভ করার জন্য কম্পোনেন্ট
function MapController({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, 13, { animate: true });
    }
  }, [center, map]);
  return null;
}

export default function PostComposer({ onClose }) {
  const { user, profile } = useAuth();
  const [caption, setCaption] = useState('');
  const [locationName, setLocationName] = useState('');
  const [position, setPosition] = useState(null); // [lat, lng]
  const [showMap, setShowMap] = useState(false);
  
  const [feeling, setFeeling] = useState(null);
  const [privacy, setPrivacy] = useState('Public');
  const [showPrivacyMenu, setShowPrivacyMenu] = useState(false);
  const [showFeelingMenu, setShowFeelingMenu] = useState(false);

  // ✅ লোকেশন সার্চের স্টেট
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchTimeout = useRef(null);

  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);

  // ✅ লোকেশন সার্চ লজিক (Debounce সহ)
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    if (searchTimeout.current) clearTimeout(searchTimeout.current);

    searchTimeout.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5`);
        const data = await res.json();
        setSearchResults(data);
        setShowResults(true);
      } catch (error) {
        console.error(error);
      } finally {
        setSearching(false);
      }
    }, 600);

    return () => clearTimeout(searchTimeout.current);
  }, [searchQuery]);

  const handleSelectLocation = (result) => {
    const lat = parseFloat(result.lat);
    const lon = parseFloat(result.lon);
    setPosition([lat, lon]);
    setLocationName(result.display_name.split(',')[0]);
    setSearchQuery('');
    setShowResults(false);
  };

  // ✅ বর্তমান লোকেশন বের করা
  const getCurrentLocation = () => {
    if (!navigator.geolocation) return toast.error('আপনার ব্রাউজার লোকেশন সাপোর্ট করে না');
    
    toast.loading('লোকেশন খোঁজা হচ্ছে...', { id: 'loc' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setPosition([latitude, longitude]);
        
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`)
          .then(res => res.json())
          .then(data => {
            const placeName = data.display_name ? data.display_name.split(',')[0] + ', ' + (data.display_name.split(',')[1] || '') : 'Unknown Location';
            setLocationName(placeName);
            toast.success('লোকেশন পাওয়া গেছে!', { id: 'loc' });
          })
          .catch(() => {
            setLocationName(`${latitude.toFixed(3)}, ${longitude.toFixed(3)}`);
            toast.success('লোকেশন পাওয়া গেছে!', { id: 'loc' });
          });
      },
      (err) => {
        toast.error('লোকেশন পাওয়া যায়নি', { id: 'loc' });
      }
    );
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;

    if (files.length + selected.length > 10) {
      return toast.error('সর্বোচ্চ ১০টি ফাইল যোগ করা যাবে');
    }

    const newItems = selected
      .map((file) => {
        if (file.size > 10 * 1024 * 1024) {
          toast.error(`${file.name} — ফাইল ১০ MB এর কম হতে হবে`);
          return null;
        }
        return {
          file,
          preview: URL.createObjectURL(file),
          type: file.type.startsWith('video') ? 'video' : 'image',
          id: Math.random().toString(36),
        };
      })
      .filter(Boolean);

    setFiles((prev) => [...prev, ...newItems]);
  };

  const removeFile = (id) => {
    setFiles((prev) => {
      const item = prev.find((f) => f.id === id);
      if (item) URL.revokeObjectURL(item.preview);
      return prev.filter((f) => f.id !== id);
    });
  };

  const handlePost = async () => {
    if (!caption.trim() && files.length === 0) {
      return toast.error('কিছু লিখুন বা ছবি যোগ করুন');
    }

    setLoading(true);
    try {
      let mediaUrls = [];
      let postType = 'text';

      if (files.length > 0) {
        setUploading(true);
        const uploads = await uploadMultipleFiles(
          files.map((f) => f.file),
          (p) => setProgress(p)
        );
        mediaUrls = uploads.map((u) => u.url);
        postType = uploads[0].type === 'video' ? 'video' : 'photo';
        setUploading(false);
      }

      const hashtags = (caption.match(/#(\w+)/g) || []).map((h) => h.slice(1));

      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorName: profile?.name || '',
        authorUsername: profile?.username || '',
        authorAvatar: profile?.avatar || '',
        authorVerified: profile?.verified || false,
        caption: caption.trim(),
        media: mediaUrls,
        type: postType,
        hashtags,
        location: locationName ? { 
          name: locationName, 
          lat: position ? position[0] : null, 
          lng: position ? position[1] : null 
        } : null,
        feeling: feeling || null,
        privacy: privacy,
        likes: [],
        likesCount: 0,
        commentCount: 0,
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'users', user.uid), {
        tripCount: increment(1),
      });

      toast.success('পোস্ট সফলভাবে প্রকাশিত হয়েছে!');
      files.forEach((f) => URL.revokeObjectURL(f.preview));
      onClose();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-0 md:p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 w-full h-full md:h-auto md:max-h-[90vh] md:rounded-2xl md:max-w-2xl flex flex-col shadow-2xl overflow-hidden relative">
        
        {/* ✅ Header */}
        <div className="flex items-center justify-between p-4 border-b dark:border-gray-800 bg-white dark:bg-gray-900">
          <h2 className="font-bold text-lg text-brand-charcoal dark:text-white">পোস্ট তৈরি করুন</h2>
          <button onClick={onClose} disabled={loading} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 transition">
            <X size={20} className="text-brand-charcoal dark:text-white" />
          </button>
        </div>

        {/* ✅ Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          
          <div className="flex items-center gap-3">
            <img src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name || 'DDA'}&background=16a34a&color=fff`} className="w-12 h-12 rounded-full object-cover border-2 border-brand-green" alt="" />
            <div>
              <p className="font-bold text-brand-charcoal dark:text-white">
                {profile?.name}
                {feeling && <span className="font-normal text-brand-stone ml-1">is feeling {feeling.label} {feeling.emoji}</span>}
              </p>
              
              <div className="relative mt-1 flex items-center gap-2">
                <button onClick={() => setShowPrivacyMenu(!showPrivacyMenu)} className="flex items-center gap-1 text-xs text-brand-charcoal dark:text-gray-300 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 transition">
                  <Globe size={12} /> {privacy} <ChevronDown size={12} />
                </button>
                {locationName && (
                  <span className="flex items-center gap-1 text-xs text-brand-green bg-green-50 dark:bg-green-900/30 px-2 py-1 rounded-md truncate max-w-[150px]">
                    <MapPin size={12} /> {locationName}
                  </span>
                )}
                {showPrivacyMenu && (
                  <div className="absolute top-full left-0 mt-1 w-32 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-20 overflow-hidden">
                    {['Public', 'Friends', 'Only Me'].map(p => (
                      <button key={p} onClick={() => { setPrivacy(p); setShowPrivacyMenu(false); }} className="w-full text-left px-3 py-2 text-sm text-brand-charcoal dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="আপনার অ্যাডভেঞ্চার শেয়ার করুন... #hashtag"
            className="w-full bg-transparent outline-none resize-none text-lg text-brand-charcoal dark:text-white placeholder:text-gray-400 min-h-[120px]"
            autoFocus
          />

          {files.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {files.map((item) => (
                <div key={item.id} className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 group">
                  {item.type === 'image' ? (
                    <img src={item.preview} className="w-full h-full object-cover" alt="" />
                  ) : (
                    <video src={item.preview} className="w-full h-full object-cover" muted />
                  )}
                  <button onClick={() => removeFile(item.id)} disabled={loading} className="absolute top-1.5 right-1.5 bg-black/60 hover:bg-red-600 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition disabled:opacity-50">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {uploading && (
            <div className="bg-brand-green/10 rounded-xl p-3">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-brand-green font-semibold flex items-center gap-2"><Loader2 className="animate-spin" size={14} /> আপলোড হচ্ছে...</span>
                <span className="text-brand-green font-bold">{progress}%</span>
              </div>
              <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-brand-green transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* ✅ Bottom Action Bar */}
        <div className="p-4 border-t dark:border-gray-800 bg-white dark:bg-gray-900 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-brand-charcoal dark:text-gray-300">আপনার পোস্টে যোগ করুন</p>
            <div className="flex gap-3">
              <label className={`flex items-center gap-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 p-1.5 rounded-lg transition ${loading ? 'opacity-50' : ''}`} title="ছবি/ভিডিও">
                <ImageIcon size={20} className="text-green-500" />
                <VideoIcon size={20} className="text-red-500" />
                <input type="file" accept="image/*,video/*" multiple hidden disabled={loading} onChange={handleFileSelect} />
              </label>

              {/* ✅ ম্যাপ বাটন */}
              <button onClick={() => setShowMap(!showMap)} className={`flex items-center gap-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 p-1.5 rounded-lg transition ${showMap || locationName ? 'text-brand-green' : ''}`} title="লোকেশন">
                <MapIcon size={20} className={locationName ? 'text-brand-green' : 'text-blue-500'} />
              </button>

              <div className="relative">
                <button onClick={() => setShowFeelingMenu(!showFeelingMenu)} className="flex items-center gap-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 p-1.5 rounded-lg transition">
                  <Smile size={20} className="text-yellow-500" />
                </button>
                {showFeelingMenu && (
                  <div className="absolute bottom-full right-0 mb-2 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-20 p-2 grid grid-cols-2 gap-1">
                    {FEELINGS.map(f => (
                      <button key={f.label} onClick={() => { setFeeling(f); setShowFeelingMenu(false); }} className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-brand-charcoal dark:text-gray-300">
                        <span>{f.emoji}</span> {f.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ✅ ম্যাপ সেকশন (গুগল ম্যাপের মতো সার্চ সহ) */}
          {showMap && (
            <div className="border dark:border-gray-700 rounded-xl overflow-hidden animate-in slide-in-from-bottom-2 fade-in">
              
              {/* লোকেশন সার্চ বার */}
              <div className="p-2 bg-gray-50 dark:bg-gray-800 border-b dark:border-gray-700 relative z-20">
                <div className="flex items-center gap-2 bg-white dark:bg-gray-900 px-3 py-2 rounded-lg border dark:border-gray-700 shadow-sm">
                  <Search size={16} className="text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="জায়গার নাম লিখে খুঁজুন... (যেমন: Cox's Bazar)"
                    className="bg-transparent outline-none text-sm text-brand-charcoal dark:text-white w-full"
                  />
                  {searching && <Loader2 size={16} className="animate-spin text-brand-green" />}
                  {searchQuery && !searching && (
                    <button onClick={() => { setSearchQuery(''); setShowResults(false); }} className="text-gray-400 hover:text-red-500">
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* সার্চ রেজাল্ট ড্রপডাউন */}
                {showResults && searchResults.length > 0 && (
                  <div className="absolute top-full left-2 right-2 mt-1 bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-lg shadow-xl max-h-48 overflow-y-auto z-[500]">
                    {searchResults.map((result, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSelectLocation(result)}
                        className="w-full text-left px-3 py-2.5 text-sm text-brand-charcoal dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 border-b border-gray-100 dark:border-gray-800 last:border-0 flex items-start gap-2 transition"
                      >
                        <MapPin size={16} className="text-brand-green mt-0.5 flex-shrink-0" />
                        <span className="line-clamp-2">{result.display_name}</span>
                      </button>
                    ))}
                  </div>
                )}
                {showResults && searchResults.length === 0 && searchQuery && !searching && (
                  <div className="absolute top-full left-2 right-2 mt-1 bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-lg shadow-xl p-3 text-center text-sm text-gray-500 z-[500]">
                    কোনো জায়গা পাওয়া যায়নি
                  </div>
                )}
              </div>

              {/* ম্যাপ */}
              <div className="h-56 w-full relative z-0">
                <MapContainer 
                  center={position || [23.8103, 90.4125]} 
                  zoom={13} 
                  scrollWheelZoom={true} 
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapController center={position} />
                  <LocationMarker position={position} setPosition={setPosition} setLocationName={setLocationName} />
                </MapContainer>
                
                {/* বর্তমান লোকেশন বাটন */}
                <button 
                  onClick={getCurrentLocation}
                  className="absolute bottom-3 right-3 z-[400] bg-white text-brand-green p-2.5 rounded-full shadow-lg hover:bg-gray-100 transition border border-gray-200"
                  title="আমার লোকেশন"
                >
                  <Navigation size={20} />
                </button>
              </div>
              
              {/* সিলেক্ট করা লোকেশনের নাম */}
              <div className="p-2 bg-gray-50 dark:bg-gray-800 border-t dark:border-gray-700">
                <div className="flex items-center gap-2 bg-white dark:bg-gray-900 px-3 py-2 rounded-lg border dark:border-gray-700">
                  <MapPin size={16} className="text-brand-orange" />
                  <input
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    placeholder="লোকেশনের নাম লিখুন বা ম্যাপে ক্লিক করুন"
                    className="bg-transparent outline-none text-sm text-brand-charcoal dark:text-white w-full"
                  />
                  {locationName && (
                    <button onClick={() => { setLocationName(''); setPosition(null); setSearchQuery(''); }} className="text-gray-400 hover:text-red-500">
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <button
            onClick={handlePost}
            disabled={loading || uploading || (!caption.trim() && files.length === 0)}
            className="w-full bg-brand-green hover:bg-green-800 text-white py-3 rounded-xl font-bold disabled:opacity-50 flex items-center justify-center gap-2 transition shadow-md"
          >
            {loading && <Loader2 className="animate-spin" size={16} />}
            {uploading ? `আপলোড ${progress}%` : loading ? 'পোস্ট হচ্ছে...' : 'শেয়ার করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}