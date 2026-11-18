import { useState } from 'react';
import { X, Loader2, Image as ImageIcon, MapPin, Calendar } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../lib/cloudinary';
import toast from 'react-hot-toast';

export default function CreateJournalModal({ onClose }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    title: '',
    location: '',
    startDate: '',
    endDate: '',
  });
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error('ছবি ৫ MB এর কম হতে হবে');
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('ট্রিপের নাম দিন');
    if (!form.startDate) return toast.error('শুরুর তারিখ দিন');

    setLoading(true);
    try {
      let coverImage = '';
      if (coverFile) {
        setUploading(true);
        const res = await uploadToCloudinary(coverFile);
        coverImage = res.url;
        setUploading(false);
      }

      await addDoc(collection(db, 'journals'), {
        userId: user.uid,
        title: form.title.trim(),
        location: form.location.trim(),
        startDate: form.startDate,
        endDate: form.endDate,
        coverImage,
        entries: [], // শুরুতে খালি
        createdAt: serverTimestamp(),
      });

      toast.success('নতুন জার্নাল তৈরি হয়েছে!');
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center">
          <h2 className="font-bold text-lg">নতুন ট্রিপ জার্নাল</h2>
          <button onClick={onClose} disabled={loading} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
            <X size={20} />
          </button>
        </div>

        {/* Cover Upload */}
        <div className="relative h-32 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center">
          {coverPreview ? (
            <img src={coverPreview} className="w-full h-full object-cover" alt="" />
          ) : (
            <div className="text-center text-gray-400">
              <ImageIcon size={24} className="mx-auto mb-1" />
              <p className="text-xs">কভার ছবি দিন (ঐচ্ছিক)</p>
            </div>
          )}
          <input type="file" accept="image/*" onChange={handleFileChange} className="absolute inset-0 opacity-0 cursor-pointer" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs text-gray-500 font-medium">ট্রিপের নাম *</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="যেমন: সাজেক ভ্যালি ট্রিপ ২০২৪"
              className="input mt-1"
              required
            />
          </div>

          <div>
            <label className="text-xs text-gray-500 font-medium">লোকেশন</label>
            <div className="relative mt-1">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="সাজেক, রাঙ্গামাটি"
                className="input pl-10"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 font-medium">শুরুর তারিখ *</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="input mt-1"
                required
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 font-medium">শেষের তারিখ</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="input mt-1"
              />
            </div>
          </div>

          <button type="submit" disabled={loading || uploading} className="btn-primary w-full mt-4 flex items-center justify-center gap-2">
            {(loading || uploading) && <Loader2 className="animate-spin" size={16} />}
            {uploading ? 'ছবি আপলোড হচ্ছে...' : loading ? 'তৈরি হচ্ছে...' : 'জার্নাল তৈরি করুন'}
          </button>
        </form>
      </div>
    </div>
  );
}