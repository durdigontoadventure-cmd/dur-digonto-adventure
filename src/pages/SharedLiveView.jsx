import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { collection, query, where, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import TrackingMap from '../components/TrackingMap';
import { Loader2, ShieldAlert } from 'lucide-react';

export default function SharedLiveView() {
  const { token } = useParams();
  const [shareData, setShareData] = useState(null);
  const [currentPos, setCurrentPos] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'liveShares'), where('token', '==', token));
    const unsub = onSnapshot(q, (snap) => {
      if (snap.empty) {
        setError('লিংকটি পাওয়া যায়নি অথবা মেয়াদ শেষ হয়ে গেছে।');
        setLoading(false);
        return;
      }
      const data = { id: snap.docs[0].id, ...snap.docs[0].data() };
      
      // চেক করা লিংকের মেয়াদ শেষ কিনা
      if (data.expiresAt.toDate() < new Date()) {
        setError('লিংকটির মেয়াদ শেষ হয়ে গেছে।');
        setLoading(false);
        return;
      }
      
      setShareData(data);
      setCurrentPos({ lat: data.lat, lng: data.lng });
      setLoading(false);
    });

    return unsub;
  }, [token]);

  if (loading) return <div className="h-screen flex items-center justify-center bg-brand-navy"><Loader2 className="animate-spin text-brand-green" size={32} /></div>;
  
  if (error) return (
    <div className="h-screen flex flex-col items-center justify-center bg-brand-navy p-6 text-center">
      <ShieldAlert className="text-red-500 mb-4" size={48} />
      <h1 className="text-white text-xl font-bold mb-2">দুঃখিত!</h1>
      <p className="text-gray-300">{error}</p>
    </div>
  );

  return (
    <div className="h-screen w-full relative">
      <div className="absolute inset-0">
        <TrackingMap points={[]} current={currentPos} follow={true} />
      </div>
      <div className="absolute top-4 left-4 right-4 bg-white/90 dark:bg-gray-900/90 backdrop-blur px-4 py-3 rounded-xl shadow-lg z-10 text-center">
        <p className="font-bold text-brand-charcoal dark:text-white">Dur Digonto Live Tracking</p>
        <p className="text-xs text-brand-green animate-pulse">লোকেশন লাইভ আপডেট হচ্ছে...</p>
      </div>
    </div>
  );
}