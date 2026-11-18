import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Star, Hotel, Wifi, Utensils, Car, Loader2 } from 'lucide-react';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';

export default function Hotels() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'hotels'));
    const unsub = onSnapshot(q, (snap) => {
      setHotels(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const filteredHotels = hotels.filter(hotel => 
    hotel.name?.toLowerCase().includes(search.toLowerCase()) ||
    hotel.location?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="flex justify-center items-center min-h-screen bg-[#f7f8f7] dark:bg-brand-navy"><Loader2 className="animate-spin text-brand-green" size={40} /></div>;

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-24 px-4 font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <Hotel className="text-brand-green" size={32} /> Find Hotels
            </h1>
            <p className="text-gray-500 mt-1">Book the best stays for your next trip.</p>
          </div>
          
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by hotel or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green text-gray-800 dark:text-white"
            />
          </div>
        </div>

        {/* Content */}
        {filteredHotels.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
            <Hotel size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">No Hotels Found</h3>
            <p className="text-gray-500">Try searching with a different keyword.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredHotels.map(hotel => (
              <Link 
                to={`/hotel/${hotel.id}`} 
                key={hotel.id}
                className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 group border border-gray-100 dark:border-gray-700"
              >
                <div className="relative h-52 overflow-hidden bg-gray-200">
                  <img 
                    src={hotel.coverImage || 'https://images.unsplash.com/photo-1566073771259-6a8506099945'} 
                    alt={hotel.name} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute top-3 right-3 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1 text-gray-800 dark:text-white text-xs font-bold shadow-sm">
                    <Star size={12} className="text-yellow-500 fill-yellow-500" /> 
                    {hotel.rating || '4.5'}
                  </div>
                </div>
                
                <div className="p-5">
                  <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-1 line-clamp-1">{hotel.name}</h3>
                  <p className="text-sm text-gray-500 flex items-center gap-1 mb-4">
                    <MapPin size={14} /> {hotel.location}
                  </p>
                  
                  <div className="flex gap-3 mb-4 text-gray-400">
                    <Wifi size={16} title="Free WiFi" />
                    <Utensils size={16} title="Restaurant" />
                    <Car size={16} title="Parking" />
                  </div>

                  <div className="pt-4 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
                    <div>
                      <span className="text-xl font-bold text-brand-green">৳ {hotel.price || '2500'}</span>
                      <span className="text-xs text-gray-500"> / night</span>
                    </div>
                    <button className="bg-brand-green/10 text-brand-green px-4 py-2 rounded-lg text-sm font-bold group-hover:bg-brand-green group-hover:text-white transition">
                      View Details
                    </button>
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