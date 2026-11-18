import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Star, Loader2, MessageSquare } from 'lucide-react';
import { timeAgo } from '../lib/dateUtils';

export default function ReviewList({ targetId }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'reviews'),
      where('targetId', '==', targetId),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setReviews(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, [targetId]);

  if (loading) return <div className="flex justify-center py-4"><Loader2 className="animate-spin text-brand-green" size={20} /></div>;

  if (reviews.length === 0) {
    return <p className="text-sm text-brand-stone text-center py-4">এখনো কোনো রিভিউ নেই। প্রথম রিভিউ আপনি দিন!</p>;
  }

  // এভারেজ রেটিং
  const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 bg-brand-cloud dark:bg-gray-800 p-3 rounded-xl">
        <div className="text-3xl font-bold text-brand-orange">{avgRating.toFixed(1)}</div>
        <div>
          <div className="flex gap-0.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} size={14} className={s <= Math.round(avgRating) ? 'fill-brand-orange text-brand-orange' : 'text-gray-300'} />
            ))}
          </div>
          <p className="text-xs text-brand-stone mt-1">{reviews.length}টি রিভিউ</p>
        </div>
      </div>

      {reviews.map((r) => (
        <div key={r.id} className="flex gap-3">
          <img src={r.userAvatar || `https://ui-avatars.com/api/?name=${r.userName}`} className="w-10 h-10 rounded-full object-cover" alt="" />
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-sm text-brand-charcoal dark:text-white">{r.userName}</p>
              <span className="text-[10px] text-brand-stone">{timeAgo(r.createdAt)}</span>
            </div>
            <div className="flex gap-0.5 mt-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} size={10} className={s <= r.rating ? 'fill-brand-orange text-brand-orange' : 'text-gray-300'} />
              ))}
            </div>
            <p className="text-sm text-brand-charcoal dark:text-gray-300 mt-1">{r.text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}