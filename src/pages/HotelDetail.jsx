import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  doc, getDoc, updateDoc, arrayUnion, arrayRemove, increment,
  collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp, getDocs
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft, MapPin, Star, Heart, Share2, Navigation, Phone, Mail,
  Globe, Clock, Users, Bed, Wifi, UtensilsCrossed, Car, Waves,
  Dumbbell, ShieldCheck, CheckCircle2, Loader2, X, Calendar, DollarSign,
  MessageCircle, ThumbsUp, Send, Trash2, Image as ImageIcon, ChevronLeft,
  ChevronRight, ExternalLink, AlertCircle, RefreshCw
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import toast from 'react-hot-toast';
import { timeAgo } from '../lib/dateUtils';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function HotelDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const [hotel, setHotel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [bookingData, setBookingData] = useState({
    checkIn: '',
    checkOut: '',
    adults: 2,
    children: 0,
    roomType: '',
    numberOfRooms: 1,
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    specialRequests: '',
    paymentMethod: 'cash',
  });
  const [bookingLoading, setBookingLoading] = useState(false);

  // ✅ হোটেল লোড
  useEffect(() => {
    const fetchHotel = async () => {
      try {
        const docRef = doc(db, 'hotels', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = { id: docSnap.id, ...docSnap.data() };
          setHotel(data);
          // ডিফল্ট রুম টাইপ
          if (data.roomTypes?.length > 0) {
            setBookingData(prev => ({ ...prev, roomType: data.roomTypes[0].id || data.roomTypes[0].name }));
          }
        } else {
          setError('হোটেলটি খুঁজে পাওয়া যায়নি!');
        }
      } catch (err) {
        console.error(err);
        setError('হোটেলটি লোড করতে সমস্যা হয়েছে');
      } finally {
        setLoading(false);
      }
    };
    fetchHotel();
    window.scrollTo(0, 0);
  }, [id]);

  // ✅ রিভিউ লোড
  useEffect(() => {
    if (!id) return;
    const q = query(
      collection(db, 'hotelReviews'),
      where('hotelId', '==', id),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setReviews(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setReviewsLoading(false);
    }, (err) => {
      console.error(err);
      setReviewsLoading(false);
    });
    return () => unsub();
  }, [id]);

  // ✅ সেভ/আনসেভ
  const toggleSave = async () => {
    if (!user) return toast.error('সেভ করতে লগইন করুন');
    try {
      const isSaved = profile?.savedHotels?.includes(id);
      await updateDoc(doc(db, 'users', user.uid), {
        savedHotels: isSaved ? arrayRemove(id) : arrayUnion(id),
      });
      toast.success(isSaved ? 'সেভ থেকে সরানো হয়েছে' : 'সেভ করা হয়েছে ❤️');
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ শেয়ার
  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: hotel.name, url });
      } catch (e) {}
    } else {
      await navigator.clipboard.writeText(url);
      toast.success('লিংক কপি হয়েছে!');
    }
  };

  // ✅ দিকনির্দেশনা
  const handleDirections = () => {
    if (!hotel.lat || !hotel.lng) return toast.error('লোকেশন পাওয়া যায়নি');
    navigate('/tracking', {
      state: { destination: { lat: hotel.lat, lng: hotel.lng, name: hotel.name } }
    });
  };

  // ✅ বুকিং সাবমিট
  const handleBooking = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('বুকিং করতে লগইন করুন');
    if (!bookingData.checkIn || !bookingData.checkOut) {
      return toast.error('চেক-ইন ও চেক-আউট তারিখ দিন');
    }
    if (!bookingData.guestName || !bookingData.guestPhone) {
      return toast.error('নাম ও ফোন নম্বর দিন');
    }

    setBookingLoading(true);
    try {
      const selectedRoom = hotel.roomTypes?.find(r => (r.id || r.name) === bookingData.roomType);
      const pricePerNight = selectedRoom?.price || hotel.price || 0;
      const nights = Math.ceil(
        (new Date(bookingData.checkOut) - new Date(bookingData.checkIn)) / (1000 * 60 * 60 * 24)
      );
      const totalPrice = pricePerNight * nights * bookingData.numberOfRooms;

      await addDoc(collection(db, 'hotelBookings'), {
        hotelId: hotel.id,
        hotelName: hotel.name,
        hotelCover: hotel.coverPhoto || '',
        userId: user.uid,
        userName: profile?.name || bookingData.guestName,
        userEmail: user.email,
        userPhone: bookingData.guestPhone,
        guestName: bookingData.guestName,
        guestEmail: bookingData.guestEmail,
        guestPhone: bookingData.guestPhone,
        checkInDate: bookingData.checkIn,
        checkOutDate: bookingData.checkOut,
        adults: bookingData.adults,
        children: bookingData.children,
        roomType: bookingData.roomType,
        numberOfRooms: bookingData.numberOfRooms,
        nights,
        totalPrice,
        specialRequests: bookingData.specialRequests,
        paymentMethod: bookingData.paymentMethod,
        paymentStatus: 'pending',
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      toast.success('বুকিং রিকোয়েস্ট পাঠানো হয়েছে! ✅');
      setShowBookingModal(false);
      setBookingData({
        checkIn: '', checkOut: '', adults: 2, children: 0,
        roomType: hotel.roomTypes?.[0]?.id || hotel.roomTypes?.[0]?.name || '',
        numberOfRooms: 1, guestName: '', guestEmail: '', guestPhone: '',
        specialRequests: '', paymentMethod: 'cash',
      });
    } catch (err) {
      console.error(err);
      toast.error('বুকিং করতে সমস্যা হয়েছে');
    } finally {
      setBookingLoading(false);
    }
  };

  // ✅ রিভিউ সাবমিট
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('রিভিউ দিতে লগইন করুন');
    if (!reviewText.trim()) return toast.error('রিভিউ লিখুন');

    setSubmittingReview(true);
    try {
      await addDoc(collection(db, 'hotelReviews'), {
        hotelId: id,
        userId: user.uid,
        userName: profile?.name || 'User',
        userAvatar: profile?.avatar || '',
        rating: reviewRating,
        reviewText: reviewText.trim(),
        createdAt: serverTimestamp(),
      });

      // হোটেলের রেটিং আপডেট (গড়)
      const hotelRef = doc(db, 'hotels', id);
      const newTotal = (hotel.totalReviews || 0) + 1;
      const newAvg = ((hotel.userRating || 0) * (hotel.totalReviews || 0) + reviewRating) / newTotal;
      await updateDoc(hotelRef, {
        userRating: parseFloat(newAvg.toFixed(2)),
        totalReviews: increment(1),
      });

      setHotel(prev => ({
        ...prev,
        userRating: parseFloat(newAvg.toFixed(2)),
        totalReviews: (prev.totalReviews || 0) + 1,
      }));

      setReviewText('');
      setReviewRating(5);
      toast.success('রিভিউ যোগ হয়েছে! 🎉');
    } catch (err) {
      console.error(err);
      toast.error('রিভিউ দিতে সমস্যা হয়েছে');
    } finally {
      setSubmittingReview(false);
    }
  };

  // ✅ রিভিউ ডিলিট
  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('রিভিউ ডিলিট করতে চান?')) return;
    try {
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'hotelReviews', reviewId));
      toast.success('রিভিউ ডিলিট হয়েছে');
    } catch (err) {
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-[#f7f8f7] dark:bg-brand-navy">
        <Loader2 className="animate-spin text-brand-green" size={40} />
      </div>
    );
  }

  if (error || !hotel) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#f7f8f7] dark:bg-brand-navy">
        <AlertCircle size={60} className="text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">হোটেল পাওয়া যায়নি</h2>
        <p className="text-gray-500 mb-6 text-center">{error}</p>
        <button
          onClick={() => navigate('/hotels')}
          className="bg-brand-green text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-700 transition"
        >
          হোটেল লিস্টে ফিরে যান
        </button>
      </div>
    );
  }

  const gallery = hotel.gallery?.length > 0
    ? [hotel.coverPhoto, ...hotel.gallery].filter(Boolean)
    : [hotel.coverPhoto || hotel.image || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200'];

  const isSaved = profile?.savedHotels?.includes(id);

  return (
    <div className="bg-[#f7f8f7] dark:bg-brand-navy min-h-screen pb-24 font-sans">
      
      {/* Hero Image / Gallery */}
      <div className="relative h-[350px] md:h-[500px] w-full overflow-hidden">
        <img
          src={gallery[activeImage]}
          alt={hotel.name}
          className="w-full h-full object-cover transition-all duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />
        
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
          <button
            onClick={() => navigate(-1)}
            className="p-2.5 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"
          >
            <ArrowLeft size={22} />
          </button>
          <div className="flex gap-2">
            <button
              onClick={handleShare}
              className="p-2.5 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"
            >
              <Share2 size={20} />
            </button>
            <button
              onClick={toggleSave}
              className={`p-2.5 backdrop-blur-md rounded-full transition ${isSaved ? 'bg-red-500 text-white' : 'bg-white/20 text-white hover:bg-white/40'}`}
            >
              <Heart size={20} className={isSaved ? 'fill-white' : ''} />
            </button>
          </div>
        </div>

        {gallery.length > 1 && (
          <>
            <button
              onClick={() => setActiveImage(prev => prev === 0 ? gallery.length - 1 : prev - 1)}
              className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/60 text-white p-2 rounded-full hover:bg-black/80"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={() => setActiveImage(prev => prev === gallery.length - 1 ? 0 : prev + 1)}
              className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/60 text-white p-2 rounded-full hover:bg-black/80"
            >
              <ChevronRight size={20} />
            </button>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
              {gallery.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  className={`w-2 h-2 rounded-full transition ${activeImage === idx ? 'bg-white w-6' : 'bg-white/50'}`}
                />
              ))}
            </div>
          </>
        )}

        <div className="absolute bottom-6 left-6 right-6 text-white z-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-brand-green text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              {hotel.type || 'Hotel'}
            </span>
            {hotel.featured && (
              <span className="bg-yellow-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                ⭐ Featured
              </span>
            )}
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold mb-2">{hotel.name}</h1>
          <p className="flex items-center gap-2 text-sm md:text-base opacity-90">
            <MapPin size={18} /> {hotel.area || hotel.district}{hotel.division && `, ${hotel.division}`}
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Content */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Overview */}
          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">
              Overview
            </h2>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
              {hotel.description || hotel.shortDescription || 'বিস্তারিত তথ্য শীঘ্রই যুক্ত করা হবে।'}
            </p>
          </section>

          {/* Room Types */}
          {hotel.roomTypes?.length > 0 && (
            <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
              <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700 flex items-center gap-2">
                <Bed size={20} className="text-brand-green" /> রুমের ধরন
              </h2>
              <div className="space-y-3">
                {hotel.roomTypes.map((room, idx) => (
                  <div key={idx} className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-bold text-gray-800 dark:text-white">{room.name}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          <Users size={12} className="inline mr-1" /> সর্বোচ্চ {room.capacity} জন
                        </p>
                      </div>
                      <p className="font-extrabold text-brand-green text-lg">৳ {room.price}<span className="text-xs font-normal text-gray-500">/night</span></p>
                    </div>
                    {room.amenities?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {room.amenities.map((a, i) => (
                          <span key={i} className="text-[10px] bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">
                            {a}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Amenities */}
          {hotel.amenities?.length > 0 && (
            <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
              <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">
                সুবিধাসমূহ
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {hotel.amenities.map((a, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                    <CheckCircle2 size={18} className="text-brand-green shrink-0" />
                    <span className="text-sm">{a}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Location Map */}
          {hotel.lat && hotel.lng && (
            <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
              <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">
                লোকেশন
              </h2>
              <div className="h-64 w-full rounded-xl overflow-hidden relative z-0">
                <MapContainer
                  center={[hotel.lat, hotel.lng]}
                  zoom={15}
                  style={{ height: '100%', width: '100%' }}
                  scrollWheelZoom={false}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={[hotel.lat, hotel.lng]}>
                    <Popup>
                      <strong>{hotel.name}</strong><br />
                      {hotel.area || hotel.district}
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
              <button
                onClick={handleDirections}
                className="mt-4 w-full bg-brand-green text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-700 transition"
              >
                <Navigation size={16} /> Get Directions
              </button>
            </section>
          )}

          {/* Reviews Section */}
          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700 flex items-center gap-2">
              <MessageCircle size={20} className="text-brand-green" /> রিভিউ ({hotel.totalReviews || reviews.length})
            </h2>

            {/* Review Form */}
            {user ? (
              <form onSubmit={handleReviewSubmit} className="mb-6 bg-gray-50 dark:bg-gray-800 p-4 rounded-xl">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">রেটিং:</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="transition"
                      >
                        <Star
                          size={20}
                          className={star <= reviewRating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  rows={3}
                  placeholder="আপনার অভিজ্ঞতা লিখুন..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"
                />
                <button
                  type="submit"
                  disabled={submittingReview || !reviewText.trim()}
                  className="mt-3 bg-brand-green text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-700 transition disabled:opacity-50 flex items-center gap-2"
                >
                  {submittingReview ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  রিভিউ পাঠান
                </button>
              </form>
            ) : (
              <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl text-sm text-blue-700 dark:text-blue-400">
                রিভিউ দিতে <Link to="/login" className="underline font-bold">লগইন করুন</Link>
              </div>
            )}

            {/* Reviews List */}
            {reviewsLoading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="animate-spin text-brand-green" size={24} />
              </div>
            ) : reviews.length === 0 ? (
              <p className="text-center text-gray-500 text-sm py-6">কোনো রিভিউ নেই। প্রথম রিভিউ দিন!</p>
            ) : (
              <div className="space-y-4">
                {reviews.map(review => (
                  <div key={review.id} className="flex gap-3">
                    <img
                      src={review.userAvatar || `https://ui-avatars.com/api/?name=${review.userName}`}
                      alt=""
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                        <div className="flex justify-between items-start mb-1">
                          <div>
                            <p className="font-bold text-sm text-gray-800 dark:text-white">{review.userName}</p>
                            <div className="flex items-center gap-1 mt-0.5">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  size={12}
                                  className={i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-gray-500">
                              {review.createdAt?.toDate?.().toLocaleDateString() || 'N/A'}
                            </span>
                            {(review.userId === user?.uid || profile?.role === 'admin') && (
                              <button
                                onClick={() => handleDeleteReview(review.id)}
                                className="text-red-400 hover:text-red-600 p-1"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">{review.reviewText}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          
          {/* Quick Info Card */}
          <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 sticky top-24">
            <div className="text-center mb-4">
              <p className="text-3xl font-extrabold text-brand-green">
                ৳ {hotel.roomTypes?.[0]?.price || hotel.price || 'N/A'}
              </p>
              <p className="text-xs text-gray-500">প্রতি রাত</p>
              <div className="flex items-center justify-center gap-1 mt-2">
                <Star size={14} className="fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-bold text-gray-800 dark:text-white">
                  {hotel.userRating || hotel.rating || '4.5'}
                </span>
                <span className="text-xs text-gray-500">({hotel.totalReviews || 0} reviews)</span>
              </div>
            </div>

            <button
              onClick={() => {
                if (!user) return toast.error('বুকিং করতে লগইন করুন');
                setBookingData(prev => ({
                  ...prev,
                  guestName: profile?.name || '',
                  guestEmail: user.email || '',
                }));
                setShowBookingModal(true);
              }}
              className="w-full bg-brand-green text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-700 transition shadow-md mb-3"
            >
              <Calendar size={18} /> বুকিং করুন
            </button>

            <div className="space-y-3 pt-4 border-t border-gray-100 dark:border-gray-800">
              {hotel.checkInTime && (
                <div className="flex items-center gap-2 text-sm">
                  <Clock size={16} className="text-brand-green" />
                  <span className="text-gray-600 dark:text-gray-400">চেক-ইন: {hotel.checkInTime}</span>
                </div>
              )}
              {hotel.checkOutTime && (
                <div className="flex items-center gap-2 text-sm">
                  <Clock size={16} className="text-brand-green" />
                  <span className="text-gray-600 dark:text-gray-400">চেক-আউট: {hotel.checkOutTime}</span>
                </div>
              )}
              {hotel.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone size={16} className="text-brand-green" />
                  <span className="text-gray-600 dark:text-gray-400">{hotel.phone}</span>
                </div>
              )}
              {hotel.email && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail size={16} className="text-brand-green" />
                  <span className="text-gray-600 dark:text-gray-400">{hotel.email}</span>
                </div>
              )}
              {hotel.website && (
                <a
                  href={hotel.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-brand-green hover:underline"
                >
                  <Globe size={16} /> ওয়েবসাইট দেখুন
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ✅ Booking Modal */}
      {showBookingModal && (
        <div
          className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowBookingModal(false)}
        >
          <div
            className="bg-white dark:bg-gray-900 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">বুকিং করুন</h2>
              <button
                onClick={() => setShowBookingModal(false)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleBooking} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">চেক-ইন *</label>
                  <input
                    type="date"
                    value={bookingData.checkIn}
                    onChange={(e) => setBookingData(prev => ({ ...prev, checkIn: e.target.value }))}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full mt-1 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">চেক-আউট *</label>
                  <input
                    type="date"
                    value={bookingData.checkOut}
                    onChange={(e) => setBookingData(prev => ({ ...prev, checkOut: e.target.value }))}
                    min={bookingData.checkIn || new Date().toISOString().split('T')[0]}
                    className="w-full mt-1 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">প্রাপ্তবয়স্ক</label>
                  <input
                    type="number"
                    min="1"
                    value={bookingData.adults}
                    onChange={(e) => setBookingData(prev => ({ ...prev, adults: parseInt(e.target.value) || 1 }))}
                    className="w-full mt-1 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">শিশু</label>
                  <input
                    type="number"
                    min="0"
                    value={bookingData.children}
                    onChange={(e) => setBookingData(prev => ({ ...prev, children: parseInt(e.target.value) || 0 }))}
                    className="w-full mt-1 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                  />
                </div>
              </div>

              {hotel.roomTypes?.length > 0 && (
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">রুমের ধরন</label>
                  <select
                    value={bookingData.roomType}
                    onChange={(e) => setBookingData(prev => ({ ...prev, roomType: e.target.value }))}
                    className="w-full mt-1 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                  >
                    {hotel.roomTypes.map((room, idx) => (
                      <option key={idx} value={room.id || room.name}>
                        {room.name} - ৳{room.price}/night
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">রুমের সংখ্যা</label>
                <input
                  type="number"
                  min="1"
                  value={bookingData.numberOfRooms}
                  onChange={(e) => setBookingData(prev => ({ ...prev, numberOfRooms: parseInt(e.target.value) || 1 }))}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">অতিথির নাম *</label>
                <input
                  type="text"
                  value={bookingData.guestName}
                  onChange={(e) => setBookingData(prev => ({ ...prev, guestName: e.target.value }))}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">ফোন নম্বর *</label>
                <input
                  type="tel"
                  value={bookingData.guestPhone}
                  onChange={(e) => setBookingData(prev => ({ ...prev, guestPhone: e.target.value }))}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">পেমেন্ট পদ্ধতি</label>
                <select
                  value={bookingData.paymentMethod}
                  onChange={(e) => setBookingData(prev => ({ ...prev, paymentMethod: e.target.value }))}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                >
                  <option value="cash">Cash on Arrival</option>
                  <option value="bkash">bKash</option>
                  <option value="nagad">Nagad</option>
                  <option value="rocket">Rocket</option>
                  <option value="card">Credit/Debit Card</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">বিশেষ অনুরোধ (ঐচ্ছিক)</label>
                <textarea
                  value={bookingData.specialRequests}
                  onChange={(e) => setBookingData(prev => ({ ...prev, specialRequests: e.target.value }))}
                  rows={2}
                  placeholder="যেমন: সি ভিউ রুম চাই..."
                  className="w-full mt-1 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={bookingLoading}
                className="w-full bg-brand-green text-white py-3 rounded-xl font-bold hover:bg-green-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {bookingLoading ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                বুকিং নিশ্চিত করুন
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}