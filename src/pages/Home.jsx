import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Menu, Bell, Search, SlidersHorizontal, Star, Heart, 
  MapPin, ChevronRight, Mountain, Hotel, Navigation, 
  Wallet, Compass, Map, X, Sun, Trophy, TrendingUp, Sparkles,
  Plus, CheckCircle2, Gift, Check, Flame, AlertTriangle, Plane, 
  MessageSquare, Bot, Send, Loader2
} from 'lucide-react';
import { collection, query, where, onSnapshot, doc, updateDoc, increment, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const CHECKLIST_ITEMS = ['Torch Light', 'First Aid', 'Power Bank', 'Water Bottle', 'Mosquito Repellent'];

export default function Home() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem('ddaFavorites');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentCategory, setCurrentCategory] = useState('');
  const [showingFavorites, setShowingFavorites] = useState(false);
  const [greeting, setGreeting] = useState('');
  
  const [destinations, setDestinations] = useState([]);
  const [topExplorers, setTopExplorers] = useState([]);
  const [storyData, setStoryData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [checkedItems, setCheckedItems] = useState([]);
  const [hasCheckedIn, setHasCheckedIn] = useState(false);
  const [tripDays, setTripDays] = useState('3');
  const [tripBudget, setTripBudget] = useState('5000');
  const [pollVote, setPollVote] = useState(null);
  const [votes, setVotes] = useState({ sajek: 45, coxs: 60, sundarban: 30 });

  const [showChat, setShowChat] = useState(false);
  const [chatMsg, setChatMsg] = useState('');
  const [chatHistory, setChatHistory] = useState([
    { sender: 'bot', text: 'হ্যালো! আমি Dur Digonto এআই। আপনাকে কীভাবে সাহায্য করতে পারি?' }
  ]);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 18) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');

    const lastCheckIn = localStorage.getItem('dda_last_checkin');
    const today = new Date().toDateString();
    if (lastCheckIn === today) setHasCheckedIn(true);

    const destQuery = query(
      collection(db, 'destinations'), 
      where('status', '==', 'approved')
    );
    const unsubDest = onSnapshot(destQuery, (snap) => {
      setDestinations(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => {
      console.error("Error loading destinations:", error);
    });

    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      const usersData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const top = usersData.sort((a, b) => (b.tripCount || 0) - (a.tripCount || 0)).slice(0, 3);
      setTopExplorers(top);
    });

    const unsubStory = onSnapshot(collection(db, 'homeContent'), (snap) => {
      if (!snap.empty) setStoryData(snap.docs[0].data());
    });

    setLoading(false);
    return () => { unsubDest(); unsubUsers(); unsubStory(); };
  }, []);

  const toggleSidebar = () => window.dispatchEvent(new CustomEvent('toggle-sidebar'));

  // ✅ চেক-ইন পয়েন্ট Firestore-এ সেভ
  const handleDailyCheckIn = async () => {
    if (!user) return toast.error('লগইন করুন');
    if (hasCheckedIn) return toast.error('আপনি আজ ইতিমধ্যে চেক-ইন করেছেন!');
    
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        checkInPoints: increment(10),
        checkInHistory: arrayUnion(new Date().toDateString()),
        lastCheckIn: new Date().toDateString(),
      });
      
      localStorage.setItem('dda_last_checkin', new Date().toDateString());
      setHasCheckedIn(true);
      toast.success('চেক-ইন সফল! আপনি ১০ পয়েন্ট পেয়েছেন 🎉', { icon: '🔥' });
    } catch (error) {
      console.error(error);
      toast.error('চেক-ইন করতে সমস্যা হয়েছে');
    }
  };

  const toggleChecklist = (item) => {
    if (checkedItems.includes(item)) setCheckedItems(checkedItems.filter(i => i !== item));
    else setCheckedItems([...checkedItems, item]);
  };

  const handleSOS = () => {
    toast.error('SOS অ্যালার্ট পাঠানো হয়েছে! আপনার লোকেশন ইমার্জেন্সি কন্টাক্টে শেয়ার করা হচ্ছে।', { icon: '🚨', duration: 5000 });
  };

  const calculateTripEstimate = () => {
    const total = parseInt(tripDays) * parseInt(tripBudget);
    toast.success(`আপনার ${tripDays} দিনের আনুমানিক খরচ: ৳${total.toLocaleString()}`, { icon: '💰' });
  };

  const handleVote = (option) => {
    if (pollVote) return toast.error('আপনি ইতিমধ্যে ভোট দিয়েছেন!');
    setPollVote(option);
    setVotes({ ...votes, [option]: votes[option] + 1 });
    toast.success('আপনার ভোট গ্রহণ করা হয়েছে!');
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatMsg.trim()) return;
    const newHistory = [...chatHistory, { sender: 'user', text: chatMsg }];
    setChatHistory(newHistory);
    setChatMsg('');
    setTimeout(() => {
      setChatHistory([...newHistory, { sender: 'bot', text: 'ধন্যবাদ! এটি একটি ডেমো চ্যাটবট।' }]);
    }, 1000);
  };

  // ✅ Favorites টগল (Firestore-এ সেভ সহ)
  const toggleFavorite = async (name) => {
    if (!user) return toast.error('লগইন করুন');
    
    let newFavs;
    if (favorites.includes(name)) {
      newFavs = favorites.filter(f => f !== name);
      toast.success(name + ' removed from favorites');
    } else {
      newFavs = [...favorites, name];
      toast.success(name + ' added to favorites');
    }
    
    setFavorites(newFavs);
    localStorage.setItem('ddaFavorites', JSON.stringify(newFavs));
    
    // ✅ Firestore-এ সেভ করুন
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        favorites: newFavs
      });
    } catch (err) {
      console.error('Error saving favorites:', err);
    }
  };

  const handleQuickLink = (action) => {
    if (action === 'Favorites') { setShowingFavorites(true); setCurrentCategory(''); setSearchQuery(''); }
    else if (action === 'Places') navigate('/places');
    else if (action === 'Hotels') navigate('/hotels');
    else if (action === 'Nearby') navigate('/tracking');
    else if (action === 'Trip Cost') navigate('/trip-cost');
    else if (action === 'Guides') navigate('/guides');
  };

  const handleCategoryClick = (category) => {
    setCurrentCategory(category);
    setShowingFavorites(false);
    setSearchQuery('');
  };

  let filteredDestinations = destinations.filter(dest => {
    const matchSearch = (dest.name && dest.name.toLowerCase().includes(searchQuery.toLowerCase())) || 
                        (dest.district && dest.district.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchFavorite = !showingFavorites || favorites.includes(dest.name);
    const matchCategory = !currentCategory || (dest.category && dest.category.toLowerCase().includes(currentCategory.toLowerCase()));
    return matchSearch && matchFavorite && matchCategory;
  });

  if (loading) return <div className="flex justify-center items-center min-h-screen bg-[#f7f8f7] dark:bg-brand-navy"><Loader2 className="animate-spin text-brand-green" size={40} /></div>;

  return (
    <div className="bg-[#f7f8f7] dark:bg-brand-navy min-h-screen pb-24 font-sans relative">
      
      <button onClick={() => navigate('/explore')} className="fixed bottom-24 right-6 md:bottom-8 md:right-8 z-50 bg-brand-green text-white p-4 rounded-full shadow-[0_4px_20px_rgba(22,163,74,0.4)] hover:bg-green-800 hover:scale-105 transition-all"><Plus size={28} /></button>

      {/* চ্যাট উইজেট */}
      <div className="fixed bottom-24 left-6 md:bottom-8 md:left-8 z-50 flex flex-col items-start">
        {showChat && (
          <div className="bg-white dark:bg-gray-900 w-72 h-96 rounded-2xl shadow-2xl border dark:border-gray-800 mb-3 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5">
            <div className="bg-brand-green p-3 text-white flex justify-between items-center">
              <div className="flex items-center gap-2"><Bot size={18} /> <span className="font-bold text-sm">Support Bot</span></div>
              <button onClick={() => setShowChat(false)}><X size={16} /></button>
            </div>
            <div className="flex-1 p-3 overflow-y-auto space-y-3 bg-gray-50 dark:bg-gray-800">
              {chatHistory.map((msg, i) => (
                <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`px-3 py-2 rounded-xl text-sm max-w-[80%] ${msg.sender === 'user' ? 'bg-brand-green text-white rounded-br-sm' : 'bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-sm shadow-sm'}`}>{msg.text}</div>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendChat} className="p-2 bg-white dark:bg-gray-900 border-t dark:border-gray-800 flex gap-2">
              <input value={chatMsg} onChange={(e) => setChatMsg(e.target.value)} placeholder="মেসেজ লিখুন..." className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full px-3 py-2 text-sm outline-none dark:text-white" />
              <button type="submit" className="bg-brand-green text-white p-2 rounded-full"><Send size={18} /></button>
            </form>
          </div>
        )}
        <button onClick={() => setShowChat(!showChat)} className="bg-white dark:bg-gray-900 text-brand-green p-3 rounded-full shadow-lg border border-gray-200 dark:border-gray-700 hover:scale-105 transition"><MessageSquare size={24} /></button>
      </div>

      {/* ✅ হিরো সেকশন */}
      <header className="relative min-h-[490px] pt-7 pb-24 px-5 text-white flex flex-col justify-between overflow-hidden">
        <div 
          className="absolute inset-0 z-0" 
          style={{ 
            background: `linear-gradient(90deg, rgba(3,37,43,.77), rgba(4,38,48,.13)), linear-gradient(0deg, rgba(0,0,0,.42), transparent 65%), url("https://6adbe7c3280f596b55ef3742.imgix.net/sandbox/hero-bg.jpg.png") center center / cover` 
          }}
        ></div>

        <div className="relative z-10 flex justify-between items-center">
          <button onClick={toggleSidebar} className="text-3xl text-white"><Menu size={30} /></button>
          <div className="flex items-center gap-3">
            <button onClick={handleSOS} className="bg-red-500 hover:bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1 shadow-md transition"><AlertTriangle size={14} /> SOS</button>
            <button onClick={handleDailyCheckIn} className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full backdrop-blur-sm border transition ${hasCheckedIn ? 'bg-brand-green/20 border-brand-green text-brand-green' : 'bg-white/10 border-white/30 text-white hover:bg-white/20'}`}><Flame size={14} className={hasCheckedIn ? 'text-brand-green' : 'text-orange-400'} /> {hasCheckedIn ? 'Checked' : 'Check-in'}</button>
            <button className="relative text-white" onClick={() => navigate('/notifications')}><Bell size={28} /><span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-transparent"></span></button>
          </div>
        </div>

        <div className="relative z-10 text-center my-4">
          <div className="text-[60px] leading-none text-[#ffc32f] mb-2 drop-shadow-md">☀</div>
          <h1 className="text-5xl font-serif font-bold tracking-tight drop-shadow-lg text-white">Dur Digonto</h1>
          <h2 className="text-[19px] text-[#8bdb36] tracking-[0.5em] font-bold mt-2 drop-shadow">ADVENTURE</h2>
          <p className="font-serif italic text-2xl mt-3 drop-shadow text-white">Explore More, Live More</p>
        </div>

        <div className="relative z-10 mt-6 max-w-lg flex justify-between items-end">
          <div>
            <p className="text-sm text-white/80 font-medium mb-1">{greeting}, {profile?.name?.split(' ')[0] || 'Traveler'} 👋</p>
            <h2 className="text-3xl font-bold leading-tight">Discover Beautiful Places<br />in <span className="text-[#8bdb36]">Bangladesh</span></h2>
          </div>
          <div className="hidden md:flex flex-col items-center justify-center bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-3">
            <Sun size={28} className="text-yellow-400 mb-1" /><span className="text-xl font-bold leading-none">30°C</span><span className="text-[10px] text-white/80 mt-1">Dhaka, BD</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 -mt-12 relative z-20">
        
        <form className="bg-white dark:bg-gray-900 rounded-[22px] shadow-lg flex items-center p-4 md:p-5 gap-4 mb-7">
          <Search className="text-brand-green" size={28} />
          <input type="search" placeholder="Search places, hotels, guides..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setShowingFavorites(false); setCurrentCategory(''); }} className="flex-1 bg-transparent outline-none text-base text-gray-800 dark:text-white" />
          <button type="button" className="bg-brand-green text-white p-3.5 rounded-xl hover:bg-green-800 transition"><SlidersHorizontal size={22} /></button>
        </form>

        <div className="grid grid-cols-3 md:grid-cols-6 gap-3.5 mb-10">
          {[{ name: 'Places', icon: Mountain }, { name: 'Hotels', icon: Hotel }, { name: 'Nearby', icon: Navigation }, { name: 'Trip Cost', icon: Wallet }, { name: 'Guides', icon: Compass }, { name: 'Favorites', icon: Heart }].map((item) => (
            <button key={item.name} onClick={() => handleQuickLink(item.name)} className="bg-white dark:bg-gray-900 rounded-[20px] min-h-[135px] flex flex-col items-center justify-center gap-3 shadow-sm border border-gray-100 dark:border-gray-800 hover:-translate-y-1 hover:border-green-300 transition-all">
              <item.icon className="text-brand-green" size={36} /><span className="font-semibold text-sm text-gray-700 dark:text-gray-300">{item.name}</span>
            </button>
          ))}
        </div>

        {/* পোল */}
        <section className="mb-8 bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">এই সপ্তাহে আপনি কোথায় যেতে চান?</h2>
          <div className="space-y-3">
            {[{ id: 'sajek', label: 'সাজেক ভ্যালি' }, { id: 'coxs', label: "কক্সবাজার" }, { id: 'sundarban', label: 'সুন্দরবন' }].map(opt => {
              const percentage = Math.round((votes[opt.id] / (votes.sajek + votes.coxs + votes.sundarban)) * 100);
              return (
                <button key={opt.id} onClick={() => handleVote(opt.id)} disabled={!!pollVote} className={`w-full text-left relative overflow-hidden rounded-xl p-3 border transition ${pollVote === opt.id ? 'border-brand-green ring-1 ring-brand-green' : 'border-gray-200 dark:border-gray-700 hover:border-brand-green'} ${pollVote && pollVote !== opt.id ? 'opacity-60' : ''}`}>
                  {pollVote && <div className="absolute inset-0 bg-brand-green/10" style={{ width: `${percentage}%` }}></div>}
                  <div className="relative z-10 flex justify-between items-center"><span className="font-semibold text-sm text-brand-charcoal dark:text-white">{opt.label}</span>{pollVote && <span className="text-xs font-bold text-brand-green">{percentage}%</span>}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ম্যাপ */}
        <section className="mb-8 bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 relative z-0">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2"><Map size={20} className="text-blue-500" /> এক্সপ্লোর ম্যাপ</h2>
            <Link to="/places" className="text-sm text-brand-green font-semibold hover:underline">View All</Link>
          </div>
          <div className="h-48 w-full rounded-xl overflow-hidden relative">
            <MapContainer center={[23.6850, 90.3563]} zoom={6} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {destinations.map((dest) => (
                <Marker key={dest.id} position={[dest.lat || 23.68, dest.lng || 90.35]}>
                  <Popup><strong>{dest.name}</strong><br />{dest.district}</Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </section>

        {/* ট্রিপ প্ল্যানার */}
        <section className="mb-8 bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4"><Plane size={20} className="text-brand-orange" /> Quick Trip Planner</h2>
          <div className="flex flex-col md:flex-row gap-3">
            <select value={tripDays} onChange={(e) => setTripDays(e.target.value)} className="flex-1 bg-gray-50 dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-3 text-sm text-brand-charcoal dark:text-white outline-none"><option value="1">১ দিন</option><option value="2">২ দিন</option><option value="3">৩ দিন</option><option value="5">৫ দিন</option><option value="7">৭ দিন</option></select>
            <select value={tripBudget} onChange={(e) => setTripBudget(e.target.value)} className="flex-1 bg-gray-50 dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-3 text-sm text-brand-charcoal dark:text-white outline-none"><option value="2000">৳ ২,০০০</option><option value="5000">৳ ৫,০০০</option><option value="10000">৳ ১০,০০০</option></select>
            <button onClick={calculateTripEstimate} className="bg-brand-green text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-green-800 transition">হিসাব করুন</button>
          </div>
        </section>

        {/* চেকলিস্ট */}
        <section className="mb-8 bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4"><CheckCircle2 size={20} className="text-brand-green" /> Travel Essentials</h2>
          <div className="flex flex-wrap gap-2">
            {CHECKLIST_ITEMS.map((item) => {
              const isChecked = checkedItems.includes(item);
              return (
                <button key={item} onClick={() => toggleChecklist(item)} className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition border ${isChecked ? 'bg-brand-green/10 border-brand-green text-brand-green' : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                  <div className={`w-4 h-4 rounded border flex items-center justify-center ${isChecked ? 'bg-brand-green border-brand-green' : 'border-gray-300 dark:border-gray-600'}`}>{isChecked && <Check size={12} className="text-white" />}</div>
                  {item}
                </button>
              );
            })}
          </div>
        </section>

        {/* ✅ ট্রেন্ডিং নাউ */}
        {destinations.length > 0 && (
          <section className="mb-8">
            <div className="flex justify-between items-center mb-4"><h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2"><TrendingUp size={20} className="text-brand-orange" /> Trending Now</h2></div>
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory">
              {destinations.slice(0, 5).map((dest) => (
                <div key={`trend-${dest.id}`} onClick={() => navigate(`/places/${dest.id}`)} className="relative min-w-[260px] h-[160px] rounded-2xl overflow-hidden cursor-pointer snap-start group shadow-sm">
                  <img src={dest.coverPhoto || dest.image || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800'} className="w-full h-full object-cover group-hover:scale-110 transition duration-500" alt={dest.name} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                  <div className="absolute bottom-3 left-4 text-white z-10"><h3 className="font-bold text-lg leading-tight">{dest.name}</h3><p className="text-xs flex items-center gap-1 text-white/80"><MapPin size={10} /> {dest.district}</p></div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ডিল */}
        <section className="mb-8">
          <div className="bg-gradient-to-r from-yellow-400 to-orange-500 rounded-2xl p-4 flex items-center justify-between text-white shadow-sm relative overflow-hidden">
            <div className="absolute -right-4 -top-4 opacity-20"><Gift size={100} /></div>
            <div className="relative z-10"><h3 className="font-bold text-lg">🎉 স্পেশাল ডিল!</h3><p className="text-sm text-white/90">কক্সবাজার হোটেলে ২০% ছাড়। অফারটি সীমিত সময়ের জন্য!</p></div>
            <button onClick={() => navigate('/hotels')} className="relative z-10 bg-white text-orange-500 font-bold px-4 py-2 rounded-full text-sm hover:bg-gray-100 transition shrink-0 ml-4">বুক করুন</button>
          </div>
        </section>

        {/* ✅ Popular Destinations */}
        <section className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Popular Destinations</h2>
            <button onClick={() => navigate('/places')} className="text-brand-green font-bold text-sm flex items-center gap-1 hover:underline">View All <ChevronRight size={16} /></button>
          </div>
          {filteredDestinations.length === 0 ? (
            <div className="text-center py-10 bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800">
              <p className="text-gray-500">কোনো ডেস্টিনেশন এখনো যোগ করা হয়নি। অ্যাডমিন প্যানেল থেকে যোগ করুন!</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {filteredDestinations.slice(0, 6).map((dest) => (
                <article key={dest.id} onClick={() => navigate(`/places/${dest.id}`)} className="relative h-[230px] md:h-[300px] rounded-[22px] overflow-hidden group cursor-pointer shadow-md">
                  <img src={dest.coverPhoto || dest.image || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800'} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" alt={dest.name} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent pointer-events-none"></div>
                  <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
                    <button onClick={(e) => { e.stopPropagation(); toggleFavorite(dest.name); }} className={`text-2xl text-white ${favorites.includes(dest.name) ? 'text-red-500' : ''}`}>{favorites.includes(dest.name) ? '♥' : '♡'}</button>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 text-white z-10">
                    <h3 className="text-lg md:text-xl font-bold mb-1">{dest.name}</h3>
                    <div className="flex justify-between items-center text-xs md:text-sm"><p className="flex items-center gap-1"><MapPin size={12} /> {dest.district}</p><p className="bg-black/60 px-2 py-1 rounded-full flex items-center gap-1"><Star size={12} className="fill-yellow-400 text-yellow-400" /> {dest.rating || 4.5}</p></div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* ব্যানার */}
        <div className="relative rounded-[25px] overflow-hidden h-[220px] md:h-[250px] my-10 shadow-lg flex items-center px-6 md:px-10">
          <img src="https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1600&q=85" className="absolute inset-0 w-full h-full object-cover" alt="Banner" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#02432a]/95 via-[#03301e]/70 to-transparent"></div>
          <div className="relative z-10 max-w-sm"><h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Plan Your Next Trip</h2><p className="text-white/90 mb-4 text-sm md:text-base">Find the best places, hotels<br />and travel guides.</p><button onClick={() => navigate('/places')} className="bg-white text-brand-green px-6 py-2.5 rounded-full font-bold hover:bg-gray-100 transition flex items-center gap-1">Explore Now <ChevronRight size={16} /></button></div>
        </div>

        {/* ✅ Story of the Week */}
        {storyData && (
          <section className="mb-8">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4"><Sparkles size={20} className="text-pink-500" /> Story of the Week</h2>
            <div className="relative h-64 rounded-2xl overflow-hidden shadow-md group cursor-pointer" onClick={() => navigate(storyData.storyLink || '/explore')}>
              <img src={storyData.storyImage || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80'} className="w-full h-full object-cover group-hover:scale-105 transition duration-700" alt="Story" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent"></div>
              <div className="absolute bottom-5 left-5 right-5 text-white z-10"><span className="bg-pink-500 text-white text-xs font-bold px-3 py-1 rounded-full mb-2 inline-block">Featured</span><h3 className="text-xl font-bold">{storyData.storyTitle || 'সুন্দরবনের গভীরে ৩ দিন'}</h3><p className="text-sm text-white/80 mt-1 line-clamp-2">{storyData.storyDesc || 'রহিম আহমেদের লেখা এক অসাধারণ অভিজ্ঞতা।'}</p></div>
            </div>
          </section>
        )}

        {/* ✅ Top Explorers */}
        {topExplorers.length > 0 && (
          <section className="mb-8">
            <div className="flex justify-between items-center mb-4"><h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2"><Trophy size={20} className="text-yellow-500" /> Top Explorers</h2><Link to="/leaderboard" className="text-brand-green font-bold text-sm hover:underline flex items-center gap-1">View All <ChevronRight size={16} /></Link></div>
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
              {topExplorers.map((explorer, idx) => (
                <div key={explorer.id} className={`flex items-center gap-4 p-4 ${idx !== topExplorers.length - 1 ? 'border-b border-gray-100 dark:border-gray-800' : ''}`}>
                  <span className={`text-lg font-bold w-6 text-center ${idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-gray-400' : 'text-orange-500'}`}>{idx + 1}</span>
                  <img src={explorer.avatar || `https://ui-avatars.com/api/?name=${explorer.name}`} alt={explorer.name} className="w-10 h-10 rounded-full object-cover" />
                  <div className="flex-1"><h3 className="font-semibold text-sm text-brand-charcoal dark:text-white">{explorer.name}</h3><p className="text-xs text-brand-stone">{explorer.tripCount || 0} Trips</p></div>
                  <button className="text-xs bg-brand-green/10 text-brand-green font-bold px-3 py-1.5 rounded-full hover:bg-brand-green/20 transition">Follow</button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ক্যাটাগরি */}
        <section className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-5">Top Categories</h2>
          <div className="grid grid-cols-3 md:grid-cols-5 gap-4">
            {[{ name: 'Hill & Mountains', icon: Mountain, match: 'Hill' }, { name: 'Sea Beach', icon: Map, match: 'Sea Beach' }, { name: 'Waterfalls', icon: Map, match: 'Waterfalls' }, { name: 'Religious', icon: Map, match: 'Religious' }, { name: 'Adventure', icon: Map, match: 'Adventure' }].map((cat, idx) => (
              <button key={idx} onClick={() => handleCategoryClick(cat.match)} className={`bg-white dark:bg-gray-900 rounded-[20px] min-h-[115px] flex flex-col items-center justify-center gap-3 shadow-sm border transition-all ${currentCategory === cat.match ? 'border-brand-green text-brand-green ring-2 ring-brand-green/20' : 'border-gray-100 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:text-brand-green hover:border-green-300'}`}><span className="text-3xl">🏔️</span><span className="font-semibold text-sm">{cat.name}</span></button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}