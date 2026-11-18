import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, MapPin, Star, Wifi, Utensils, Car, 
  CheckCircle2, ShieldCheck, PhoneCall 
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import toast from 'react-hot-toast';

export default function HotelDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [hotel, setHotel] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHotel = async () => {
      try {
        const docRef = doc(db, 'hotels', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setHotel({ id: docSnap.id, ...docSnap.data() });
        } else {
          toast.error('Hotel not found!');
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchHotel();
    window.scrollTo(0, 0);
  }, [id]);

  if (loading) return <div className="flex justify-center items-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-4 border-brand-green border-t-transparent"></div></div>;
  if (!hotel) return <div className="text-center mt-20 text-gray-500">Hotel Not Found</div>;

  return (
    <div className="bg-[#f7f8f7] dark:bg-brand-navy min-h-screen pb-24 font-sans">
      
      {/* Cover Image */}
      <div className="relative h-[350px] md:h-[450px] w-full overflow-hidden">
        <img src={hotel.coverImage || 'https://images.unsplash.com/photo-1566073771259-6a8506099945'} alt={hotel.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20"></div>
        
        <div className="absolute top-4 left-4 z-10">
          <button onClick={() => navigate(-1)} className="p-2.5 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"><ArrowLeft size={22} /></button>
        </div>

        <div className="absolute bottom-8 left-6 right-6 text-white z-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-brand-green text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
              <Star size={12} className="fill-white" /> {hotel.rating || '4.5'} Rating
            </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold mb-2">{hotel.name}</h1>
          <p className="flex items-center gap-2 text-sm md:text-base opacity-90"><MapPin size={18} /> {hotel.location}</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Content */}
        <div className="lg:col-span-2 space-y-8">
          
          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">About this Hotel</h2>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
              {hotel.description || 'No description provided for this hotel.'}
            </p>
          </section>

          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">Facilities</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl"><Wifi size={18} className="text-brand-green"/> Free WiFi</div>
              <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl"><Utensils size={18} className="text-brand-green"/> Restaurant</div>
              <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl"><Car size={18} className="text-brand-green"/> Free Parking</div>
            </div>
          </section>

        </div>

        {/* Right Sidebar (Booking) */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 sticky top-24">
            <h3 className="font-bold text-lg dark:text-white mb-4">Booking Info</h3>
            
            <div className="flex items-end gap-1 mb-6">
              <span className="text-3xl font-bold text-brand-green">৳ {hotel.price}</span>
              <span className="text-sm text-gray-500 mb-1"> / night</span>
            </div>

            <div className="space-y-3 mb-6 text-sm text-gray-600 dark:text-gray-400">
              <p className="flex items-center gap-2"><CheckCircle2 size={16} className="text-brand-green"/> Free cancellation up to 24h before</p>
              <p className="flex items-center gap-2"><ShieldCheck size={16} className="text-brand-green"/> Verified property</p>
            </div>

            <button onClick={() => toast.success('Booking feature coming soon!')} className="w-full bg-brand-green text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-800 transition shadow-md mb-3">
              Book Now
            </button>
            <button className="w-full bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-gray-200 transition">
              <PhoneCall size={18} /> Contact Hotel
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}