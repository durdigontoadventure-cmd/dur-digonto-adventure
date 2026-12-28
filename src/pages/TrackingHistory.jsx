import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  collection, query, where, onSnapshot, orderBy
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import {
  MapPin, Calendar, Clock, Route, Search, Filter, ChevronRight,
  Loader2, History, TrendingUp, Trophy, Trash2, Download, Share2,
  Navigation, Flag, Timer, Gauge, ArrowLeft, RefreshCw
} from 'lucide-react';
import { MapContainer, TileLayer, Polyline, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import toast from 'react-hot-toast';

// ✅ ম্যাপ মার্কার ফিক্স
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// ✅ তারিখ ফরম্যাট
const formatDate = (ts) => {
  if (!ts) return '—';
  const d = ts?.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' });
};
const formatTime = (ts) => {
  if (!ts) return '—';
  const d = ts?.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
};
const formatDuration = (sec) => {
  if (!sec || sec <= 0) return '—';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}ঘ ${m}মি`;
  if (m > 0) return `${m}মি ${s}সে`;
  return `${s}সে`;
};
const formatDistance = (km) => {
  if (!km) return '0 কিমি';
  return km < 1 ? `${Math.round(km * 1000)} মিটার` : `${km.toFixed(1)} কিমি`;
};

// ✅ যেকোনো ডেটা স্ট্রাকচারকে নরমালাইজ করা
const normalizeTrip = (doc) => {
  const d = doc.data ? doc.data() : doc;
  const start = d.startTime || d.startedAt || d.createdAt || d.date;
  const end = d.endTime || d.endedAt || d.completedAt;
  const route = d.routePoints || d.points || d.path || d.coordinates || [];
  const distance = d.distance ?? d.totalDistance ?? d.distanceKm ?? 0;
  let duration = d.duration ?? d.totalDuration ?? 0;
  if (!duration && start && end) {
    const s = start?.toDate ? start.toDate() : new Date(start);
    const e = end?.toDate ? end.toDate() : new Date(end);
    duration = Math.max(0, Math.floor((e - s) / 1000));
  }
  return {
    id: doc.id || d.id,
    userId: d.userId || d.uid,
    startTime: start,
    endTime: end,
    distance: Number(distance) || 0,
    duration: Number(duration) || 0,
    origin: d.origin || d.startName || d.from || 'শুরুর স্থান',
    destination: d.destination || d.endName || d.to || d.title || 'গন্তব্য',
    status: d.status || (end ? 'completed' : 'active'),
    routePoints: Array.isArray(route) ? route : [],
    avgSpeed: d.avgSpeed || d.averageSpeed || null,
    maxSpeed: d.maxSpeed || null,
    districts: d.districts || d.visitedDistricts || [],
    note: d.note || d.description || '',
  };
};

export default function TrackingHistory() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [rangeFilter, setRangeFilter] = useState('all'); // all | today | 7d | month | 3m
  const [statusFilter, setStatusFilter] = useState('all'); // all | completed | active
  const [sortBy, setSortBy] = useState('recent'); // recent | distance | duration
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [showDetail, setShowDetail] = useState(false);

  // ✅ Firestore থেকে ডেটা লোড (কয়েকটি সম্ভাব্য কালেকশন চেষ্টা করবে)
  useEffect(() => {
    if (!user) { setLoading(false); return; }

    let unsub = () => {};
    const loadFrom = (collName) => {
      const q = query(collection(db, collName), where('userId', '==', user.uid));
      return onSnapshot(q,
        (snap) => {
          const data = snap.docs.map(doc => normalizeTrip({ id: doc.id, ...doc.data() }));
          setTrips(data);
          setLoading(false);
        },
        (err) => {
          console.warn(`Collection ${collName} error:`, err.message);
          setLoading(false);
        }
      );
    };

    // প্রথমে trackingSessions চেষ্টা করবে; না থাকলে journeys, trips
    // (onSnapshot একাধিকবার কল করলে শেষ যেটা ডেটা দেবে সেটাই থাকবে)
    const tryCollections = ['trackingSessions', 'journeys', 'trips'];
    let activeUnsubs = [];
    tryCollections.forEach((name, idx) => {
      const u = loadFrom(name);
      activeUnsubs.push(u);
    });
    unsub = () => activeUnsubs.forEach(fn => fn());

    return () => unsub();
  }, [user]);

  // ✅ সার্চ ও ফিল্টার
  const filteredTrips = useMemo(() => {
    const now = new Date();
    let list = [...trips];

    // সার্চ
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(t =>
        (t.origin || '').toLowerCase().includes(q) ||
        (t.destination || '').toLowerCase().includes(q) ||
        (t.note || '').toLowerCase().includes(q)
      );
    }

    // তারিখ ফিল্টার
    if (rangeFilter !== 'all') {
      const startOf = new Date(now);
      if (rangeFilter === 'today') startOf.setHours(0, 0, 0, 0);
      if (rangeFilter === '7d') startOf.setDate(now.getDate() - 7);
      if (rangeFilter === 'month') startOf.setMonth(now.getMonth() - 1);
      if (rangeFilter === '3m') startOf.setMonth(now.getMonth() - 3);
      list = list.filter(t => {
        const d = t.startTime?.toDate ? t.startTime.toDate() : new Date(t.startTime);
        return d >= startOf;
      });
    }

    // স্ট্যাটাস ফিল্টার
    if (statusFilter !== 'all') {
      list = list.filter(t => t.status === statusFilter);
    }

    // সর্ট
    list.sort((a, b) => {
      const da = a.startTime?.toDate ? a.startTime.toDate() : new Date(a.startTime);
      const dbb = b.startTime?.toDate ? b.startTime.toDate() : new Date(b.startTime);
      if (sortBy === 'distance') return b.distance - a.distance;
      if (sortBy === 'duration') return b.duration - a.duration;
      return dbb - da;
    });

    return list;
  }, [trips, search, rangeFilter, statusFilter, sortBy]);

  // ✅ সারসংক্ষেপ পরিসংখ্যান
  const stats = useMemo(() => {
    const total = trips.length;
    const totalDistance = trips.reduce((s, t) => s + (t.distance || 0), 0);
    const totalDuration = trips.reduce((s, t) => s + (t.duration || 0), 0);
    const completed = trips.filter(t => t.status === 'completed').length;
    const uniqueDistricts = new Set();
    trips.forEach(t => (t.districts || []).forEach(d => uniqueDistricts.add(d)));
    return { total, totalDistance, totalDuration, completed, uniqueDistricts: uniqueDistricts.size };
  }, [trips]);

  // ✅ ডিলিট
  const handleDelete = async (e, tripId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('এই ভ্রমণ রেকর্ডটি মুছে ফেলবেন?')) return;
    try {
      // যেকোনো কালেকশন থেকে ডিলিট চেষ্টা
      const { deleteDoc, doc: fDoc } = await import('firebase/firestore');
      for (const coll of ['trackingSessions', 'journeys', 'trips']) {
        try { await deleteDoc(fDoc(db, coll, tripId)); } catch {}
      }
      setTrips(prev => prev.filter(t => t.id !== tripId));
      toast.success('ভ্রমণ রেকর্ড মুছে ফেলা হয়েছে');
    } catch (err) {
      toast.error('মুছে ফেলতে সমস্যা হয়েছে');
    }
  };

  // ✅ শেয়ার
  const handleShare = async (e, trip) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/tracking/history/${trip.id}`;
    const title = `${trip.origin} → ${trip.destination}`;
    if (navigator.share) {
      try { await navigator.share({ title, url }); return; } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success('লিংক কপি হয়েছে!');
    } catch { toast.error('শেয়ার করা যায়নি'); }
  };

  // ✅ বিস্তারিত ভিউ
  if (showDetail && selectedTrip) {
    const t = selectedTrip;
    const center = t.routePoints?.length
      ? [t.routePoints[0].lat || t.routePoints[0].latitude, t.routePoints[0].lng || t.routePoints[0].longitude]
      : [23.6850, 90.3563];
    return (
      <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pt-20 pb-24">
        <div className="max-w-4xl mx-auto px-4">
          <button
            onClick={() => { setShowDetail(false); setSelectedTrip(null); }}
            className="mb-4 flex items-center gap-2 text-brand-green font-bold hover:underline"
          >
            <ArrowLeft size={18} /> ফিরে যান
          </button>

          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6 mb-5">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
                  <Route size={24} className="text-brand-green" />
                  {t.origin} → {t.destination}
                </h1>
                <p className="text-sm text-brand-stone mt-1">
                  {formatDate(t.startTime)} · {formatTime(t.startTime)}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                t.status === 'completed' ? 'bg-brand-green/10 text-brand-green' : 'bg-orange-100 text-orange-600'
              }`}>
                {t.status === 'completed' ? 'সম্পন্ন' : 'চলমান'}
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatBox icon={Route} label="দূরত্ব" value={formatDistance(t.distance)} color="text-blue-500" />
              <StatBox icon={Timer} label="সময়কাল" value={formatDuration(t.duration)} color="text-brand-green" />
              <StatBox icon={Gauge} label="গড় গতি" value={t.avgSpeed ? `${t.avgSpeed} কিমি/ঘ` : '—'} color="text-purple-500" />
              <StatBox icon={Flag} label="সর্বোচ্চ গতি" value={t.maxSpeed ? `${t.maxSpeed} কিমি/ঘ` : '—'} color="text-brand-orange" />
            </div>

            {t.note && (
              <div className="mt-4 p-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-sm text-gray-600 dark:text-gray-300">
                📝 {t.note}
              </div>
            )}

            {t.districts?.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-bold text-gray-500 mb-2">চিহ্নিত জেলা:</p>
                <div className="flex flex-wrap gap-2">
                  {t.districts.map(d => (
                    <span key={d} className="bg-brand-green/10 text-brand-green text-xs font-bold px-2.5 py-1 rounded-full">
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ম্যাপ */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
            <div className="p-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
                <Navigation size={18} className="text-brand-green" /> ভ্রমণ রুট
              </h2>
            </div>
            <div className="h-[50vh] w-full">
              {t.routePoints?.length > 1 ? (
                <MapContainer center={center} zoom={7} style={{ height: '100%', width: '100%' }}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Polyline
                    positions={t.routePoints.map(p => [p.lat || p.latitude, p.lng || p.longitude])}
                    pathOptions={{ color: '#16a34a', weight: 4 }}
                  />
                  <Marker position={[t.routePoints[0].lat || t.routePoints[0].latitude, t.routePoints[0].lng || t.routePoints[0].longitude]}>
                    <Popup>শুরু: {t.origin}</Popup>
                  </Marker>
                  <Marker position={[
                    t.routePoints[t.routePoints.length - 1].lat || t.routePoints[t.routePoints.length - 1].latitude,
                    t.routePoints[t.routePoints.length - 1].lng || t.routePoints[t.routePoints.length - 1].longitude
                  ]}>
                    <Popup>শেষ: {t.destination}</Popup>
                  </Marker>
                </MapContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500 text-sm">
                  এই ভ্রমণের রুট পয়েন্ট সংরক্ষিত নেই।
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ✅ লোডিং
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy flex items-center justify-center">
        <Loader2 className="animate-spin text-brand-green" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pt-20 pb-24">
      <div className="max-w-5xl mx-auto px-4">

        {/* Header */}
        <div className="flex justify-between items-end mb-6">
          <div>
            <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
              <History className="text-brand-green" size={26} /> ভ্রমণের ইতিহাস
            </h1>
            <p className="text-sm text-brand-stone mt-1">আপনার সব ট্র্যাক করা ভ্রমণ এক জায়গায়</p>
          </div>
          <Link
            to="/tracking"
            className="bg-brand-green text-white px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-green-800 transition"
          >
            <Navigation size={16} /> নতুন ট্র্যাকিং
          </Link>
        </div>

        {/* সারসংক্ষেপ কার্ড */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <SummaryCard icon={History} label="মোট ভ্রমণ" value={stats.total} color="bg-blue-500" />
          <SummaryCard icon={Route} label="মোট দূরত্ব" value={formatDistance(stats.totalDistance)} color="bg-brand-green" />
          <SummaryCard icon={Timer} label="মোট সময়" value={formatDuration(stats.totalDuration)} color="bg-purple-500" />
          <SummaryCard icon={Trophy} label="সম্পন্ন" value={stats.completed} color="bg-brand-orange" />
        </div>

        {/* ফিল্টার বার */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="স্থান বা নোট খুঁজুন..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm outline-none focus:border-brand-green dark:text-white"
              />
            </div>
            <select
              value={rangeFilter}
              onChange={(e) => setRangeFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm outline-none focus:border-brand-green dark:text-white"
            >
              <option value="all">সব সময়</option>
              <option value="today">আজ</option>
              <option value="7d">গত ৭ দিন</option>
              <option value="month">এই মাস</option>
              <option value="3m">গত ৩ মাস</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm outline-none focus:border-brand-green dark:text-white"
            >
              <option value="all">সব অবস্থা</option>
              <option value="completed">সম্পন্ন</option>
              <option value="active">চলমান</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm outline-none focus:border-brand-green dark:text-white"
            >
              <option value="recent">সাম্প্রতিক</option>
              <option value="distance">দূরত্ব</option>
              <option value="duration">সময়কাল</option>
            </select>
          </div>
        </div>

        {/* তালিকা */}
        {filteredTrips.length === 0 ? (
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-16 text-center border border-gray-100 dark:border-gray-800">
            <History size={56} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-xl font-bold text-brand-charcoal dark:text-white mb-2">
              কোনো ভ্রমণ রেকর্ড নেই
            </h3>
            <p className="text-gray-500 text-sm mb-6">
              আপনি এখনো কোনো ভ্রমণ ট্র্যাক করেননি। নতুন ট্র্যাকিং শুরু করুন।
            </p>
            <Link to="/tracking" className="bg-brand-green text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-800 transition inline-flex items-center gap-2">
              <Navigation size={18} /> ট্র্যাকিং শুরু করুন
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTrips.map((t) => (
              <div
                key={t.id}
                onClick={() => { setSelectedTrip(t); setShowDetail(true); }}
                className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-4 hover:border-brand-green/40 hover:shadow-md transition cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-brand-charcoal dark:text-white truncate">
                        {t.origin} → {t.destination}
                      </h3>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        t.status === 'completed' ? 'bg-brand-green/10 text-brand-green' : 'bg-orange-100 text-orange-600'
                      }`}>
                        {t.status === 'completed' ? 'সম্পন্ন' : 'চলমান'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 flex items-center gap-1 mb-2">
                      <Calendar size={12} /> {formatDate(t.startTime)}
                      <Clock size={12} className="ml-2" /> {formatTime(t.startTime)}
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                        <Route size={12} className="text-blue-500" /> {formatDistance(t.distance)}
                      </span>
                      <span className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                        <Timer size={12} className="text-brand-green" /> {formatDuration(t.duration)}
                      </span>
                      {t.avgSpeed && (
                        <span className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                          <Gauge size={12} className="text-purple-500" /> {t.avgSpeed} কিমি/ঘ
                        </span>
                      )}
                    </div>
                  </div>

                  {/* অ্যাকশন */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={(e) => handleShare(e, t)}
                      className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg"
                      title="শেয়ার"
                    >
                      <Share2 size={16} />
                    </button>
                    <button
                      onClick={(e) => handleDelete(e, t.id)}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                      title="মুছুন"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <ChevronRight size={20} className="text-gray-400 group-hover:text-brand-green transition shrink-0" />
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}

// ✅ ছোট কম্পোনেন্ট: সারসংক্ষেপ কার্ড
function SummaryCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800">
      <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}>
        <Icon size={20} className="text-white" />
      </div>
      <p className="text-2xl font-bold text-brand-charcoal dark:text-white leading-none">{value}</p>
      <p className="text-xs text-brand-stone mt-1">{label}</p>
    </div>
  );
}

// ✅ ছোট কম্পোনেন্ট: স্ট্যাট বক্স (বিস্তারিত ভিউতে)
function StatBox({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
      <div className="flex items-center gap-2 mb-1">
        <Icon size={14} className={color} />
        <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
      </div>
      <p className="font-bold text-brand-charcoal dark:text-white">{value}</p>
    </div>
  );
}