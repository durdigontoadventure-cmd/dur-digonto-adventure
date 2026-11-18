import { useState } from 'react';
import { X, Loader2, Image as ImageIcon, Plus, Trash2, Hash } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../lib/cloudinary';
import { calculateReadingTime, generateSlug, BLOG_CATEGORIES, BLOG_DISTRICTS } from '../lib/blogUtils';
import toast from 'react-hot-toast';

export default function BlogComposer({ onClose }) {
  const { user, profile } = useAuth();
  const [form, setForm] = useState({
    title: '', content: '', category: 'travel-guide',
    district: '', tripDate: '', tripCost: '', route: '',
    tags: '' // ✅ নতুন ট্যাগ ইনপুট
  });
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryPreviews, setGalleryPreviews] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleCover = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleGallery = (e) => {
    const files = Array.from(e.target.files || []);
    if (galleryFiles.length + files.length > 5) return toast.error('সর্বোচ্চ ৫টি ছবি');
    setGalleryFiles([...galleryFiles, ...files]);
    setGalleryPreviews([...galleryPreviews, ...files.map(f => URL.createObjectURL(f))]);
  };

  const removeGallery = (index) => {
    setGalleryFiles(galleryFiles.filter((_, i) => i !== index));
    setGalleryPreviews(galleryPreviews.filter((_, i) => i !== index));
  };

  // ✅ বাগ ফিক্স: স্ট্যাটাস প্যারামিটার যোগ করা হয়েছে
  const handleSubmit = async (e, targetStatus = 'published') => {
    if (e) e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      return toast.error('শিরোনাম ও কনটেন্ট দিন');
    }

    setLoading(true);
    try {
      let coverImage = '';
      if (coverFile) {
        const res = await uploadToCloudinary(coverFile);
        coverImage = res.url;
      }

      const imageUrls = [];
      for (const file of galleryFiles) {
        const res = await uploadToCloudinary(file);
        imageUrls.push(res.url);
      }

      const readingTime = calculateReadingTime(form.content);
      const slug = generateSlug(form.title) + '-' + Date.now();
      
      // ✅ ট্যাগ অ্যারে তৈরি
      const tagsArray = form.tags.split(',').map(t => t.trim()).filter(t => t !== '');

      await addDoc(collection(db, 'blogs'), {
        title: form.title.trim(),
        slug,
        content: form.content.trim(),
        excerpt: form.content.substring(0, 200),
        coverImage,
        imageUrls,
        authorId: user.uid,
        authorName: profile?.name || 'User',
        authorAvatar: profile?.avatar || '',
        category: form.category,
        district: form.district,
        tripDate: form.tripDate,
        estimatedCost: Number(form.tripCost) || 0,
        route: form.route,
        tags: tagsArray, // ✅ ট্যাগ সেভ
        readingTime,
        views: 0,
        likes: [],
        likesCount: 0,
        commentCount: 0,
        status: targetStatus, // ✅ সঠিক স্ট্যাটাস
        featured: false,
        createdAt: serverTimestamp(),
      });

      toast.success(targetStatus === 'draft' ? 'ড্রাফট সেভ হয়েছে' : 'পোস্ট প্রকাশিত হয়েছে!');
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-2xl p-5 space-y-4 my-8">
        <div className="flex justify-between items-center">
          <h2 className="font-bold text-lg text-brand-charcoal dark:text-white">নতুন ব্লগ পোস্ট</h2>
          <button onClick={onClose}><X size={20} /></button>
        </div>

        <form onSubmit={(e) => handleSubmit(e, 'published')} className="space-y-3">
          <input
            className="input text-lg font-semibold"
            placeholder="শিরোনাম..."
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />

          <div>
            <label className="text-xs text-brand-stone">কভার ছবি</label>
            <div className="relative h-40 rounded-xl overflow-hidden bg-brand-cloud dark:bg-gray-800 border-2 border-dashed cursor-pointer mt-1">
              {coverPreview ? (
                <img src={coverPreview} className="w-full h-full object-cover" alt="" />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-brand-stone">
                  <ImageIcon size={24} />
                  <p className="text-xs mt-1">কভার ছবি দিন</p>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleCover} className="absolute inset-0 opacity-0 cursor-pointer" />
            </div>
          </div>

          <textarea
            className="input min-h-[200px] font-mono text-sm"
            placeholder="আপনার ভ্রমণ গল্প লিখুন..."
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            required
          />

          <div>
            <div className="flex gap-2 flex-wrap">
              {galleryPreviews.map((p, i) => (
                <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden">
                  <img src={p} className="w-full h-full object-cover" alt="" />
                  <button type="button" onClick={() => removeGallery(i)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5">
                    <Trash2 size={10} />
                  </button>
                </div>
              ))}
              <label className="w-20 h-20 border-2 border-dashed rounded-lg flex items-center justify-center cursor-pointer hover:bg-brand-cloud dark:hover:bg-gray-800">
                <Plus size={20} className="text-brand-stone" />
                <input type="file" accept="image/*" multiple onChange={handleGallery} className="hidden" />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-brand-stone">ক্যাটাগরি</label>
              <select className="input mt-1" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {BLOG_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-brand-stone">জেলা</label>
              <select className="input mt-1" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                <option value="">সিলেক্ট করুন</option>
                {BLOG_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          {/* ✅ Tags Input */}
          <div>
            <label className="text-xs text-brand-stone flex items-center gap-1"><Hash size={12}/> ট্যাগ (কমা দিয়ে আলাদা করুন)</label>
            <input className="input mt-1" placeholder="যেমন: trekking, hills, budget-trip" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-brand-stone">ভ্রমণের তারিখ</label>
              <input type="date" className="input mt-1" value={form.tripDate} onChange={(e) => setForm({ ...form, tripDate: e.target.value })} />
            </div>
            <div>
              <label className="text-xs text-brand-stone">জনপ্রতি খরচ (৳)</label>
              <input type="number" className="input mt-1" placeholder="2500" value={form.tripCost} onChange={(e) => setForm({ ...form, tripCost: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="text-xs text-brand-stone">রুট (কোথা থেকে কোথায়?)</label>
            <input className="input mt-1" placeholder="যেমন: ঢাকা → রাঙ্গামাটি → সাজেক" value={form.route} onChange={(e) => setForm({ ...form, route: e.target.value })} />
          </div>

          <div className="flex gap-2 pt-2">
            {/* ✅ ড্রাফট বাটন ফিক্স */}
            <button type="button" onClick={(e) => handleSubmit(e, 'draft')} disabled={loading} className="btn-outline flex-1">
              ড্রাফট সেভ
            </button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
              {loading && <Loader2 className="animate-spin" size={16} />}
              {loading ? 'প্রকাশ হচ্ছে...' : 'প্রকাশ করুন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}