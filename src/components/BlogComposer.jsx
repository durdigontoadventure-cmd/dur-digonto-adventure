import { useState, useEffect, useRef } from 'react';
import { X, Loader2, Image as ImageIcon, Plus, Trash2, Hash, Video, PlayCircle, AlertCircle } from 'lucide-react';
import { collection, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../lib/cloudinary';
import { calculateReadingTime, generateSlug, BLOG_CATEGORIES, BLOG_DISTRICTS } from '../lib/blogUtils';
import toast from 'react-hot-toast';

export default function BlogComposer({ onClose, editData = null }) {
  const { user, profile } = useAuth();
  
  // ✅ Edit Mode হলে আগের ডাটা লোড হবে, না হলে খালি থাকবে
  const [form, setForm] = useState({
    title: editData?.title || '', 
    content: editData?.content || '', 
    category: editData?.category || 'travel-guide',
    district: editData?.district || '', 
    tripDate: editData?.tripDate || '', 
    tripCost: editData?.estimatedCost || '', 
    route: editData?.route || '', 
    tags: editData?.tags?.join(', ') || '',
    youtubeUrl: editData?.youtubeUrl || ''
  });
  
  // States
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(editData?.coverImage || null);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryPreviews, setGalleryPreviews] = useState(editData?.imageUrls || []);
  
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(editData?.videoUrl || null);
  
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDirty, setIsDirty] = useState(false); // Unsaved changes track

  // ✅ Body Scroll Lock
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'unset'; };
  }, []);

  // ✅ Auto-save Draft (LocalStorage) - শুধু নতুন পোস্টের জন্য
  useEffect(() => {
    if (!editData) {
      const savedDraft = localStorage.getItem('blog_draft');
      if (savedDraft) {
        try { setForm(JSON.parse(savedDraft)); } catch (e) {}
      }
    }
  }, [editData]);

  useEffect(() => {
    if (!editData && isDirty) {
      localStorage.setItem('blog_draft', JSON.stringify(form));
    }
  }, [form, isDirty, editData]);

  // ✅ Unsaved Changes Warning
  const handleClose = () => {
    if (isDirty && !window.confirm('আপনি কি নিশ্চিত? আপনার লেখা সেভ হবে না!')) return;
    if (!editData) localStorage.removeItem('blog_draft'); // ড্রাফট ক্লিয়ার
    onClose();
  };

  // ✅ Image Upload with Validation & Memory Leak Fix
  const handleCover = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 5 * 1024 * 1024) return toast.error('ছবি ৫MB এর কম হতে হবে');
    if (!file.type.startsWith('image/')) return toast.error('শুধু ছবি আপলোড করুন');

    if (coverPreview && !editData?.coverImage) URL.revokeObjectURL(coverPreview); // মেমরি ক্লিন
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setIsDirty(true);
  };

  const handleGallery = (e) => {
    const files = Array.from(e.target.files || []);
    
    if (galleryFiles.length + galleryPreviews.length + files.length > 5) {
      return toast.error('সর্বোচ্চ ৫টি ছবি দিতে পারবেন');
    }

    const validFiles = files.filter(f => {
      if (f.size > 5 * 1024 * 1024) { toast.error(`${f.name} ৫MB এর বেশি`); return false; }
      if (!f.type.startsWith('image/')) { toast.error(`${f.name} ছবি নয়`); return false; }
      return true;
    });

    setGalleryFiles(prev => [...prev, ...validFiles]);
    setGalleryPreviews(prev => [...prev, ...validFiles.map(f => URL.createObjectURL(f))]);
    setIsDirty(true);
  };

  const removeGallery = (index) => {
    // নতুন আপলোড করা হলে URL revoke করব, পুরনো হলে শুধু স্টেট থেকে বাদ দেব
    if (index >= (editData?.imageUrls?.length || 0)) {
      URL.revokeObjectURL(galleryPreviews[index]);
    }
    setGalleryFiles(prev => prev.filter((_, i) => i !== index - (editData?.imageUrls?.length || 0)));
    setGalleryPreviews(prev => prev.filter((_, i) => i !== index));
    setIsDirty(true);
  };

  // ✅ Video Upload Validation
  const handleVideo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 20 * 1024 * 1024) return toast.error('ভিডিও ২০MB এর কম হতে হবে');
    if (!file.type.startsWith('video/')) return toast.error('শুধু ভিডিও আপলোড করুন');

    if (videoPreview && !editData?.videoUrl) URL.revokeObjectURL(videoPreview);
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
    setIsDirty(true);
  };

  // ✅ Main Submit Function
  const handleSubmit = async (e, targetStatus = 'published') => {
    if (e) e.preventDefault();
    if (loading) return; // Duplicate Submit Protection
    
    if (!user) return toast.error('পোস্ট করতে লগইন করুন!');
    if (!form.title.trim() || !form.content.trim()) return toast.error('শিরোনাম এবং বিবরণ দিন');

    setLoading(true);
    setUploadProgress(0);

    try {
      // Upload New Images
      let coverImage = editData?.coverImage || '';
      if (coverFile) {
        const res = await uploadToCloudinary(coverFile, (p) => setUploadProgress(p), 'dda/blogs', 'image');
        coverImage = res.url;
      }

      const newImageUrls = [];
      for (let i = 0; i < galleryFiles.length; i++) {
        const res = await uploadToCloudinary(galleryFiles[i], (p) => setUploadProgress(p), 'dda/blogs', 'image');
        newImageUrls.push(res.url);
      }
      
      // পুরনো + নতুন গ্যালারি ইমেজ
      const finalImageUrls = [
        ...galleryPreviews.filter(url => !url.startsWith('blob:')), 
        ...newImageUrls
      ];

      let videoUrl = editData?.videoUrl || '';
      if (videoFile) {
        const res = await uploadToCloudinary(videoFile, (p) => setUploadProgress(p), 'dda/blogs', 'video');
        videoUrl = res.url;
      }

      // ✅ Tags Normalize (LowerCase + Unique)
      const tagsArray = [...new Set(form.tags.split(',').map(t => t.trim().toLowerCase()).filter(t => t !== ''))];

      const postData = {
        title: form.title.trim(),
        content: form.content.trim(),
        excerpt: form.content.substring(0, 200),
        coverImage,
        imageUrls: finalImageUrls,
        videoUrl,
        youtubeUrl: form.youtubeUrl,
        category: form.category,
        district: form.district,
        tripDate: form.tripDate,
        estimatedCost: Math.max(0, Number(form.tripCost) || 0), // Negative Prevent
        route: form.route,
        tags: tagsArray,
        readingTime: calculateReadingTime(form.content),
        status: targetStatus,
        updatedAt: serverTimestamp(), // ✅ New Field
      };

      if (editData) {
        // ✅ Update Existing Blog
        await updateDoc(doc(db, 'blogs', editData.id), postData);
        toast.success('পোস্ট আপডেট হয়েছে!');
      } else {
        // ✅ Create New Blog
        await addDoc(collection(db, 'blogs'), {
          ...postData,
          slug: generateSlug(form.title) + '-' + Date.now(),
          authorId: user.uid,
          authorName: profile?.name || 'User',
          authorAvatar: profile?.avatar || '',
          views: 0,
          likes: [],
          likesCount: 0,
          commentCount: 0,
          featured: false, // ✅ Featured Field Added
          createdAt: serverTimestamp(),
        });
        localStorage.removeItem('blog_draft'); // ড্রাফট ক্লিয়ার
        toast.success(targetStatus === 'draft' ? 'ড্রাফট সেভ হয়েছে' : 'পোস্ট প্রকাশিত হয়েছে!');
      }
      
      onClose();
    } catch (err) {
      toast.error('সমস্যা হয়েছে: ' + err.message);
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-sm overflow-hidden">
      
      <div className="bg-white dark:bg-gray-900 w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[95vh] sm:max-h-[90vh] animate-scale-in">
        
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white">
            {editData ? 'পোস্ট এডিট করুন' : 'নতুন ট্রাভেল পোস্ট'}
          </h2>
          <button onClick={handleClose} className="p-2 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-600 dark:text-gray-300 hover:text-red-500 transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Upload Progress Bar */}
        {loading && uploadProgress > 0 && (
          <div className="w-full bg-gray-200 dark:bg-gray-800 h-1">
            <div className="bg-brand-green h-1 transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
          </div>
        )}

        <div className="p-4 sm:p-6 overflow-y-auto custom-scrollbar flex-1">
          <form id="blog-form" onSubmit={(e) => handleSubmit(e, 'published')} className="space-y-4">
            
            {/* Title */}
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 block">শিরোনাম *</label>
              <input
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none text-gray-800 dark:text-white font-semibold"
                placeholder="আপনার পোস্টের শিরোনাম..."
                value={form.title}
                onChange={(e) => { setForm({ ...form, title: e.target.value }); setIsDirty(true); }}
                required
              />
            </div>

            {/* Cover Image */}
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 block">কভার ছবি</label>
              <div className="relative h-40 rounded-xl overflow-hidden bg-gray-50 dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-700 hover:border-brand-green transition cursor-pointer group">
                {coverPreview ? (
                  <>
                    <img src={coverPreview} className="w-full h-full object-cover" alt="Cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                      <p className="text-white text-sm font-semibold">ছবি পরিবর্তন করুন</p>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <ImageIcon size={28} className="mb-2" />
                    <p className="text-xs">ক্লিক করে কভার ছবি দিন</p>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={handleCover} className="absolute inset-0 opacity-0 cursor-pointer" />
              </div>
            </div>

            {/* Content */}
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 block">বিস্তারিত *</label>
              <textarea
                className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none text-gray-800 dark:text-white min-h-[150px] resize-y"
                placeholder="আপনার ভ্রমণের গল্প লিখুন..."
                value={form.content}
                onChange={(e) => { setForm({ ...form, content: e.target.value }); setIsDirty(true); }}
                required
              />
            </div>

            {/* Video & YouTube */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-1">
                  <Video size={14} className="text-brand-green"/> ভিডিও আপলোড (Max 20MB)
                </label>
                {videoPreview ? (
                  <div className="relative rounded-lg overflow-hidden border border-gray-300 dark:border-gray-600">
                    <video src={videoPreview} controls className="w-full h-24 object-cover bg-black" />
                    <button type="button" onClick={() => { 
                      if (!editData?.videoUrl) URL.revokeObjectURL(videoPreview); 
                      setVideoFile(null); setVideoPreview(null); setIsDirty(true);
                    }} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1">
                      <X size={12} />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center w-full h-24 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition">
                    <div className="flex flex-col items-center text-gray-400">
                      <Video size={20} />
                      <span className="text-[10px] mt-1">ভিডিও দিন</span>
                    </div>
                    <input type="file" accept="video/*" onChange={handleVideo} className="hidden" />
                  </label>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-1">
                  <PlayCircle size={14} className="text-red-500"/> ইউটিউব লিংক (সহজ)
                </label>
                <input 
                  type="url"
                  className="w-full px-3 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-brand-green outline-none text-gray-800 dark:text-white text-sm h-24 text-top"
                  placeholder="https://youtube.com/watch?v=..."
                  value={form.youtubeUrl}
                  onChange={(e) => { setForm({ ...form, youtubeUrl: e.target.value }); setIsDirty(true); }}
                />
              </div>
            </div>

            {/* Gallery */}
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 block">গ্যালারি ছবি (সর্বোচ্চ ৫টি)</label>
              <div className="flex gap-2 flex-wrap">
                {galleryPreviews.map((p, i) => (
                  <div key={i} className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                    <img src={p} className="w-full h-full object-cover" alt="" />
                    <button type="button" onClick={() => removeGallery(i)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 shadow-sm hover:scale-110 transition">
                      <Trash2 size={10} />
                    </button>
                  </div>
                ))}
                {galleryPreviews.length < 5 && (
                  <label className="w-16 h-16 sm:w-20 sm:h-20 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg flex items-center justify-center cursor-pointer hover:border-brand-green hover:bg-brand-green/5 transition">
                    <Plus size={20} className="text-gray-400" />
                    <input type="file" accept="image/*" multiple onChange={handleGallery} className="hidden" />
                  </label>
                )}
              </div>
            </div>

            {/* Category & District */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 block">ক্যাটাগরি</label>
                <select className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none text-gray-800 dark:text-white" value={form.category} onChange={(e) => { setForm({ ...form, category: e.target.value }); setIsDirty(true); }}>
                  {BLOG_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 block">জেলা</label>
                <select className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none text-gray-800 dark:text-white" value={form.district} onChange={(e) => { setForm({ ...form, district: e.target.value }); setIsDirty(true); }}>
                  <option value="">সিলেক্ট করুন</option>
                  {BLOG_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>

            {/* Tags */}
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 flex items-center gap-1"><Hash size={12}/> ট্যাগ (কমা দিয়ে আলাদা করুন)</label>
              <input className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none text-gray-800 dark:text-white" placeholder="যেমন: trekking, hills, budget" value={form.tags} onChange={(e) => { setForm({ ...form, tags: e.target.value }); setIsDirty(true); }} />
            </div>

            {/* Date & Cost */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 block">ভ্রমণের তারিখ</label>
                <input type="date" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none text-gray-800 dark:text-white" value={form.tripDate} onChange={(e) => { setForm({ ...form, tripDate: e.target.value }); setIsDirty(true); }} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 block">জনপ্রতি খরচ (৳)</label>
                <input type="number" min="0" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none text-gray-800 dark:text-white" placeholder="2500" value={form.tripCost} onChange={(e) => { setForm({ ...form, tripCost: e.target.value }); setIsDirty(true); }} />
              </div>
            </div>

            {/* Route */}
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 block">রুট (কোথা থেকে কোথায়?)</label>
              <input className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none text-gray-800 dark:text-white" placeholder="যেমন: ঢাকা → রাঙ্গামাটি → সাজেক" value={form.route} onChange={(e) => { setForm({ ...form, route: e.target.value }); setIsDirty(true); }} />
            </div>
          </form>
        </div>

        {/* Footer Buttons */}
        <div className="p-4 border-t border-gray-100 dark:border-gray-800 shrink-0 flex gap-3 bg-gray-50 dark:bg-gray-900 rounded-b-2xl">
          <button type="button" onClick={(e) => handleSubmit(e, 'draft')} disabled={loading} className="flex-1 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition">
            {editData ? 'ড্রাফটে রাখুন' : 'ড্রাফট সেভ'}
          </button>
          <button form="blog-form" type="submit" disabled={loading} className="flex-1 py-2.5 text-sm font-bold text-white bg-brand-green rounded-xl hover:bg-green-700 transition flex items-center justify-center gap-2">
            {loading && <Loader2 className="animate-spin" size={16} />}
            {loading ? 'প্রসেস হচ্ছে...' : editData ? 'আপডেট করুন' : 'প্রকাশ করুন'}
          </button>
        </div>

      </div>
    </div>
  );
}