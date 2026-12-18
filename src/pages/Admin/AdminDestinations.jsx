import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Check, X, MapPin, Eye, 
  Clock, User, Calendar, Search, Trash2, Star, ShieldCheck, Loader2,
  Image as ImageIcon, Video, DollarSign, Sparkles, TrendingUp, Activity
} from 'lucide-react';
import { 
  collection, query, where, onSnapshot, 
  doc, updateDoc, deleteDoc 
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import toast from 'react-hot-toast';

export default function AdminDestinations() {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' অথবা 'approved'

  useEffect(() => {
    setLoading(true);
    let q;

    if (activeTab === 'pending') {
      q = query(
        collection(db, 'destinations'), 
        where('status', '==', 'pending')
      );
    } else {
      q = query(
        collection(db, 'destinations'), 
        where('status', '==', 'approved')
      );
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      data.sort((a, b) => {
        const dateA = a.createdAt?.toMillis?.() || 0;
        const dateB = b.createdAt?.toMillis?.() || 0;
        return dateB - dateA;
      });
      setDestinations(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching items:", error);
      toast.error("ডেটা লোড করতে সমস্যা হয়েছে। Firestore Rules চেক করুন।");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [activeTab]);

  const handleApprove = async (id, name) => {
    if (!window.confirm(`আপনি কি "${name}" অ্যাপ্রুভ করতে চান?`)) return;
    try {
      await updateDoc(doc(db, 'destinations', id), { 
        status: 'approved',
        approvedAt: new Date()
      });
      toast.success(`"${name}" অ্যাপ্রুভ করা হয়েছে!`);
    } catch (error) {
      console.error(error);
      toast.error('অ্যাপ্রুভ করতে সমস্যা হয়েছে।');
    }
  };

  const handleReject = async (id, name) => {
    if (!window.confirm(`আপনি কি "${name}" রিজেক্ট করতে চান?`)) return;
    try {
      await updateDoc(doc(db, 'destinations', id), { 
        status: 'pending' 
      });
      toast.success(`"${name}" পেন্ডিং এ পাঠানো হয়েছে।`);
    } catch (error) {
      console.error(error);
      toast.error('রিজেক্ট করতে সমস্যা হয়েছে।');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`আপনি কি "${name}" স্থায়ীভাবে ডিলিট করতে চান?`)) return;
    try {
      await deleteDoc(doc(db, 'destinations', id));
      toast.success(`"${name}" ডিলিট করা হয়েছে।`);
    } catch (error) {
      console.error(error);
      toast.error('ডিলিট করতে সমস্যা হয়েছে।');
    }
  };

  const handleFeature = async (id, currentStatus, name) => {
    try {
      await updateDoc(doc(db, 'destinations', id), { featured: !currentStatus });
      toast.success(currentStatus ? `"${name}" ফিচারড থেকে সরানো হয়েছে।` : `"${name}" ফিচারড করা হয়েছে!`);
    } catch (error) {
      console.error(error);
      toast.error('ফিচারড স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।');
    }
  };

  // ✅ Trending টগল
  const handleTrending = async (id, currentStatus, name) => {
    try {
      await updateDoc(doc(db, 'destinations', id), { trending: !currentStatus });
      toast.success(currentStatus ? `"${name}" ট্রেন্ডিং থেকে সরানো হয়েছে।` : `"${name}" ট্রেন্ডিং করা হয়েছে!`);
    } catch (error) {
      console.error(error);
      toast.error('ট্রেন্ডিং স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।');
    }
  };

  const filteredDests = destinations.filter(dest => 
    dest.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dest.district?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dest.authorName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <MapPin className="text-green-600" /> Manage Destinations
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Review, approve, or manage places submitted by users.</p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by name, district..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-sm dark:text-white"
            />
          </div>
        </div>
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
          Approved Places
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-green-600" size={40} /></div>
      ) : filteredDests.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
          <ShieldCheck size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">No Destinations Found</h3>
          <p className="text-gray-500">Nothing to show here right now.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredDests.map(dest => (
            <div key={dest.id} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col">
              
              {/* Image & Badges */}
              <div className="relative h-48 bg-gray-200 dark:bg-gray-700">
                <img 
                  src={dest.coverPhoto || dest.image || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} 
                  alt={dest.name} 
                  className="w-full h-full object-cover"
                />
                
                <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                  {dest.featured && (
                    <span className="bg-yellow-500 text-white text-[11px] font-bold px-2 py-1 rounded-md flex items-center gap-1 shadow-sm">
                      <Star size={12} className="fill-white" /> Featured
                    </span>
                  )}
                  {dest.trending && (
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
              </div>

              {/* Details */}
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white line-clamp-1">{dest.name}</h3>
                <p className="text-sm text-gray-500 flex items-center gap-1 mt-1 mb-3">
                  <MapPin size={14} /> {dest.district}, {dest.division}
                </p>
                
                {/* ✅ নতুন: গ্যালারি ও ভিডিও কাউন্ট */}
                <div className="flex flex-wrap gap-3 text-xs text-gray-500 mb-2">
                  {dest.gallery?.length > 0 && (
                    <span className="flex items-center gap-1"><ImageIcon size={12} /> {dest.gallery.length} ছবি</span>
                  )}
                  {dest.videos?.length > 0 && (
                    <span className="flex items-center gap-1"><Video size={12} /> {dest.videos.length} ভিডিও</span>
                  )}
                  {dest.entryFee > 0 && (
                    <span className="flex items-center gap-1"><DollarSign size={12} /> ৳{dest.entryFee}</span>
                  )}
                  {dest.rating && (
                    <span className="flex items-center gap-1"><Star size={12} className="fill-yellow-400 text-yellow-400" /> {dest.rating}</span>
                  )}
                </div>
                
                {/* ✅ নতুন: সুবিধা */}
                {dest.facilities?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {dest.facilities.slice(0, 3).map((f, i) => (
                      <span key={i} className="text-[10px] bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full">{f}</span>
                    ))}
                    {dest.facilities.length > 3 && (
                      <span className="text-[10px] text-gray-500">+{dest.facilities.length - 3}</span>
                    )}
                  </div>
                )}

                {/* ✅ নতুন: অ্যাক্টিভিটি */}
                {dest.activities?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {dest.activities.slice(0, 2).map((a, i) => (
                      <span key={i} className="text-[10px] bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Activity size={10} /> {a}
                      </span>
                    ))}
                    {dest.activities.length > 2 && (
                      <span className="text-[10px] text-gray-500">+{dest.activities.length - 2}</span>
                    )}
                  </div>
                )}
                
                <div className="flex items-center justify-between text-xs text-gray-500 border-t border-gray-100 dark:border-gray-700 pt-3 mb-4 mt-auto">
                  <span className="flex items-center gap-1"><User size={14} /> {dest.authorName || 'Unknown'}</span>
                  <span className="flex items-center gap-1"><Calendar size={14} /> {dest.visitDate || 'N/A'}</span>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Link 
                    to={`/destinations/${dest.id}`}
                    className="flex-1 flex items-center justify-center gap-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-2 rounded-xl text-sm font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition"
                  >
                    <Eye size={16} /> View
                  </Link>

                  {activeTab === 'pending' ? (
                    <>
                      <button onClick={() => handleApprove(dest.id, dest.name)} className="flex-1 flex items-center justify-center gap-1 bg-green-600 text-white py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition shadow-sm">
                        <Check size={16} /> Approve
                      </button>
                      <button onClick={() => handleDelete(dest.id, dest.name)} className="px-3 flex items-center justify-center bg-red-100 text-red-600 py-2 rounded-xl text-sm font-semibold hover:bg-red-200 transition" title="Reject">
                        <X size={16} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => handleFeature(dest.id, dest.featured, dest.name)} className={`px-3 flex items-center justify-center py-2 rounded-xl text-sm font-semibold transition ${dest.featured ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`} title="Toggle Featured">
                        <Star size={16} className={dest.featured ? 'fill-yellow-500' : ''} />
                      </button>
                      <button onClick={() => handleTrending(dest.id, dest.trending, dest.name)} className={`px-3 flex items-center justify-center py-2 rounded-xl text-sm font-semibold transition ${dest.trending ? 'bg-orange-100 text-orange-700 hover:bg-orange-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`} title="Toggle Trending">
                        <TrendingUp size={16} className={dest.trending ? 'fill-orange-500' : ''} />
                      </button>
                      <button onClick={() => handleReject(dest.id, dest.name)} className="px-3 flex items-center justify-center bg-orange-100 text-orange-600 py-2 rounded-xl text-sm font-semibold hover:bg-orange-200 transition" title="Send back to pending">
                        <Clock size={16} />
                      </button>
                      <button onClick={() => handleDelete(dest.id, dest.name)} className="flex-1 flex items-center justify-center gap-1 bg-red-500 text-white py-2 rounded-xl text-sm font-semibold hover:bg-red-600 transition shadow-sm">
                        <Trash2 size={16} /> Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}