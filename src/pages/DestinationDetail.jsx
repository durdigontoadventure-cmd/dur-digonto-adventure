import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, MapPin, Calendar, Wallet, Star, 
  Map, Users, Navigation, Image as ImageIcon, 
  Compass, CheckCircle2, User
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

export default function DestinationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [destination, setDestination] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDestination = async () => {
      try {
        // ১. ফায়ারবেস থেকে ডেটা আনার চেষ্টা
        const docRef = doc(db, 'destinations', id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setDestination({ id: docSnap.id, ...docSnap.data() });
        } else {
          // ২. ফায়ারবেসে না থাকলে লোকাল স্টোরেজ থেকে খোঁজা
          loadFromLocalStorage();
        }
      } catch (error) {
        console.error("Firebase fetch error:", error);
        loadFromLocalStorage();
      } finally {
        setLoading(false);
      }
    };

    fetchDestination();
    window.scrollTo(0, 0); // পেজ লোড হলে উপরে স্ক্রল হবে
  }, [id]);

  const loadFromLocalStorage = () => {
    const localData = JSON.parse(localStorage.getItem('dda_destinations') || '[]');
    const found = localData.find(item => item.id === id);
    if (found) {
      setDestination(found);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 pt-20">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-green-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!destination) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 pt-20 px-4">
        <Compass size={64} className="text-gray-300 mb-4" />
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Destination Not Found</h2>
        <p className="text-gray-500 mb-6 text-center">The place you are looking for doesn't exist or was removed.</p>
        <button onClick={() => navigate('/destinations')} className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-bold">
          Back to Destinations
        </button>
      </div>
    );
  }

  // গ্যালারি ছবিগুলোকে কমা দিয়ে আলাদা করা (যদি থাকে)
  const galleryImages = destination.galleryPhotos 
    ? destination.galleryPhotos.split(',').map(url => url.trim()).filter(url => url !== '') 
    : [];

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-gray-900 pb-24 pt-20 font-sans">
      
      {/* ১. Cover Photo & Top Bar */}
      <div className="relative h-[300px] md:h-[450px] w-full max-w-7xl mx-auto md:rounded-b-3xl overflow-hidden shadow-lg">
        <img 
          src={destination.coverPhoto || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80'} 
          alt={destination.name} 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10"></div>
        
        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)} 
          className="absolute top-4 left-4 bg-white/20 backdrop-blur-md p-2.5 rounded-full text-white hover:bg-white/40 transition z-20"
        >
          <ArrowLeft size={24} />
        </button>

        {/* Title & Location Info */}
        <div className="absolute bottom-6 left-6 right-6 z-10 text-white">
          <span className="bg-green-600 text-white text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider mb-3 inline-block">
            {destination.category || 'Destination'}
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold mb-2">{destination.name}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm md:text-base font-medium opacity-90">
            <p className="flex items-center gap-1.5"><MapPin size={18} /> {destination.district}, {destination.division}</p>
            <p className="flex items-center gap-1.5"><Star size={18} className="text-yellow-400 fill-yellow-400" /> {destination.rating || 0} Rating</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* বাম দিকের কন্টেন্ট (Story, Details) */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Overview */}
            <section className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 border-b pb-2">Overview</h2>
              <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                {destination.shortDescription || 'No overview provided.'}
              </p>
            </section>

            {/* Travel Experience */}
            <section className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 border-b pb-2 flex items-center gap-2">
                <Compass className="text-green-600" /> Travel Experience
              </h2>
              <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap mb-6">
                {destination.experience || 'The traveler did not share their story.'}
              </p>
              
              {destination.bestMoment && (
                <div className="bg-green-50 dark:bg-gray-900 p-4 rounded-xl border-l-4 border-green-600">
                  <h3 className="text-sm font-bold text-green-800 dark:text-green-400 mb-1 flex items-center gap-1">
                    <Star size={16} /> Best Moment
                  </h3>
                  <p className="text-sm text-gray-700 dark:text-gray-300 italic">"{destination.bestMoment}"</p>
                </div>
              )}
            </section>

            {/* Photo Gallery */}
            {galleryImages.length > 0 && (
              <section className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 border-b pb-2 flex items-center gap-2">
                  <ImageIcon className="text-green-600" /> Photo Gallery
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {galleryImages.map((img, idx) => (
                    <img 
                      key={idx} 
                      src={img} 
                      alt={`Gallery ${idx}`} 
                      className="w-full h-32 md:h-40 object-cover rounded-xl hover:scale-105 transition-transform cursor-pointer"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* ডান দিকের সাইডবার (Info Cards) */}
          <div className="space-y-6">
            
            {/* Visit Info Card */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
              <h3 className="font-bold text-gray-800 dark:text-white mb-4">Travel Details</h3>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="bg-green-100 dark:bg-gray-700 p-2 rounded-lg text-green-600"><Calendar size={20} /></div>
                  <div>
                    <p className="text-xs text-gray-500">Visited On</p>
                    <p className="font-semibold text-gray-800 dark:text-white">{destination.visitDate || 'Not specified'}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="bg-green-100 dark:bg-gray-700 p-2 rounded-lg text-green-600"><Navigation size={20} /></div>
                  <div>
                    <p className="text-xs text-gray-500">Transport Used</p>
                    <p className="font-semibold text-gray-800 dark:text-white">{destination.transport || 'Not specified'}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="bg-green-100 dark:bg-gray-700 p-2 rounded-lg text-green-600"><Users size={20} /></div>
                  <div>
                    <p className="text-xs text-gray-500">Companions</p>
                    <p className="font-semibold text-gray-800 dark:text-white">{destination.companions || 'Solo Trip'}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="bg-green-100 dark:bg-gray-700 p-2 rounded-lg text-green-600"><Wallet size={20} /></div>
                  <div>
                    <p className="text-xs text-gray-500">Total Expense</p>
                    <p className="font-semibold text-gray-800 dark:text-white">৳ {destination.totalCost || '0'}</p>
                  </div>
                </div>
              </div>

              {/* Google Maps Button */}
              {destination.googleMapsLink && (
                <a 
                  href={destination.googleMapsLink} 
                  target="_blank" 
                  rel="noreferrer"
                  className="mt-6 w-full bg-blue-50 text-blue-600 border border-blue-200 py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-blue-100 transition"
                >
                  <Map size={18} /> View on Google Maps
                </a>
              )}
            </div>

            {/* Contributor Card */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
              <h3 className="font-bold text-gray-800 dark:text-white mb-4">Added By</h3>
              <Link to={`/profile/${destination.authorName}`} className="flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-700 p-2 -m-2 rounded-xl transition">
                <img 
                  src={destination.authorAvatar || `https://ui-avatars.com/api/?name=${destination.authorName}&background=2E7D32&color=fff`} 
                  alt="Author" 
                  className="w-12 h-12 rounded-full object-cover border-2 border-green-600"
                />
                <div>
                  <p className="font-bold text-gray-800 dark:text-white flex items-center gap-1">
                    {destination.authorName} <CheckCircle2 size={14} className="text-green-500" />
                  </p>
                  <p className="text-xs text-gray-500">Community Explorer</p>
                </div>
              </Link>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}