import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, MapPin, Star, Compass } from 'lucide-react';
// ✅ where ইমপোর্ট করা হয়েছে
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import toast from 'react-hot-toast';

const CATEGORIES = [
  'All', 'Hill & Mountains', 'Sea & Beach', 'Forest & Nature', 
  'Waterfalls', 'River & Haor', 'Historical Places', 'Island'
];

export default function Destinations() {
  const navigate = useNavigate();
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    let unsubscribe;
    try {
      // ✅ শুধুমাত্র 'approved' স্ট্যাটাসযুক্ত ডেটা লোড হবে
      const q = query(
        collection(db, 'destinations'), 
        where('status', '==', 'approved'),
        orderBy('createdAt', 'desc')
      );
      
      unsubscribe = onSnapshot(q, (snapshot) => {
        const destData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setDestinations(destData);
        setLoading(false);
      }, (error) => {
        console.error("Firebase fetch error:", error);
        // এরর হলে (যেমন Index না থাকলে) লোকাল স্টোরেজ থেকে লোড হবে
        loadFromLocalStorage();
      });
    } catch (err) {
      console.error("Firebase setup error:", err);
      loadFromLocalStorage();
    }
    return () => unsubscribe && unsubscribe();
  }, []);

  const loadFromLocalStorage = () => {
    const localData = JSON.parse(localStorage.getItem('dda_destinations') || '[]');
    // লোকাল স্টোরেজ থেকেও শুধু approved ডেটা ফিল্টার করে নেওয়া হলো
    const approvedLocal = localData.filter(item => item.status === 'approved' || !item.status); 
    setDestinations(approvedLocal);
    setLoading(false);
  };

  // Filter Logic (Search + Category)
  const filteredDestinations = destinations.filter(dest => {
    const matchesSearch = dest.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          dest.district?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'All' || dest.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-gray-900 pb-24 pt-24 px-4 font-sans">
      <div className="max-w-7xl mx-auto">
        
        {/* Header & Search */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <Compass className="text-green-600" size={32} /> Community Destinations
            </h1>
            <p className="text-gray-500 mt-1">Explore beautiful places shared by travelers.</p>
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search by place or district..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-800 dark:text-white"
              />
            </div>
            <button 
              onClick={() => navigate('/destinations/add')}
              className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-green-700 transition shadow-md"
            >
              <Plus size={18} /> Add New
            </button>
          </div>
        </div>

        {/* Categories Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                activeCategory === cat 
                ? 'bg-green-600 text-white shadow-md' 
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-green-600 border-t-transparent"></div>
          </div>
        ) : filteredDestinations.length === 0 ? (
          
          <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
            <MapPin size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">No Destinations Found</h3>
            <p className="text-gray-500 mb-6">Try changing the category or search keyword.</p>
            <button 
              onClick={() => navigate('/destinations/add')}
              className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-700 transition"
            >
              + Share Your First Destination
            </button>
          </div>
          
        ) : (
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredDestinations.map((dest) => (
              <Link 
                to={`/destinations/${dest.id}`} 
                key={dest.id}
                className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 group border border-gray-100 dark:border-gray-700"
              >
                <div className="relative h-48 overflow-hidden bg-gray-200">
                  <img 
                    src={dest.coverPhoto || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=500&q=80'} 
                    alt={dest.name} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=500&q=80'; }}
                  />
                  <div className="absolute top-3 left-3 bg-green-600 text-white px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide">
                    {dest.category || 'General'}
                  </div>
                  <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm px-2 py-1 rounded-full flex items-center gap-1 text-white text-xs font-bold">
                    <Star size={12} className="text-yellow-400 fill-yellow-400" /> 
                    {dest.rating > 0 ? dest.rating : 'New'}
                  </div>
                </div>
                
                <div className="p-4">
                  <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-1 line-clamp-1">{dest.name}</h3>
                  <p className="text-sm text-gray-500 flex items-center gap-1 mb-2">
                    <MapPin size={14} /> {dest.district || dest.location}, {dest.division || 'Bangladesh'}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-3">
                    {dest.shortDescription || "Explore this beautiful place..."}
                  </p>
                  <div className="pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
                    <span className="text-xs text-gray-500">Added by: <strong className="text-gray-700 dark:text-gray-300">{dest.authorName || 'Traveler'}</strong></span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}