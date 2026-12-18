import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  collection, query, where, onSnapshot, doc, updateDoc, deleteDoc
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import {
  Check, X, MapPin, Eye, Clock, User, Calendar, Search, Trash2, Star,
  ShieldCheck, Loader2, Hotel as HotelIcon, Image as ImageIcon, DollarSign,
  TrendingUp, Bed, Phone, Mail, Globe, AlertTriangle, RefreshCw, Filter
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminHotels() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('pending'); // pending | approved | all
  const [typeFilter, setTypeFilter] = useState('all');

  // ✅ হোটেল লোড
  useEffect(() => {
    setLoading(true);
    let q;

    if (activeTab === 'pending') {
      q = query(collection(db, 'hotels'), where('status', '==', 'pending'));
    } else if (activeTab === 'approved') {
      q = query(collection(db, 'hotels'), where('status', '==', 'approved'));
    } else {
      q = query(collection(db, 'hotels'));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // ক্লায়েন্ট সাইডে সর্ট
      data.sort((a, b) => {
        const dateA = a.createdAt?.toMillis?.() || 0;
        const dateB = b.createdAt?.toMillis?.() || 0;
        return dateB - dateA;
      });
      
      setHotels(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching hotels:", error);
      toast.error("হোটেল ডেটা লোড করতে সমস্যা হয়েছে");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [activeTab]);

  // ✅ অ্যাপ্রুভ
  const handleApprove = async (id, name) => {
    if (!window.confirm(`আপনি কি "${name}" অ্যাপ্রুভ করতে চান?`)) return;
    try {
      await updateDoc(doc(db, 'hotels', id), {
        status: 'approved',
        approvedAt: new Date(),
      });
      toast.success(`"${name}" অ্যাপ্রুভ করা হয়েছে!`);
    } catch (error) {
      console.error(error);
      toast.error('অ্যাপ্রুভ করতে সমস্যা হয়েছে।');
    }
  };

  // ✅ রিজেক্ট (পেন্ডিং এ ফেরত)
  const handleReject = async (id, name) => {
    if (!window.confirm(`আপনি কি "${name}" রিজেক্ট করতে চান?`)) return;
    try {
      await updateDoc(doc(db, 'hotels', id), {
        status: 'pending',
      });
      toast.success(`"${name}" পেন্ডিং এ পাঠানো হয়েছে।`);
    } catch (error) {
      console.error(error);
      toast.error('রিজেক্ট করতে সমস্যা হয়েছে।');
    }
  };

  // ✅ ডিলিট
  const handleDelete = async (id, name) => {
    if (!window.confirm(`আপনি কি "${name}" স্থায়ীভাবে ডিলিট করতে চান?`)) return;
    try {
      await deleteDoc(doc(db, 'hotels', id));
      toast.success(`"${name}" ডিলিট করা হয়েছে।`);
    } catch (error) {
      console.error(error);
      toast.error('ডিলিট করতে সমস্যা হয়েছে।');
    }
  };

  // ✅ ফিচারড টগল
  const handleFeature = async (id, currentStatus, name) => {
    try {
      await updateDoc(doc(db, 'hotels', id), { featured: !currentStatus });
      toast.success(currentStatus ? `"${name}" ফিচারড থেকে সরানো হয়েছে।` : `"${name}" ফিচারড করা হয়েছে!`);
    } catch (error) {
      console.error(error);
      toast.error('ফিচারড স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।');
    }
  };

  // ✅ ট্রেন্ডিং টগল
  const handleTrending = async (id, currentStatus, name) => {
    try {
      await updateDoc(doc(db, 'hotels', id), { trending: !currentStatus });
      toast.success(currentStatus ? `"${name}" ট্রেন্ডিং থেকে সরানো হয়েছে।` : `"${name}" ট্রেন্ডিং করা হয়েছে!`);
    } catch (error) {
      console.error(error);
      toast.error('ট্রেন্ডিং স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।');
    }
  };

  // ✅ ফিল্টার
  const filteredHotels = hotels.filter(hotel => {
    const matchSearch =
      hotel.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      hotel.district?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      hotel.area?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      hotel.authorName?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchType = typeFilter === 'all' || hotel.type === typeFilter;
    
    return matchSearch && matchType;
  });

  const getTypeLabel = (type) => {
    const labels = {
      luxury: 'Luxury',
      resort: 'Resort',
      budget: 'Budget',
      guesthouse: 'Guest House',
      homestay: 'Homestay',
      cottage: 'Cottage',
      treehouse: 'Treehouse',
      houseboat: 'Houseboat',
      camping: 'Camping',
    };
    return labels[type] || type || 'Hotel';
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { color: 'bg-yellow-100 text-yellow-700', text: 'Pending' },
      approved: { color: 'bg-green-100 text-green-700', text: 'Approved' },
      rejected: { color: 'bg-red-100 text-red-700', text: 'Rejected' },
    };
    return badges[status] || badges.pending;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <HotelIcon className="text-green-600" /> Manage Hotels
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Review, approve, or manage hotels and resorts</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Hotels', value: hotels.length, icon: HotelIcon, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Pending', value: hotels.filter(h => h.status === 'pending').length, icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
          { label: 'Approved', value: hotels.filter(h => h.status === 'approved').length, icon: Check, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20' },
          { label: 'Featured', value: hotels.filter(h => h.featured).length, icon: Star, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20' },
        ].map((stat, idx) => (
          <div key={idx} className={`${stat.bg} rounded-2xl p-4 border border-gray-100 dark:border-gray-800`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 font-semibold uppercase">{stat.label}</p>
                <p className={`text-2xl font-extrabold ${stat.color}`}>{stat.value}</p>
              </div>
              <stat.icon size={28} className={stat.color} />
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
            activeTab === 'pending' ? 'border-green-600 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          Pending Approvals
        </button>
        <button
          onClick={() => setActiveTab('approved')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
            activeTab === 'approved' ? 'border-green-600 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          Approved Hotels
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
            activeTab === 'all' ? 'border-green-600 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          All Hotels
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="হোটেলের নাম, জেলা বা এলাকা খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-sm dark:text-white"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
        >
          <option value="all">সব ধরন</option>
          <option value="luxury">Luxury</option>
          <option value="resort">Resort</option>
          <option value="budget">Budget</option>
          <option value="guesthouse">Guest House</option>
          <option value="homestay">Homestay</option>
          <option value="cottage">Cottage</option>
          <option value="camping">Camping</option>
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-green-600" size={40} />
        </div>
      ) : filteredHotels.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
          <ShieldCheck size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">কোনো হোটেল পাওয়া যায়নি</h3>
          <p className="text-gray-500">এই ট্যাবে কোনো হোটেল নেই।</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredHotels.map(hotel => {
            const statusBadge = getStatusBadge(hotel.status);
            
            return (
              <div
                key={hotel.id}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col"
              >
                {/* Image & Badges */}
                <div className="relative h-48 bg-gray-200 dark:bg-gray-700">
                  <img
                    src={hotel.coverPhoto || hotel.image || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'}
                    alt={hotel.name}
                    className="w-full h-full object-cover"
                  />
                  
                  <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                    {hotel.featured && (
                      <span className="bg-yellow-500 text-white text-[11px] font-bold px-2 py-1 rounded-md flex items-center gap-1 shadow-sm">
                        <Star size={12} className="fill-white" /> Featured
                      </span>
                    )}
                    {hotel.trending && (
                      <span className="bg-orange-500 text-white text-[11px] font-bold px-2 py-1 rounded-md flex items-center gap-1 shadow-sm">
                        <TrendingUp size={12} /> Trending
                      </span>
                    )}
                    {activeTab === 'pending' && (
                      <span className="bg-yellow-100 text-yellow-700 text-[11px] font-bold px-2 py-1 rounded-md flex items-center gap-1 shadow-sm">
                        <Clock size={12} /> Pending
                      </span>
                    )}
                  </div>
                  
                  {/* Status Badge */}
                  <div className="absolute top-3 right-3">
                    <span className={`${statusBadge.color} text-[11px] font-bold px-2 py-1 rounded-md shadow-sm`}>
                      {statusBadge.text}
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="text-lg font-bold text-gray-800 dark:text-white line-clamp-1">{hotel.name}</h3>
                  <p className="text-sm text-gray-500 flex items-center gap-1 mt-1 mb-3">
                    <MapPin size={14} /> {hotel.area || hotel.district}{hotel.division && `, ${hotel.division}`}
                  </p>

                  {/* Hotel Info */}
                  <div className="flex flex-wrap gap-3 text-xs text-gray-500 mb-3">
                    <span className="flex items-center gap-1">
                      <HotelIcon size={12} /> {getTypeLabel(hotel.type)}
                    </span>
                    {hotel.userRating && (
                      <span className="flex items-center gap-1">
                        <Star size={12} className="fill-yellow-400 text-yellow-400" /> {hotel.userRating}
                      </span>
                    )}
                    {hotel.roomTypes?.length > 0 && (
                      <span className="flex items-center gap-1">
                        <Bed size={12} /> {hotel.roomTypes.length} রুম টাইপ
                      </span>
                    )}
                    {hotel.coverPhoto && (
                      <span className="flex items-center gap-1">
                        <ImageIcon size={12} /> {(hotel.gallery?.length || 0) + 1} ছবি
                      </span>
                    )}
                  </div>

                  {/* Room Price */}
                  {hotel.roomTypes?.[0]?.price && (
                    <div className="flex items-center gap-2 mb-3">
                      <DollarSign size={14} className="text-green-600" />
                      <span className="text-sm font-bold text-green-600">
                        ৳ {hotel.roomTypes[0].price}
                        <span className="text-xs font-normal text-gray-500">/night</span>
                      </span>
                    </div>
                  )}

                  {/* Amenities */}
                  {hotel.amenities?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {hotel.amenities.slice(0, 3).map((a, i) => (
                        <span key={i} className="text-[10px] bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full">
                          {a}
                        </span>
                      ))}
                      {hotel.amenities.length > 3 && (
                        <span className="text-[10px] text-gray-500">+{hotel.amenities.length - 3}</span>
                      )}
                    </div>
                  )}

                  {/* Contact Info */}
                  <div className="flex items-center justify-between text-xs text-gray-500 border-t border-gray-100 dark:border-gray-700 pt-3 mb-4 mt-auto">
                    <span className="flex items-center gap-1">
                      <User size={14} /> {hotel.authorName || 'Unknown'}
                    </span>
                    {hotel.phone && (
                      <span className="flex items-center gap-1">
                        <Phone size={14} /> {hotel.phone}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 flex-wrap">
                    <Link
                      to={`/hotel/${hotel.id}`}
                      className="flex-1 flex items-center justify-center gap-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-2 rounded-xl text-sm font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition"
                    >
                      <Eye size={16} /> View
                    </Link>

                    {hotel.status === 'pending' ? (
                      <>
                        <button
                          onClick={() => handleApprove(hotel.id, hotel.name)}
                          className="flex-1 flex items-center justify-center gap-1 bg-green-600 text-white py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition shadow-sm"
                        >
                          <Check size={16} /> Approve
                        </button>
                        <button
                          onClick={() => handleDelete(hotel.id, hotel.name)}
                          className="px-3 flex items-center justify-center bg-red-100 text-red-600 py-2 rounded-xl text-sm font-semibold hover:bg-red-200 transition"
                          title="Reject"
                        >
                          <X size={16} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleFeature(hotel.id, hotel.featured, hotel.name)}
                          className={`px-3 flex items-center justify-center py-2 rounded-xl text-sm font-semibold transition ${
                            hotel.featured ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                          title="Toggle Featured"
                        >
                          <Star size={16} className={hotel.featured ? 'fill-yellow-500' : ''} />
                        </button>
                        <button
                          onClick={() => handleTrending(hotel.id, hotel.trending, hotel.name)}
                          className={`px-3 flex items-center justify-center py-2 rounded-xl text-sm font-semibold transition ${
                            hotel.trending ? 'bg-orange-100 text-orange-700 hover:bg-orange-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                          title="Toggle Trending"
                        >
                          <TrendingUp size={16} className={hotel.trending ? 'fill-orange-500' : ''} />
                        </button>
                        <button
                          onClick={() => handleReject(hotel.id, hotel.name)}
                          className="px-3 flex items-center justify-center bg-orange-100 text-orange-600 py-2 rounded-xl text-sm font-semibold hover:bg-orange-200 transition"
                          title="Send back to pending"
                        >
                          <Clock size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(hotel.id, hotel.name)}
                          className="flex-1 flex items-center justify-center gap-1 bg-red-500 text-white py-2 rounded-xl text-sm font-semibold hover:bg-red-600 transition shadow-sm"
                        >
                          <Trash2 size={16} /> Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}