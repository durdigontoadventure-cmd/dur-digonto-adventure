import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { hotelsData } from '../data/hotels';
import { ArrowLeft, Heart, MapPin, Star } from 'lucide-react';

export default function SavedHotels() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const savedIds = profile?.savedHotels || [];
  const savedHotels = hotelsData.filter((h) => savedIds.includes(h.id));

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4 pb-20">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-brand-stone hover:text-brand-green">
        <ArrowLeft size={16} /> ফিরে যান
      </button>
      
      <div className="flex items-center gap-2">
        <Heart className="text-red-500" size={24} />
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">Saved Hotels</h1>
      </div>

      {savedHotels.length === 0 ? (
        <div className="card p-10 text-center text-brand-stone">
          <Heart size={48} className="mx-auto mb-4 opacity-30" />
          <p>কোনো সেভ করা হোটেল নেই।</p>
          <Link to="/hotels" className="mt-4 btn-primary inline-block">Hotels দেখুন</Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {savedHotels.map((hotel) => (
            <Link to={`/hotel/${hotel.id}`} key={hotel.id} className="card overflow-hidden">
              <img src={hotel.image} className="w-full h-40 object-cover" alt={hotel.name} />
              <div className="p-4">
                <h3 className="font-bold text-brand-charcoal dark:text-white">{hotel.name}</h3>
                <p className="text-xs text-brand-stone flex items-center gap-1 mt-1"><MapPin size={12} /> {hotel.area}, {hotel.district}</p>
                <div className="flex items-center gap-1 mt-2">
                  <Star size={12} className="fill-brand-orange text-brand-orange" />
                  <span className="text-xs font-bold text-brand-orange">{hotel.rating}</span>
                </div>
                <p className="font-bold text-brand-green mt-2">৳ {hotel.price} <span className="text-xs font-normal text-brand-stone">/ রাত</span></p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}