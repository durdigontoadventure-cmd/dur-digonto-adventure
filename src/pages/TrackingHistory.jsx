import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  collection, query, where, orderBy, onSnapshot, limit, getDocs, startAfter 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { 
  ArrowLeft, MapPin, Clock, Route, Loader2, Mountain, Gauge, 
  Search, Filter, AlertCircle, RefreshCw, ChevronDown, 
  Trash2, Calendar, TrendingUp, Footprints
} from 'lucide-react';
import { formatDate, timeAgo } from '../lib/dateUtils';
import toast from 'react-hot-toast';

const PAGE_SIZE = 10;

export default function TrackingHistory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [journeys, setJourneys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  
  // ✅ Search & Filter State
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // newest | oldest | longest | fastest
  const [dateFilter, setDateFilter] = useState('all'); // all | 7days | 30days | 90days

  // ✅ Pagination
  const [lastDoc, setLastDoc] = useState(null);

  // ✅ Firebase Data Load with Error Handling
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const q = query(
      collection(db, 'journeys'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(PAGE_SIZE)
    );

    const unsub = onSnapshot(q, (snap) => {
      const fetched = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setJourneys(fetched);
      setLastDoc(snap.docs[snap.docs.length - 1]);
      setHasMore(snap.docs.length === PAGE_SIZE);
      setLoading(false);
    }, (err) => {
      console.error("Journey loading error:", err);
      setError("জার্নি লোড করতে সমস্যা হয়েছে। ইন্টারনেট চেক করুন।");
      setLoading(false);
    });

    return () => unsub();
  }, [user]);

  // ✅ Load More
  const handleLoadMore = async () => {
    if (!lastDoc || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const q = query(
        collection(db, 'journeys'),
        where('uid', '==', user.uid),
        orderBy('createdAt', 'desc'),
        startAfter(lastDoc),
        limit(PAGE_SIZE)
      );
      const snap = await getDocs(q);
      const newJourneys = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setJourneys(prev => [...prev, ...newJourneys]);
      setLastDoc(snap.docs[snap.docs.length - 1]);
      setHasMore(snap.docs.length === PAGE_SIZE);
    } catch (err) {
      console.error(err);
      toast.error('আরও জার্নি লোড করতে সমস্যা হয়েছে');
    } finally {
      setLoadingMore(false);
    }
  };

  // ✅ Delete Journey
  const handleDelete = async (e, journeyId) => {
    e.preventDefault();
    if (!window.confirm('আপনি কি এই জার্নিটি ডিলিট করতে চান?')) return;
    try {
      const { deleteDoc, doc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'journeys', journeyId));
      setJourneys(prev => prev.filter(j => j.id !== journeyId));
      toast.success('জার্নি ডিলিট হয়েছে');
    } catch (err) {
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ Filtered & Sorted Journeys
  const filteredJourneys = useMemo(() => {
    let result = [...journeys];
    
    // Search
    if (search.trim()) {
      const s = search.toLowerCase();
      result = result.filter(j => 
        j.title?.toLowerCase().includes(s) ||
        j.description?.toLowerCase().includes(s)
      );
    }

    // Date Filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const days = dateFilter === '7days' ? 7 : dateFilter === '30days' ? 30 : 90;
      const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
      result = result.filter(j => {
        const d = j.createdAt?.toDate?.() || new Date(j.createdAt);
        return d >= cutoff;
      });
    }

    // Sorting
    if (sortBy === 'oldest') result.sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
    else if (sortBy === 'longest') result.sort((a, b) => (b.distanceMeters || 0) - (a.distanceMeters || 0));
    else if (sortBy === 'fastest') result.sort((a, b) => (b.maxSpeed || 0) - (a.maxSpeed || 0));
    
    return result;
  }, [journeys, search, sortBy, dateFilter]);

  // ✅ Format Helpers
  const formatDistance = (meters) => {
    const km = Number(meters || 0) / 1000;
    return km.toFixed(2);
  };

  const formatDuration = (seconds) => {
    const totalMin = Math.floor(Number(seconds || 0) / 60);
    if (totalMin < 60) return `${totalMin} min`;
    const hrs = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
  };

  // ✅ Stats Summary
  const totalStats = useMemo(() => {
    const totalDistance = journeys.reduce((sum, j) => sum + (Number(j.distanceMeters) || 0), 0) / 1000;
    const totalDuration = journeys.reduce((sum, j) => sum + (Number(j.durationSeconds) || 0), 0) / 3600;
    return { totalDistance: totalDistance.toFixed(1), totalDuration: totalDuration.toFixed(1) };
  }, [journeys]);

  // ✅ Not Logged In
  if (!user) {
    return (
      <div className="max-w-4xl mx-auto p-4 pt-20 pb-24 text-center">
        <Route size={48} className="mx-auto text-gray-300 mb-4" />
        <h2 className="text-xl font-bold text-brand-charcoal dark:text-white mb-2">লগইন করুন</h2>
        <p className="text-sm text-gray-500 mb-4">জার্নি দেখতে লগইন করুন</p>
        <Link to="/login" className="btn-primary px-6 py-2">লগইন করুন</Link>
      </div>
    );
  }

  // ✅ Loading
  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={32} /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6 pb-20 pt-20">
      
      <button onClick={() => navigate('/tracking')} className="flex items-center gap-2 text-sm text-brand-stone hover:text-brand-green">
        <ArrowLeft size={16} /> লাইভ ট্র্যাকিং-এ ফিরে যান
      </button>

      {/* Header */}
      <div className="flex items-center gap-2">
        <Route className="text-brand-green" size={24} />
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">My Journeys</h1>
      </div>

      {/* ✅ Stats Summary */}
      {journeys.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="card p-3 text-center bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800">
            <p className="text-2xl font-bold text-brand-green">{journeys.length}</p>
            <p className="text-xs text-gray-500">মোট জার্নি</p>
          </div>
          <div className="card p-3 text-center bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800">
            <p className="text-2xl font-bold text-brand-blue">{totalStats.totalDistance} km</p>
            <p className="text-xs text-gray-500">মোট দূরত্ব</p>
          </div>
          <div className="card p-3 text-center bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800">
            <p className="text-2xl font-bold text-brand-orange">{totalStats.totalDuration} hr</p>
            <p className="text-xs text-gray-500">মোট সময়</p>
          </div>
        </div>
      )}

      {/* ✅ Search & Filter Bar */}
      {journeys.length > 0 && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="text" 
              placeholder="জার্নির নাম খুঁজুন..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10 w-full"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
            <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="input text-xs py-1.5">
              <option value="all">সব সময়</option>
              <option value="7days">৭ দিন</option>
              <option value="30days">৩০ দিন</option>
              <option value="90days">৯০ দিন</option>
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input text-xs py-1.5">
              <option value="newest">নতুন আগে</option>
              <option value="oldest">পুরোনো আগে</option>
              <option value="longest">সর্বোচ্চ দূরত্ব</option>
              <option value="fastest">সর্বোচ্চ গতি</option>
            </select>
          </div>
        </div>
      )}

      {/* ✅ Error State */}
      {error && (
        <div className="card p-6 text-center bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-2xl">
          <AlertCircle size={32} className="text-red-500 mx-auto mb-2" />
          <p className="text-red-600 dark:text-red-400 text-sm mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="btn-primary flex items-center gap-2 mx-auto px-4 py-2 text-sm">
            <RefreshCw size={16} /> আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {/* ✅ Empty State */}
      {!error && journeys.length === 0 && (
        <div className="card p-10 text-center bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800">
          <Mountain size={64} className="mx-auto text-gray-300 dark:text-gray-700 mb-4" />
          <h3 className="text-lg font-bold text-brand-charcoal dark:text-white mb-2">আপনার প্রথম অ্যাডভেঞ্চার শুরু করুন</h3>
          <p className="text-sm text-gray-500 mb-4">লাইভ ট্র্যাকিং চালু করে আপনার যাত্রা রেকর্ড করুন</p>
          <button onClick={() => navigate('/tracking')} className="btn-primary px-6 py-2">
            ট্র্যাকিং শুরু করুন
          </button>
        </div>
      )}

      {/* ✅ Journey List */}
      {filteredJourneys.length > 0 && (
        <div className="grid gap-4">
          {filteredJourneys.map((j) => (
            <div key={j.id} className="relative group">
              <Link 
                to={`/tracking/history/${j.id}`} 
                className="card p-5 hover:shadow-lg transition block border dark:border-gray-800 rounded-2xl bg-white dark:bg-gray-900"
              >
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-bold text-lg text-brand-charcoal dark:text-white line-clamp-1">{j.title || 'Untitled Journey'}</h3>
                  <span className="text-xs bg-brand-cloud dark:bg-gray-800 px-2 py-1 rounded-md text-brand-stone whitespace-nowrap ml-2">
                    {j.createdAt ? formatDate(j.createdAt) : 'Unknown'}
                  </span>
                </div>
                
                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="flex items-center gap-2 text-sm text-brand-stone">
                    <MapPin size={16} className="text-brand-green" /> 
                    <span>{formatDistance(j.distanceMeters)} km</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-brand-stone">
                    <Clock size={16} className="text-brand-blue" /> 
                    <span>{formatDuration(j.durationSeconds)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-brand-stone">
                    <Gauge size={16} className="text-brand-orange" /> 
                    <span>{Math.round(j.maxSpeed || 0)} km/h</span>
                  </div>
                </div>

                {j.description && <p className="text-xs text-gray-500 line-clamp-2">{j.description}</p>}
              </Link>
              
              {/* Delete Button */}
              <button 
                onClick={(e) => handleDelete(e, j.id)}
                className="absolute top-3 right-3 p-2 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition"
                title="Delete"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ✅ Search Empty State */}
      {journeys.length > 0 && filteredJourneys.length === 0 && (
        <div className="text-center py-10 text-gray-500">
          <Search size={40} className="mx-auto text-gray-300 mb-2" />
          <p>কোনো জার্নি পাওয়া যায়নি</p>
        </div>
      )}

      {/* ✅ Load More Button */}
      {hasMore && !search && dateFilter === 'all' && (
        <div className="flex justify-center pt-4">
          <button 
            onClick={handleLoadMore} 
            disabled={loadingMore}
            className="btn-outline flex items-center gap-2 px-6 py-2.5 text-sm"
          >
            {loadingMore ? <Loader2 className="animate-spin" size={16} /> : <ChevronDown size={16} />}
            {loadingMore ? 'লোড হচ্ছে...' : 'আরও জার্নি দেখুন'}
          </button>
        </div>
      )}
    </div>
  );
}