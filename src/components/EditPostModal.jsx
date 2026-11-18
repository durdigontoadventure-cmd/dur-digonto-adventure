import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import toast from 'react-hot-toast';

export default function EditPostModal({ post, onClose }) {
  const [caption, setCaption] = useState(post.caption || '');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!caption.trim()) return toast.error('ক্যাপশন খালি হতে পারে না');
    setLoading(true);
    try {
      // হ্যাশট্যাগ আবার বের করা
      const hashtags = (caption.match(/#(\w+)/g) || []).map((h) => h.slice(1));
      
      await updateDoc(doc(db, 'posts', post.id), {
        caption: caption.trim(),
        hashtags,
      });
      toast.success('পোস্ট আপডেট হয়েছে!');
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-xl">
        <div className="flex justify-between items-center">
          <h2 className="font-bold text-lg">পোস্ট এডিট করুন</h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
            <X size={20} />
          </button>
        </div>
        
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-brand-cloud dark:bg-gray-800 text-brand-charcoal dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-green min-h-[120px]"
          placeholder="আপনার পোস্টের ক্যাপশন লিখুন..."
        />
        
        <button
          onClick={handleSave}
          disabled={loading || !caption.trim()}
          className="w-full btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading && <Loader2 className="animate-spin" size={16} />}
          {loading ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
        </button>
      </div>
    </div>
  );
}