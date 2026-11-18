import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, MapPin, Clock, Route, Loader2, Mountain, Gauge } from 'lucide-react';
import { formatDate } from '../lib/dateUtils';

export default function TrackingHistory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [journeys, setJourneys] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'journeys'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setJourneys(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return unsub;
  }, [user]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={32} /></div>;

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6 pb-20 pt-20">
      <button onClick={() => navigate('/tracking')} className="flex items-center gap-2 text-sm text-brand-stone hover:text-brand-green">
        <ArrowLeft size={16} /> লাইভ ট্র্যাকিং-এ ফিরে যান
      </button>

      <div className="flex items-center gap-2">
        <Route className="text-brand-green" size={24} />
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">My Journeys</h1>
      </div>

      {journeys.length === 0 ? (
        <div className="card p-10 text-center text-gray-500">আপনি এখনো কোনো জার্নি সেভ করেননি।</div>
      ) : (
        <div className="grid gap-4">
          {journeys.map((j) => (
            <Link to={`/tracking/history/${j.id}`} key={j.id} className="card p-5 hover:shadow-lg transition block border dark:border-gray-800 rounded-2xl bg-white dark:bg-gray-900">
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-bold text-lg text-brand-charcoal dark:text-white">{j.title}</h3>
                <span className="text-xs bg-brand-cloud dark:bg-gray-800 px-2 py-1 rounded-md text-brand-stone">{formatDate(j.createdAt)}</span>
              </div>
              
              {/* ✅ Stats Grid */}
              <div className="grid grid-cols-3 gap-2 mb-3">
                <div className="flex items-center gap-2 text-sm text-brand-stone">
                  <MapPin size={16} className="text-brand-green" /> 
                  <span>{(j.distanceMeters / 1000).toFixed(2)} km</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-brand-stone">
                  <Clock size={16} className="text-brand-blue" /> 
                  <span>{Math.floor(j.durationSeconds / 60)} min</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-brand-stone">
                  <Gauge size={16} className="text-brand-orange" /> 
                  <span>{j.maxSpeed || 0} km/h</span>
                </div>
              </div>

              {j.description && <p className="text-xs text-gray-500 line-clamp-2">{j.description}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}