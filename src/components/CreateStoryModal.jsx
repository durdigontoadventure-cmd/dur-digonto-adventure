import { useState } from 'react';
import { X, Loader2, Image as ImageIcon } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../lib/cloudinary';
import toast from 'react-hot-toast';

export default function CreateStoryModal({ onClose }) {
  const { user, profile } = useAuth();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (selected.size > 15 * 1024 * 1024) return toast.error('ফাইল ১৫ MB এর কম হতে হবে');
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const handleUpload = async () => {
    if (!file) return toast.error('ছবি বা ভিডিও সিলেক্ট করুন');
    setLoading(true);

    try {
      const uploadRes = await uploadToCloudinary(file);
      
      // ২৪ ঘণ্টা পরে স্টোরি অটোমেটিক ডিলিট হওয়ার জন্য expiresAt সেট করা হলো
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      await addDoc(collection(db, 'stories'), {
        authorId: user.uid,
        authorName: profile?.name || '',
        authorAvatar: profile?.avatar || '',
        media: uploadRes.url,
        type: uploadRes.type === 'video' ? 'video' : 'image',
        createdAt: serverTimestamp(),
        expiresAt: expiresAt, // Timestamp
        viewers: [], // কারা দেখেছে
      });

      toast.success('স্টোরি যোগ হয়েছে!');
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="font-bold text-lg">নতুন স্টোরি</h2>
          <button onClick={onClose} disabled={loading} className="p-1 rounded-full hover:bg-gray-100">
            <X size={20} />
          </button>
        </div>

        <div className="relative h-64 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 border-2 border-dashed border-gray-300 flex items-center justify-center">
          {preview ? (
            file?.type.startsWith('video') ? (
              <video src={preview} className="w-full h-full object-cover" autoPlay loop muted />
            ) : (
              <img src={preview} className="w-full h-full object-cover" alt="" />
            )
          ) : (
            <div className="text-center text-gray-400">
              <ImageIcon size={32} className="mx-auto mb-2" />
              <p className="text-sm">ছবি বা ভিডিও দিন</p>
            </div>
          )}
          <input
            type="file"
            accept="image/*,video/*"
            onChange={handleFileChange}
            className="absolute inset-0 opacity-0 cursor-pointer"
            disabled={loading}
          />
        </div>

        <button
          onClick={handleUpload}
          disabled={loading || !file}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="animate-spin" size={16} />}
          {loading ? 'আপলোড হচ্ছে...' : 'শেয়ার করুন'}
        </button>
      </div>
    </div>
  );
}