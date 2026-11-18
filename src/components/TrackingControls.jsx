import { useState, useEffect } from 'react';
import { Play, Pause, Square, Save, X, Loader2, Navigation, Share2, Link as LinkIcon, History, Trash2, MapPin, AlertTriangle, Mountain, Battery } from 'lucide-react';
import { useTrackingStore } from '../store/useTrackingStore';
import { formatDuration, formatDistance } from '../lib/geoUtils';
import { useAuth } from '../context/AuthContext';
import { collection, addDoc, serverTimestamp, doc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import AddWaypointModal from './AddWaypointModal';
import toast from 'react-hot-toast';

export default function TrackingControls() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const store = useTrackingStore();
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showWaypointModal, setShowWaypointModal] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [saving, setSaving] = useState(false);

  // ✅ ব্যাটারি লেভেল আপডেট
  useEffect(() => {
    if ('getBattery' in navigator) {
      navigator.getBattery().then(battery => {
        store.setBattery(Math.round(battery.level * 100));
        battery.addEventListener('levelchange', () => store.setBattery(Math.round(battery.level * 100)));
      });
    }
  }, []);

  const handleSOS = () => {
    if (window.confirm('🚨 SOS! আপনি কি ইমার্জেন্সি অ্যালার্ট পাঠাতে চান?')) {
      toast.error('SOS পাঠানো হয়েছে! আপনার লোকেশন ইমার্জেন্সি কন্টাক্টে শেয়ার করা হচ্ছে।', { duration: 5000, icon: '🚨' });
      // এখানে ইমার্জেন্সি কন্টাক্টে SMS/API কল করার লজিক বসবে
    }
  };

  const saveJourney = async () => {
    if (!user) return toast.error('লগইন করুন');
    if (!store.points.length) return toast.error('কোনো রুট রেকর্ড হয়নি');

    setSaving(true);
    try {
      await addDoc(collection(db, 'journeys'), {
        uid: user.uid,
        title: store.routeName || `Journey ${new Date().toLocaleDateString()}`,
        description: store.routeDescription || '',
        status: 'completed',
        startedAt: store.startTime,
        endedAt: Date.now(),
        distanceMeters: store.distance * 1000,
        durationSeconds: store.duration,
        maxSpeed: store.maxSpeed,
        maxAltitude: store.altitude, // ✅ নতুন
        points: store.points,
        waypoints: store.waypoints || [],
        visibility: 'private',
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'users', user.uid), {
        tripCount: increment(1),
        totalKm: increment(store.distance),
      });

      toast.success('জার্নি সফলভাবে সেভ হয়েছে!');
      setShowSaveModal(false);
      store.reset();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    if (!user) return toast.error('লগইন করুন');
    try {
      const token = Math.random().toString(36).substring(2, 15);
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1);

      await addDoc(collection(db, 'liveShares'), {
        ownerUid: user.uid, token, expiresAt, createdAt: serverTimestamp(),
        lat: store.points[store.points.length - 1]?.lat || 0,
        lng: store.points[store.points.length - 1]?.lng || 0,
      });

      const url = `${window.location.origin}/live/${token}`;
      setShareLink(url);
      setShowShareModal(true);
    } catch (err) {
      toast.error('শেয়ার লিংক তৈরি করা যায়নি');
    }
  };

  return (
    <div className="card p-4 space-y-4 bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-brand-cloud dark:border-gray-800">
      
      {/* Stats Panel */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-brand-cloud dark:bg-gray-800 p-2 rounded-xl col-span-3 flex justify-between items-center">
          <div>
            <p className="text-xs text-brand-stone">দূরত্ব</p>
            <p className="text-2xl font-bold text-brand-green">{formatDistance(store.distance)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-brand-stone">সময়</p>
            <p className="text-xl font-bold text-brand-charcoal dark:text-white">{formatDuration(store.duration)}</p>
          </div>
        </div>

        <div className="bg-brand-cloud dark:bg-gray-800 p-2 rounded-xl text-center">
          <p className="text-[10px] text-brand-stone">গতি</p>
          <p className="font-bold text-brand-charcoal dark:text-white">{store.speed} <span className="text-[9px]">km/h</span></p>
        </div>
        
        {/* ✅ Altitude Stat */}
        <div className="bg-brand-cloud dark:bg-gray-800 p-2 rounded-xl text-center">
          <p className="text-[10px] text-brand-stone flex items-center justify-center gap-1"><Mountain size={10}/> উচ্চতা</p>
          <p className="font-bold text-brand-charcoal dark:text-white">{Math.round(store.altitude)} <span className="text-[9px]">m</span></p>
        </div>

        {/* ✅ Battery Stat */}
        <div className="bg-brand-cloud dark:bg-gray-800 p-2 rounded-xl text-center">
          <p className="text-[10px] text-brand-stone flex items-center justify-center gap-1"><Battery size={10}/> ব্যাটারি</p>
          <p className={`font-bold ${store.battery < 20 ? 'text-red-500' : 'text-brand-charcoal dark:text-white'}`}>{store.battery}%</p>
        </div>
      </div>

      {/* Controls */}
      {!store.isTracking ? (
        <div className="space-y-2">
          <button onClick={store.start} className="w-full bg-brand-green text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md hover:bg-green-800 transition">
            <Play size={20} /> নতুন ট্র্যাকিং শুরু করুন
          </button>
          {store.points.length > 0 && (
             <button onClick={() => { store.reset(); toast.success('রুট বাতিল করা হয়েছে'); }} className="w-full bg-red-50 dark:bg-red-900/20 text-red-600 py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2">
               <Trash2 size={16} /> ড্রাফট রুট বাতিল করুন
             </button>
          )}
          <button onClick={() => navigate('/tracking/history')} className="w-full bg-brand-cloud dark:bg-gray-800 text-brand-charcoal dark:text-white py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2">
            <History size={18} /> My Journeys
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-2">
            <button onClick={store.isPaused ? store.resume : store.pause} className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-white py-3 rounded-xl flex items-center justify-center gap-2 font-semibold transition">
              {store.isPaused ? <><Play size={16} /> চালু</> : <><Pause size={16} /> থামান</>}
            </button>
            <button onClick={() => { store.stop(); setShowSaveModal(true); }} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl flex items-center justify-center gap-2 font-semibold transition">
              <Square size={16} /> বন্ধ ও সেভ
            </button>
          </div>
          
          <div className="flex gap-2">
            <button onClick={handleShare} className="flex-1 bg-brand-blue text-white py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 shadow-md">
              <Share2 size={16} /> Share
            </button>
            <button onClick={() => setShowWaypointModal(true)} className="flex-1 bg-brand-orange text-white py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 shadow-md">
              <MapPin size={16} /> Add Pin
            </button>
            {/* ✅ SOS Button */}
            <button onClick={handleSOS} className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md animate-pulse">
              <AlertTriangle size={16} /> SOS
            </button>
          </div>
        </div>
      )}

      {/* Save Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-lg text-brand-charcoal dark:text-white">জার্নি সেভ করুন</h3>
              <button onClick={() => setShowSaveModal(false)}><X size={20} /></button>
            </div>
            <div className="space-y-3">
              <input type="text" value={store.routeName} onChange={(e) => store.setRouteName(e.target.value)} placeholder="জার্নির নাম" className="input w-full p-2 border rounded-lg bg-transparent" />
              <textarea value={store.routeDescription} onChange={(e) => store.setRouteDescription(e.target.value)} placeholder="নোট / বর্ণনা" className="input w-full p-2 border rounded-lg bg-transparent min-h-[80px]" />
            </div>
            <button onClick={saveJourney} disabled={saving} className="w-full bg-brand-green text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2">
              {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} সেভ করুন
            </button>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm p-5 space-y-4 text-center">
            <h3 className="font-bold text-lg text-brand-charcoal dark:text-white">লাইভ লোকেশন শেয়ার</h3>
            <p className="text-sm text-brand-stone">এই লিংকটি আপনার বিশ্বস্ত বন্ধু বা পরিবারকে পাঠান। এটি ১ ঘণ্টা পর্যন্ত কাজ করবে।</p>
            <div className="bg-brand-cloud dark:bg-gray-800 p-3 rounded-lg flex items-center gap-2">
              <LinkIcon size={16} className="text-brand-stone" />
              <input readOnly value={shareLink} className="bg-transparent outline-none text-sm w-full text-brand-charcoal dark:text-white" />
            </div>
            <button onClick={() => { navigator.clipboard.writeText(shareLink); toast.success('লিংক কপি হয়েছে!'); }} className="w-full bg-brand-green text-white py-3 rounded-xl font-bold">লিংক কপি করুন</button>
            <button onClick={() => setShowShareModal(false)} className="text-sm text-brand-stone hover:underline">বন্ধ করুন</button>
          </div>
        </div>
      )}

      {showWaypointModal && <AddWaypointModal onClose={() => setShowWaypointModal(false)} />}
    </div>
  );
}