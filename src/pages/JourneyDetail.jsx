import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import TrackingMap from '../components/TrackingMap';
import { ArrowLeft, Clock, MapPin, Gauge, Navigation } from 'lucide-react';
import { formatDate } from '../lib/dateUtils';

export default function JourneyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [journey, setJourney] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJourney = async () => {
      const snap = await getDoc(doc(db, 'journeys', id));
      if (snap.exists()) setJourney({ id: snap.id, ...snap.data() });
      setLoading(false);
    };
    fetchJourney();
  }, [id]);

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-4 border-brand-green border-t-transparent"></div></div>;
  if (!journey) return <div className="p-10 text-center">জার্নি খুঁজে পাওয়া যায়নি</div>;

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6 pb-20">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-brand-stone hover:text-brand-green">
        <ArrowLeft size={16} /> ফিরে যান
      </button>

      {/* Map Replay */}
      <div className="card overflow-hidden h-[400px]">
        <TrackingMap points={journey.points || []} follow={false} />
      </div>

      {/* Journey Summary */}
      <div className="card p-6">
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white mb-2">{journey.title}</h1>
        <p className="text-xs text-brand-stone mb-4">{formatDate(journey.createdAt)}</p>
        {journey.description && <p className="text-sm text-gray-600 dark:text-gray-300 mb-6 bg-brand-cloud dark:bg-gray-800 p-3 rounded-lg">{journey.description}</p>}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-brand-cloud dark:bg-gray-800 p-4 rounded-xl text-center">
            <MapPin className="mx-auto text-brand-green mb-2" size={20} />
            <p className="text-xs text-brand-stone">দূরত্ব</p>
            <p className="font-bold text-brand-charcoal dark:text-white">{(journey.distanceMeters / 1000).toFixed(2)} km</p>
          </div>
          <div className="bg-brand-cloud dark:bg-gray-800 p-4 rounded-xl text-center">
            <Clock className="mx-auto text-brand-blue mb-2" size={20} />
            <p className="text-xs text-brand-stone">সময়</p>
            <p className="font-bold text-brand-charcoal dark:text-white">{Math.floor(journey.durationSeconds / 60)} min</p>
          </div>
          <div className="bg-brand-cloud dark:bg-gray-800 p-4 rounded-xl text-center">
            <Gauge className="mx-auto text-brand-orange mb-2" size={20} />
            <p className="text-xs text-brand-stone">সর্বোচ্চ গতি</p>
            <p className="font-bold text-brand-charcoal dark:text-white">{journey.maxSpeed} km/h</p>
          </div>
          <div className="bg-brand-cloud dark:bg-gray-800 p-4 rounded-xl text-center">
            <Navigation className="mx-auto text-purple-500 mb-2" size={20} />
            <p className="text-xs text-brand-stone">GPS পয়েন্ট</p>
            <p className="font-bold text-brand-charcoal dark:text-white">{journey.points?.length || 0}</p>
          </div>
        </div>
      </div>
    </div>
  );
}