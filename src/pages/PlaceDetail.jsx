import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, MapPin, Star, Clock, Wallet, 
  Map as MapIcon, Navigation, CheckCircle2, 
  Share2, ThumbsUp, Heart, Wifi, UtensilsCrossed
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import ReviewSection from '../components/ReviewSection'; // ✅ নতুন ইমপোর্ট
import toast from 'react-hot-toast';

export default function PlaceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPlace = async () => {
      try {
        // ✅ 'places' এর জায়গায় 'destinations' কালেকশন ব্যবহার করা হলো
        const docRef = doc(db, 'destinations', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setPlace({ id: docSnap.id, ...docSnap.data() });
        } else {
          toast.error('জায়গাটি খুঁজে পাওয়া যায়নি!');
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchPlace();
    window.scrollTo(0, 0);
  }, [id]);

  if (loading) return <div className="flex justify-center items-center min-h-screen bg-[#f7f8f7] dark:bg-brand-navy"><div className="animate-spin rounded-full h-12 w-12 border-4 border-brand-green border-t-transparent"></div></div>;
  
  if (!place) return <div className="text-center mt-20 text-gray-500 font-bold text-xl">Place Not Found</div>;

  return (
    <div className="bg-[#f7f8f7] dark:bg-brand-navy min-h-screen pb-24 font-sans">
      
      {/* Hero Image */}
      <div className="relative h-[350px] md:h-[450px] w-full overflow-hidden">
        <img 
          src={place.coverPhoto || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} 
          alt={place.name} 
          className="w-full h-full object-cover" 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20"></div>
        
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
          <button onClick={() => navigate(-1)} className="p-2.5 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"><ArrowLeft size={22} /></button>
          <div className="flex gap-2">
            <button onClick={() => { navigator.clipboard.writeText(window.location.href); toast.success('লিংক কপি হয়েছে!'); }} className="p-2.5 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"><Share2 size={20} /></button>
            <button onClick={() => toast.success('সেভ করা হয়েছে!')} className="p-2.5 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"><Heart size={20} /></button>
          </div>
        </div>

        <div className="absolute bottom-8 left-6 right-6 text-white z-10">
          <span className="bg-brand-green text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-3 inline-block">{place.category || 'Destination'}</span>
          <h1 className="text-3xl md:text-5xl font-extrabold mb-2">{place.name}</h1>
          <p className="flex items-center gap-2 text-sm md:text-base opacity-90"><MapPin size={18} /> {place.district}, {place.division}</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* বাম পাশের কন্টেন্ট */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Overview */}
          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">Overview</h2>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
              {place.shortDescription || place.experience || 'বিস্তারিত তথ্য শীঘ্রই যুক্ত করা হবে।'}
            </p>
          </section>

          {/* How to Reach */}
          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">How to Reach</h2>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              {place.transport ? `যাতায়াতের মাধ্যম: ${place.transport}. ` : ''} 
              ঢাকা থেকে সরাসরি বাস বা ট্রেনে করে যাওয়া যায়। স্থানীয় যানবাহন (CNG, রিকশা) দিয়ে জায়গাটিতে পৌঁছানো সম্ভব।
            </p>
            
            {place.googleMapsLink && (
              <a href={place.googleMapsLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 bg-blue-50 text-blue-600 border border-blue-200 px-4 py-2 rounded-xl font-semibold hover:bg-blue-100 transition">
                <MapIcon size={18} /> View on Google Maps
              </a>
            )}
          </section>

          {/* Facilities (ডামি, পরে রিয়েল ডেটা বসানো যাবে) */}
          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">Facilities</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300"><Wifi size={18} className="text-brand-green"/> মোবাইল নেটওয়ার্ক</div>
              <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300"><UtensilsCrossed size={18} className="text-brand-green"/> খাবারের ব্যবস্থা</div>
              <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300"><CheckCircle2 size={18} className="text-brand-green"/> হোটেল / রিসোর্ট</div>
            </div>
          </section>

          {/* ✅ User Reviews (রিয়েল-টাইম কম্পোনেন্ট) */}
          <ReviewSection 
            placeId={place.id} 
            currentRating={place.rating} 
            reviewCount={place.reviewCount || 0} 
          />

        </div>

        {/* ডান পাশের সাইডবার */}
        <div className="space-y-6">
          
          {/* Info Card */}
          <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 sticky top-24">
            <h3 className="font-bold text-lg dark:text-white mb-4">Quick Info</h3>
            
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg text-green-600"><Clock size={20} /></div>
                <div>
                  <p className="text-xs text-gray-500">Best Time to Visit</p>
                  <p className="font-semibold text-sm dark:text-white">শীতকাল (অক্টোবর - ফেব্রুয়ারি)</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg text-green-600"><Wallet size={20} /></div>
                <div>
                  <p className="text-xs text-gray-500">Approximate Cost</p>
                  <p className="font-semibold text-sm dark:text-white">৳ {place.totalCost || '৩,০০০ - ৫,০০০'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg text-green-600"><ThumbsUp size={20} /></div>
                <div>
                  <p className="text-xs text-gray-500">Rating</p>
                  <p className="font-semibold text-sm dark:text-white flex items-center gap-1">
                    <Star size={14} className="fill-yellow-500 text-yellow-500"/> {place.rating || 'New'}
                  </p>
                </div>
              </div>
            </div>

            <button 
              onClick={() => navigate('/tracking', { state: { destination: { lat: place.lat || 23.68, lng: place.lng || 90.35, name: place.name } } })} 
              className="mt-6 w-full bg-brand-green text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-800 transition shadow-md"
            >
              <Navigation size={18} /> Get Directions
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}