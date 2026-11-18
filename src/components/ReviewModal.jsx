import { useState } from 'react';
import { X, Star, Loader2 } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function ReviewModal({ targetId, targetType, targetName, onClose }) {
  const { user, profile } = useAuth();
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('লগইন করুন');
    if (!text.trim()) return toast.error('রিভিউ লিখুন');

    setLoading(true);
    try {
      await addDoc(collection(db, 'reviews'), {
        targetId,
        targetType, // 'place' | 'hotel'
        targetName,
        userId: user.uid,
        userName: profile?.name || 'User',
        userAvatar: profile?.avatar || '',
        rating,
        text: text.trim(),
        createdAt: serverTimestamp(),
      });
      toast.success('রিভিউ যোগ হয়েছে!');
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-xl">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-lg text-brand-charcoal dark:text-white">রিভিউ দিন</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
            <X size={20} />
          </button>
        </div>
        
        <p className="text-sm text-brand-stone">আপনি <b>{targetName}</b>-এর জন্য রিভিউ লিখছেন।</p>

        {/* Star Rating */}
        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button key={star} type="button" onClick={() => setRating(star)}>
              <Star
                size={32}
                className={star <= rating ? 'fill-brand-orange text-brand-orange' : 'text-gray-300'}
              />
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="আপনার অভিজ্ঞতা সম্পর্কে লিখুন..."
            className="input min-h-[100px]"
            required
          />
          <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
            {loading && <Loader2 className="animate-spin" size={16} />}
            {loading ? 'পাঠানো হচ্ছে...' : 'রিভিউ পাঠান'}
          </button>
        </form>
      </div>
    </div>
  );
}