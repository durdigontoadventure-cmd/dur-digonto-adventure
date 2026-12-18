import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, MapPin, Star, Clock, Wallet, 
  Map as MapIcon, Navigation, CheckCircle2, 
  Share2, ThumbsUp, Heart, Wifi, UtensilsCrossed,
  Camera, Video, DollarSign, Phone, ShieldCheck,
  Calendar, Users, Activity, ChevronRight, Loader2
} from 'lucide-react';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, increment } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import ReviewSection from '../components/ReviewSection';
import toast from 'react-hot-toast';

export default function PlaceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [showCostCalculator, setShowCostCalculator] = useState(false);
  const [costData, setCostData] = useState({
    people: 2,
    days: 2,
    transport: 500,
    hotel: 1000,
    food: 300,
    entryFee: 50,
    activities: 500,
  });

  useEffect(() => {
    const fetchPlace = async () => {
      try {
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

  const handleCheckIn = async () => {
    if (!user) return toast.error('চেক-ইন করতে লগইন করুন');
    try {
      const docRef = doc(db, 'destinations', id);
      const isCheckedIn = place.checkedInBy?.includes(user.uid);
      
      await updateDoc(docRef, {
        checkedInBy: isCheckedIn ? arrayRemove(user.uid) : arrayUnion(user.uid),
        checkInCount: increment(isCheckedIn ? -1 : 1)
      });
      
      setPlace(prev => ({
        ...prev,
        checkedInBy: isCheckedIn 
          ? (prev.checkedInBy || []).filter(uid => uid !== user.uid)
          : [...(prev.checkedInBy || []), user.uid],
        checkInCount: (prev.checkInCount || 0) + (isCheckedIn ? -1 : 1)
      }));
      
      toast.success(isCheckedIn ? 'চেক-ইন সরানো হয়েছে' : 'চেক-ইন সফল! 🎉');
    } catch (err) {
      toast.error('চেক-ইন করতে সমস্যা হয়েছে');
    }
  };

  const handleSave = async () => {
    if (!user) return toast.error('সেভ করতে লগইন করুন');
    try {
      const isSaved = profile?.savedSpots?.includes(id);
      await updateDoc(doc(db, 'users', user.uid), {
        savedSpots: isSaved ? arrayRemove(id) : arrayUnion(id)
      });
      toast.success(isSaved ? 'সেভ থেকে সরানো হয়েছে' : 'সেভ করা হয়েছে ❤️');
    } catch (err) {
      toast.error('সেভ করতে সমস্যা হয়েছে');
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: place.name, url });
      } catch (e) {
        console.log('Share cancelled');
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast.success('লিংক কপি হয়েছে!');
    }
  };

  const calculateTotalCost = () => {
    const { people, days, transport, hotel, food, entryFee, activities } = costData;
    return (transport + hotel + food + activities) * people * days + (entryFee * people);
  };

  if (loading) return (
    <div className="flex justify-center items-center min-h-screen bg-[#f7f8f7] dark:bg-brand-navy">
      <Loader2 className="animate-spin text-brand-green" size={48} />
    </div>
  );
  
  if (!place) return (
    <div className="text-center mt-20 text-gray-500 font-bold text-xl">Place Not Found</div>
  );

  const galleryImages = place.gallery?.length > 0 
    ? place.gallery 
    : [place.coverPhoto || place.image].filter(Boolean);

  const isCheckedIn = place.checkedInBy?.includes(user?.uid);
  const isSaved = profile?.savedSpots?.includes(id);

  return (
    <div className="bg-[#f7f8f7] dark:bg-brand-navy min-h-screen pb-24 font-sans">
      
      {/* Hero Image / Gallery */}
      <div className="relative h-[350px] md:h-[500px] w-full overflow-hidden">
        <img 
          src={galleryImages[activeImage] || place.coverPhoto || place.image || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} 
          alt={place.name} 
          className="w-full h-full object-cover transition-all duration-500" 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20"></div>
        
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
          <button onClick={() => navigate(-1)} className="p-2.5 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition">
            <ArrowLeft size={22} />
          </button>
          <div className="flex gap-2">
            <button onClick={handleShare} className="p-2.5 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition">
              <Share2 size={20} />
            </button>
            <button onClick={handleSave} className={`p-2.5 backdrop-blur-md rounded-full transition ${isSaved ? 'bg-red-500 text-white' : 'bg-white/20 text-white hover:bg-white/40'}`}>
              <Heart size={20} className={isSaved ? 'fill-white' : ''} />
            </button>
          </div>
        </div>

        {galleryImages.length > 1 && (
          <div className="absolute bottom-20 left-4 right-4 flex gap-2 overflow-x-auto z-10">
            {galleryImages.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setActiveImage(idx)}
                className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition flex-shrink-0 ${activeImage === idx ? 'border-brand-green' : 'border-white/50'}`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="absolute bottom-6 left-6 right-6 text-white z-10">
          <span className="bg-brand-green text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-2 inline-block">
            {place.category || 'Destination'}
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold mb-2">{place.name}</h1>
          <p className="flex items-center gap-2 text-sm md:text-base opacity-90">
            <MapPin size={18} /> 
            {[place.district, place.division].filter(Boolean).join(', ') || 'বাংলাদেশ'}
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <div className="lg:col-span-2 space-y-6">
          
          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700 flex items-center gap-2">
              <MapPin size={20} className="text-brand-green" /> Overview
            </h2>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
              {place.description || place.shortDescription || place.experience || 'বিস্তারিত তথ্য শীঘ্রই যুক্ত করা হবে।'}
            </p>
          </section>

          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">লোকেশন তথ্য</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {place.country && (
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                  <p className="text-xs text-gray-500">দেশ</p>
                  <p className="font-semibold text-sm dark:text-white">{place.country}</p>
                </div>
              )}
              {place.division && (
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                  <p className="text-xs text-gray-500">বিভাগ</p>
                  <p className="font-semibold text-sm dark:text-white">{place.division}</p>
                </div>
              )}
              {place.district && (
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                  <p className="text-xs text-gray-500">জেলা</p>
                  <p className="font-semibold text-sm dark:text-white">{place.district}</p>
                </div>
              )}
              {place.upazila && (
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                  <p className="text-xs text-gray-500">উপজেলা</p>
                  <p className="font-semibold text-sm dark:text-white">{place.upazila}</p>
                </div>
              )}
              {place.union && (
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                  <p className="text-xs text-gray-500">ইউনিয়ন</p>
                  <p className="font-semibold text-sm dark:text-white">{place.union}</p>
                </div>
              )}
              {place.village && (
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                  <p className="text-xs text-gray-500">গ্রাম/এলাকা</p>
                  <p className="font-semibold text-sm dark:text-white">{place.village}</p>
                </div>
              )}
            </div>
          </section>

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

          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">সুবিধাসমূহ</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {(place.facilities?.length > 0 ? place.facilities : ['মোবাইল নেটওয়ার্ক', 'খাবারের ব্যবস্থা', 'হোটেল / রিসোর্ট']).map((facility, idx) => (
                <div key={idx} className="flex items-center gap-2 text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                  <CheckCircle2 size={18} className="text-brand-green shrink-0" />
                  <span className="text-sm">{facility}</span>
                </div>
              ))}
            </div>
          </section>

          {place.activities?.length > 0 && (
            <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
              <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700 flex items-center gap-2">
                <Activity size={20} className="text-brand-green" /> কী কী করা যাবে
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {place.activities.map((activity, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                    <Activity size={18} className="text-brand-orange shrink-0" />
                    <span className="text-sm">{activity}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {place.safetyInfo && (
            <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
              <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700 flex items-center gap-2">
                <ShieldCheck size={20} className="text-brand-green" /> নিরাপত্তা নির্দেশনা
              </h2>
              <p className="text-gray-600 dark:text-gray-300">{place.safetyInfo}</p>
            </section>
          )}

          <ReviewSection placeId={place.id} currentRating={place.rating} reviewCount={place.reviewCount || 0} />
        </div>

        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 sticky top-24">
            <h3 className="font-bold text-lg dark:text-white mb-4">Quick Info</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg text-green-600"><Clock size={20} /></div>
                <div>
                  <p className="text-xs text-gray-500">সেরা সময়</p>
                  <p className="font-semibold text-sm dark:text-white">{place.bestTime || 'শীতকাল (অক্টোবর - ফেব্রুয়ারি)'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg text-green-600"><Wallet size={20} /></div>
                <div>
                  <p className="text-xs text-gray-500">আনুমানিক খরচ</p>
                  <p className="font-semibold text-sm dark:text-white">৳ {place.totalCost || '৩,০০০ - ৫,০০০'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg text-green-600"><DollarSign size={20} /></div>
                <div>
                  <p className="text-xs text-gray-500">প্রবেশ মূল্য</p>
                  <p className="font-semibold text-sm dark:text-white">৳ {place.entryFee || 'ফ্রি'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg text-green-600"><Clock size={20} /></div>
                <div>
                  <p className="text-xs text-gray-500">খোলা থাকার সময়</p>
                  <p className="font-semibold text-sm dark:text-white">{place.openingHours || 'সকাল ৮টা - সন্ধ্যা ৬টা'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg text-green-600"><ThumbsUp size={20} /></div>
                <div>
                  <p className="text-xs text-gray-500">রেটিং</p>
                  <p className="font-semibold text-sm dark:text-white flex items-center gap-1">
                    <Star size={14} className="fill-yellow-500 text-yellow-500"/> {place.rating || 'New'}
                  </p>
                </div>
              </div>
              {place.contactInfo && (
                <div className="flex items-start gap-3">
                  <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg text-green-600"><Phone size={20} /></div>
                  <div>
                    <p className="text-xs text-gray-500">যোগাযোগ</p>
                    <p className="font-semibold text-sm dark:text-white">{place.contactInfo}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 space-y-3">
              <button 
                onClick={() => navigate('/tracking', { state: { destination: { lat: place.lat || 23.68, lng: place.lng || 90.35, name: place.name } } })} 
                className="w-full bg-brand-green text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-800 transition shadow-md"
              >
                <Navigation size={18} /> Get Directions
              </button>
              <button 
                onClick={handleCheckIn}
                className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition shadow-md ${
                  isCheckedIn 
                    ? 'bg-blue-100 text-blue-700 border-2 border-blue-300' 
                    : 'bg-brand-orange text-white hover:bg-orange-600'
                }`}
              >
                <CheckCircle2 size={18} /> {isCheckedIn ? 'চেক-ইন করা হয়েছে ✓' : 'Check-in করুন'}
              </button>
              <button 
                onClick={() => setShowCostCalculator(!showCostCalculator)}
                className="w-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-gray-200 dark:hover:bg-gray-700 transition"
              >
                <Wallet size={18} /> খরচের হিসাব করুন
              </button>
            </div>

            {showCostCalculator && (
              <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-gray-500">কতজন যাবেন?</label>
                    <input type="number" min="1" value={costData.people} onChange={(e) => setCostData({...costData, people: parseInt(e.target.value) || 1})} className="w-full mt-1 px-3 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 text-sm dark:text-white" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">কতদিন?</label>
                    <input type="number" min="1" value={costData.days} onChange={(e) => setCostData({...costData, days: parseInt(e.target.value) || 1})} className="w-full mt-1 px-3 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 text-sm dark:text-white" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-gray-500">যাতায়াত (জনপ্রতি)</label>
                    <input type="number" value={costData.transport} onChange={(e) => setCostData({...costData, transport: parseInt(e.target.value) || 0})} className="w-full mt-1 px-3 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 text-sm dark:text-white" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">হোটেল (জনপ্রতি/রাত)</label>
                    <input type="number" value={costData.hotel} onChange={(e) => setCostData({...costData, hotel: parseInt(e.target.value) || 0})} className="w-full mt-1 px-3 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 text-sm dark:text-white" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">খাবার (জনপ্রতি/দিন)</label>
                    <input type="number" value={costData.food} onChange={(e) => setCostData({...costData, food: parseInt(e.target.value) || 0})} className="w-full mt-1 px-3 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 text-sm dark:text-white" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">প্রবেশ মূল্য (জনপ্রতি)</label>
                    <input type="number" value={costData.entryFee} onChange={(e) => setCostData({...costData, entryFee: parseInt(e.target.value) || 0})} className="w-full mt-1 px-3 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 text-sm dark:text-white" />
                  </div>
                </div>
                <div className="pt-3 border-t dark:border-gray-700">
                  <p className="text-sm text-gray-500">আনুমানিক মোট খরচ</p>
                  <p className="text-2xl font-extrabold text-brand-green">৳ {calculateTotalCost().toLocaleString()}</p>
                </div>
              </div>
            )}
          </div>

          {place.nearbyPlaces?.length > 0 && (
            <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
              <h3 className="font-bold text-lg dark:text-white mb-4">কাছাকাছি জায়গা</h3>
              <div className="space-y-3">
                {place.nearbyPlaces.map((nearby, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                    <MapPin size={16} className="text-brand-green" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{nearby}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}