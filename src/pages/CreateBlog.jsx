import { useState } from 'react';
import { 
  UploadCloud, X, Loader2, PenTool, 
  Image as ImageIcon, Tag, AlignLeft, MapPin, 
  Video, PlayCircle, DollarSign, Calendar, ShieldAlert,
  Globe, Search, Star
} from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const CATEGORIES = ['Travel Story', 'Travel Tips', 'Adventure', 'Food & Culture', 'Photography', 'Budget Travel'];
const DIFFICULTIES = ['Easy', 'Moderate', 'Hard', 'Extreme'];

export default function CreateBlog({ onClose }) {
  const { user, profile } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [uploadStep, setUploadStep] = useState('');
  
  // Media States
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryPreviews, setGalleryPreviews] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState('');
  
  // Form Data
  const [formData, setFormData] = useState({
    title: '', slug: '', category: 'Travel Story', excerpt: '', content: '',
    destination: '', division: '', district: '', budget: '', bestTime: '',
    difficulty: 'Easy', tags: '', youtubeUrl: '', seoTitle: '', seoDesc: '',
    keywords: '', isFeatured: false, allowComments: true
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  };

  const handleCoverChange = (e) => {
    const file = e.target.files[0];
    if (file) { setCoverFile(file); setCoverPreview(URL.createObjectURL(file)); }
  };

  const handleGalleryChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + galleryFiles.length > 5) {
      return toast.error('সর্বোচ্চ ৫টি গ্যালারি ছবি আপলোড করতে পারবেন।');
    }
    setGalleryFiles(prev => [...prev, ...files]);
    const previews = files.map(file => URL.createObjectURL(file));
    setGalleryPreviews(prev => [...prev, ...previews]);
  };

  const removeGalleryImage = (index) => {
    setGalleryFiles(prev => prev.filter((_, i) => i !== index));
    setGalleryPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    if (file) { setVideoFile(file); setVideoPreview(URL.createObjectURL(file)); }
  };

  const uploadToCloudinary = async (file, type = 'image') => {
    if (!file) return '';
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
    
    const data = new FormData();
    data.append('file', file);
    data.append('upload_preset', uploadPreset);

    try {
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${type}/upload`, {
        method: 'POST', body: data
      });
      const result = await res.json();
      if (result.secure_url) return result.secure_url;
      throw new Error(result.error?.message || 'Upload failed');
    } catch (error) {
      console.error(error);
      toast.error(`Failed to upload ${type}`);
      return '';
    }
  };

  const handleSubmit = async (e, isDraft = false) => {
    e.preventDefault();
    if (!user) return toast.error('Please login first!');
    if (!formData.title || !formData.content) return toast.error('Title and Content are required!');

    setLoading(true);
    try {
      let coverUrl = '', galleryUrls = [], videoUrl = '';

      setUploadStep('Uploading cover...');
      if (coverFile) coverUrl = await uploadToCloudinary(coverFile, 'image');

      if (galleryFiles.length > 0) {
        setUploadStep('Uploading gallery...');
        galleryUrls = await Promise.all(galleryFiles.map(file => uploadToCloudinary(file, 'image')));
      }

      if (videoFile) {
        setUploadStep('Uploading video...');
        videoUrl = await uploadToCloudinary(videoFile, 'video');
      }

      setUploadStep('Saving...');
      const tagsArray = formData.tags.split(',').map(t => t.trim()).filter(t => t);

      await addDoc(collection(db, 'blogs'), {
        ...formData,
        slug: formData.slug || formData.title.toLowerCase().replace(/ /g, '-'),
        tags: tagsArray,
        coverImage: coverUrl,
        galleryImages: galleryUrls.filter(url => url !== ''),
        videoUrl: videoUrl,
        authorId: user.uid,
        authorName: profile?.name || 'Traveler',
        authorAvatar: profile?.avatar || '',
        authorUsername: profile?.username || '',
        likes: [], likesCount: 0, views: 0, commentCount: 0,
        status: isDraft ? 'draft' : 'published',
        createdAt: serverTimestamp(),
      });

      toast.success(isDraft ? 'Saved as Draft!' : 'Published Successfully! 🎉');
      onClose(); // ✅ সফলভাবে সেভ হলে মডাল বন্ধ হবে
    } catch (error) {
      toast.error('Failed to save blog.');
    } finally {
      setLoading(false);
      setUploadStep('');
    }
  };

  return (
    // ✅ মডালের আউটার কন্টেইনার
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      
      {/* ✅ মডালের ইনার বক্স (max-h-[90vh] এবং flex-col) */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* ✅ হেডার (স্ক্রল হবে না) */}
        <div className="flex justify-between items-center p-4 border-b dark:border-gray-800 shrink-0 bg-gray-50 dark:bg-gray-800/50">
          <div className="flex items-center gap-3">
            <div className="bg-brand-green/10 p-2 rounded-lg">
              <PenTool className="text-brand-green" size={18} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">Create New Blog</h2>
              <p className="text-[11px] text-gray-500">Share your story with photos & videos.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition">
            <X size={20} />
          </button>
        </div>

        {/* ✅ মডালের বডি (এখানে overflow-y-auto দেওয়া হয়েছে) */}
        <div className="p-4 md:p-6 overflow-y-auto flex-1 custom-scrollbar">
          <form className="space-y-6">
            
            {/* 1. Basic Information */}
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-brand-green uppercase tracking-wider border-b pb-1 dark:border-gray-800">1. Basic Information</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Blog Title *</label>
                  <input type="text" name="title" value={formData.title} onChange={handleChange} placeholder="e.g. Sajek Valley Trip" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:ring-2 focus:ring-brand-green dark:text-white text-sm" required />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Category</label>
                  <select name="category" value={formData.category} onChange={handleChange} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:ring-2 focus:ring-brand-green dark:text-white text-sm">
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Short Excerpt</label>
                <input type="text" name="excerpt" value={formData.excerpt} onChange={handleChange} placeholder="A brief intro" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:ring-2 focus:ring-brand-green dark:text-white text-sm" />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1"><AlignLeft size={12}/> Full Content *</label>
                <textarea name="content" value={formData.content} onChange={handleChange} rows="4" placeholder="Write your travel story here..." className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:ring-2 focus:ring-brand-green dark:text-white text-sm resize-y" required></textarea>
              </div>
            </section>

            {/* 2. Media */}
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-brand-green uppercase tracking-wider border-b pb-1 dark:border-gray-800 flex items-center gap-1.5"><ImageIcon size={14}/> 2. Media & Gallery</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Cover Image *</label>
                  <div className="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-2 text-center relative h-32 flex items-center justify-center bg-gray-50 dark:bg-gray-800">
                    {coverPreview ? (
                      <div className="relative w-full h-full">
                        <img src={coverPreview} alt="Cover" className="w-full h-full object-cover rounded-md" />
                        <button type="button" onClick={() => { setCoverFile(null); setCoverPreview(''); }} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow"><X size={12} /></button>
                      </div>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center justify-center w-full h-full">
                        <UploadCloud size={20} className="text-brand-green mb-1" />
                        <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-400">Upload Cover</span>
                        <input type="file" accept="image/*" onChange={handleCoverChange} className="hidden" />
                      </label>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Gallery (Max 5)</label>
                  <div className="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-2 text-center relative min-h-[128px] bg-gray-50 dark:bg-gray-800">
                    <label className="cursor-pointer flex flex-col items-center justify-center h-full py-2">
                      <UploadCloud size={20} className="text-brand-green mb-1" />
                      <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-400">Add Photos</span>
                      <input type="file" accept="image/*" multiple onChange={handleGalleryChange} className="hidden" />
                    </label>
                    {galleryPreviews.length > 0 && (
                      <div className="grid grid-cols-4 gap-1 mt-2">
                        {galleryPreviews.map((preview, index) => (
                          <div key={index} className="relative group">
                            <img src={preview} alt="Gallery" className="w-full h-10 object-cover rounded" />
                            <button type="button" onClick={() => removeGalleryImage(index)} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100"><X size={10} /></button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1"><Video size={12}/> Upload Video</label>
                  <div className="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-2 text-center relative h-32 flex items-center justify-center bg-gray-50 dark:bg-gray-800">
                    {videoPreview ? (
                      <div className="relative w-full h-full">
                        <video src={videoPreview} controls className="w-full h-full object-cover rounded-md bg-black" />
                        <button type="button" onClick={() => { setVideoFile(null); setVideoPreview(''); }} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow"><X size={12} /></button>
                      </div>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center justify-center w-full h-full">
                        <Video size={20} className="text-brand-green mb-1" />
                        <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-400">Upload Video</span>
                        <input type="file" accept="video/mp4,video/webm" onChange={handleVideoChange} className="hidden" />
                      </label>
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1"><PlayCircle size={12}/> YouTube URL</label>
                  <input type="url" name="youtubeUrl" value={formData.youtubeUrl} onChange={handleChange} placeholder="https://youtube.com/watch?v=..." className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:ring-2 focus:ring-brand-green dark:text-white text-sm" />
                </div>
              </div>
            </section>

            {/* 3. Travel Info */}
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-brand-green uppercase tracking-wider border-b pb-1 dark:border-gray-800 flex items-center gap-1.5"><MapPin size={14}/> 3. Travel Information</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Destination</label>
                  <input type="text" name="destination" value={formData.destination} onChange={handleChange} placeholder="e.g. Sajek" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none text-sm dark:text-white" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Division</label>
                  <input type="text" name="division" value={formData.division} onChange={handleChange} placeholder="e.g. Chattogram" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none text-sm dark:text-white" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 block">District</label>
                  <input type="text" name="district" value={formData.district} onChange={handleChange} placeholder="e.g. Rangamati" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none text-sm dark:text-white" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1"><DollarSign size={12}/> Budget</label>
                  <input type="text" name="budget" value={formData.budget} onChange={handleChange} placeholder="e.g. 5000" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none text-sm dark:text-white" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1"><Calendar size={12}/> Best Time</label>
                  <input type="text" name="bestTime" value={formData.bestTime} onChange={handleChange} placeholder="e.g. Winter" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none text-sm dark:text-white" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1"><ShieldAlert size={12}/> Difficulty</label>
                  <select name="difficulty" value={formData.difficulty} onChange={handleChange} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none text-sm dark:text-white">
                    {DIFFICULTIES.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
            </section>

            {/* 4. SEO & Settings */}
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-brand-green uppercase tracking-wider border-b pb-1 dark:border-gray-800 flex items-center gap-1.5"><Search size={14}/> 4. SEO & Settings</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1"><Tag size={12}/> Tags</label>
                  <input type="text" name="tags" value={formData.tags} onChange={handleChange} placeholder="travel, nature" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none text-sm dark:text-white" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Keywords</label>
                  <input type="text" name="keywords" value={formData.keywords} onChange={handleChange} placeholder="Sajek Valley travel" className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none text-sm dark:text-white" />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 mt-2 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="isFeatured" checked={formData.isFeatured} onChange={handleChange} className="w-4 h-4 accent-brand-green rounded" />
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1"><Star size={12} className="text-yellow-500"/> Featured</span>
                </label>
              </div>
            </section>

          </form>
        </div>

        {/* ✅ ফুটার (স্ক্রল হবে না) */}
        <div className="p-4 border-t dark:border-gray-800 shrink-0 flex justify-end gap-2 bg-gray-50 dark:bg-gray-800/50">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg font-bold text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 transition">
            Cancel
          </button>
          <button type="button" onClick={(e) => handleSubmit(e, true)} disabled={loading} className="px-4 py-2 rounded-lg font-bold text-sm bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 transition disabled:opacity-50">
            Save as Draft
          </button>
          <button type="button" onClick={(e) => handleSubmit(e, false)} disabled={loading} className="px-6 py-2 rounded-lg font-bold text-sm bg-brand-green text-white hover:bg-green-800 transition shadow-md flex justify-center items-center gap-2 disabled:opacity-50">
            {loading ? <><Loader2 className="animate-spin" size={16}/> {uploadStep || 'Processing...'}</> : <><Globe size={16}/> Publish</>}
          </button>
        </div>

      </div>
    </div>
  );
}