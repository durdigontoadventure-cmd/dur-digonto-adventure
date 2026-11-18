import { useState, useEffect } from 'react';
import { Star, Send, User, Loader2 } from 'lucide-react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, doc, getDoc, updateDoc, orderBy } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function ReviewSection({ placeId, currentRating, reviewCount }) {
  const { user, profile } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [newRating, setNewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // ✅ রিভিউ লোড করা
  useEffect(() => {
    if (!placeId) return;
    const q = query(
      collection(db, 'reviews'), 
      where('placeId', '==', placeId),
      orderBy('createdAt', 'desc')
    );
    
    const unsub = onSnapshot(q, (snap) => {
      setReviews(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (error) => {
      console.error("Error loading reviews:", error);
      setLoading(false);
    });
    
    return () => unsub();
  }, [placeId]);

  // ✅ নতুন রিভিউ সাবমিট
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('রিভিউ দিতে লগইন করুন!');
    if (!comment.trim()) return toast.error('অনুগ্রহ করে কিছু লিখুন!');
    
    setSubmitting(true);
    try {
      // ১. নতুন রিভিউ যোগ করা
      await addDoc(collection(db, 'reviews'), {
        placeId,
        userId: user.uid,
        userName: profile?.name || 'User',
        userAvatar: profile?.avatar || '',
        rating: newRating,
        text: comment,
        createdAt: serverTimestamp()
      });

      // ২. প্লেসের এভারেজ রেটিং আপডেট করা
      const placeRef = doc(db, 'destinations', placeId); // অথবা 'places' যদি সেটা ব্যবহার করেন
      const placeSnap = await getDoc(placeRef);
      
      if (placeSnap.exists()) {
        const placeData = placeSnap.data();
        const oldCount = placeData.reviewCount || 0;
        const oldRating = placeData.rating || 0;
        
        const newCount = oldCount + 1;
        const newAvgRating = ((oldRating * oldCount) + newRating) / newCount;
        
        await updateDoc(placeRef, {
          rating: Number(newAvgRating.toFixed(1)),
          reviewCount: newCount
        });
      }

      toast.success('রিভিউ সফলভাবে যোগ হয়েছে!');
      setComment('');
      setNewRating(5);
    } catch (error) {
      console.error(error);
      toast.error('রিভিউ দিতে সমস্যা হয়েছে!');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 mt-8">
      <div className="flex items-center justify-between mb-6 border-b pb-4 dark:border-gray-700">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
          <Star className="text-yellow-500" /> User Reviews
        </h2>
        <div className="flex items-center gap-2 bg-yellow-50 dark:bg-yellow-900/20 px-3 py-1.5 rounded-lg">
          <Star size={18} className="fill-yellow-500 text-yellow-500" />
          <span className="font-bold text-lg text-gray-800 dark:text-white">{currentRating || '0'}</span>
          <span className="text-sm text-gray-500 dark:text-gray-400">({reviewCount || 0} reviews)</span>
        </div>
      </div>

      {/* রিভিউ লেখার ফর্ম */}
      <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl mb-8">
        <h3 className="font-semibold text-gray-800 dark:text-white mb-3">Write a Review</h3>
        <form onSubmit={handleSubmitReview}>
          <div className="flex items-center gap-1 mb-3">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                onClick={() => setNewRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                className="focus:outline-none transition-transform hover:scale-110"
              >
                <Star 
                  size={24} 
                  className={`${
                    (hoverRating || newRating) >= star 
                      ? 'fill-yellow-400 text-yellow-400' 
                      : 'text-gray-300 dark:text-gray-600'
                  } transition-colors`} 
                />
              </button>
            ))}
            <span className="ml-2 text-sm text-gray-500 font-medium">{newRating}.0</span>
          </div>
          
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="এই জায়গা সম্পর্কে আপনার অভিজ্ঞতা লিখুন..."
            rows="3"
            className="w-full px-4 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none resize-none mb-3 text-gray-800 dark:text-white"
            required
          />
          <button 
            type="submit" 
            disabled={submitting}
            className="bg-brand-green text-white px-6 py-2 rounded-xl font-semibold flex items-center gap-2 hover:bg-green-800 transition disabled:opacity-50"
          >
            {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />} 
            Submit Review
          </button>
        </form>
      </div>

      {/* রিভিউ লিস্ট */}
      {loading ? (
        <div className="flex justify-center py-6"><Loader2 className="animate-spin text-brand-green" /></div>
      ) : reviews.length > 0 ? (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="border-b border-gray-100 dark:border-gray-800 pb-4 last:border-0">
              <div className="flex items-start gap-3">
                <img 
                  src={review.userAvatar || `https://ui-avatars.com/api/?name=${review.userName}&background=random`} 
                  alt={review.userName} 
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <h4 className="font-bold text-sm text-gray-800 dark:text-white">{review.userName}</h4>
                    <span className="text-xs text-gray-400">
                      {review.createdAt ? new Date(review.createdAt.seconds * 1000).toLocaleDateString() : 'Just now'}
                    </span>
                  </div>
                  <div className="flex text-yellow-400 mb-2">
                    {[...Array(review.rating)].map((_, i) => (
                      <Star key={i} size={12} className="fill-yellow-400" />
                    ))}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{review.text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <User size={40} className="mx-auto text-gray-300 mb-2" />
          <p>এখনো কোনো রিভিউ নেই। প্রথম রিভিউটি আপনিই দিন!</p>
        </div>
      )}
    </section>
  );
}