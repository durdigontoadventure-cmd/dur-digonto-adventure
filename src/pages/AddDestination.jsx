import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  MapPin, Upload, X, Plus, Loader2, Image as ImageIcon, 
  Video, Trash2, CheckCircle2, ArrowLeft
} from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../lib/cloudinary';
import { BLOG_CATEGORIES } from '../lib/blogUtils';
import toast from 'react-hot-toast';

export default function AddDestination() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    category: 'Beach',
    description: '',
    shortDescription: '',
    coverPhoto: '',
    gallery: [],
    videos: [],
    country: 'বাংলাদেশ',
    division: '',
    district: '',
    upazila: '',
    union: '',
    village: '',
    lat: '',
    lng: '',
    googleMapsLink: '',
    entryFee: '',
    openingHours: '',
    bestTime: '',
    transport: '',
    contactInfo: '',
    facilities: [],
    activities: [],
    safetyInfo: '',
    nearbyPlaces: [],
    totalCost: '',
    rating: 4.5,
    status: 'pending',
    featured: false,
    trending: false,
    authorId: user?.uid || '',
    authorName: profile?.name || 'User',
  });

  const [newFacility, setNewFacility] = useState('');
  const [newActivity, setNewActivity] = useState('');
  const [newNearby, setNewNearby] = useState('');
  const [newVideo, setNewVideo] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // ✅ কভার ফটো আপলোড
  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error('ছবি ৫ MB এর কম হতে হবে');
    
    setUploadingCover(true);
    try {
      const res = await uploadToCloudinary(file);
      setFormData(prev => ({ ...prev, coverPhoto: res.url }));
      toast.success('কভার ফটো আপলোড হয়েছে!');
    } catch (err) {
      toast.error('আপলোড করতে সমস্যা হয়েছে');
    } finally {
      setUploadingCover(false);
    }
  };

  // ✅ গ্যালারি আপলোড
  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    setUploadingGallery(true);
    try {
      const urls = [];
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) continue;
        const res = await uploadToCloudinary(file);
        urls.push(res.url);
      }
      setFormData(prev => ({ ...prev, gallery: [...prev.gallery, ...urls] }));
      toast.success(`${urls.length}টি ছবি আপলোড হয়েছে!`);
    } catch (err) {
      toast.error('গ্যালারি আপলোড করতে সমস্যা হয়েছে');
    } finally {
      setUploadingGallery(false);
    }
  };

  const removeGalleryImage = (index) => {
    setFormData(prev => ({
      ...prev,
      gallery: prev.gallery.filter((_, i) => i !== index)
    }));
  };

  const addVideo = () => {
    if (!newVideo.trim()) return;
    setFormData(prev => ({ ...prev, videos: [...prev.videos, newVideo.trim()] }));
    setNewVideo('');
  };

  const addFacility = () => {
    if (!newFacility.trim()) return;
    setFormData(prev => ({ ...prev, facilities: [...prev.facilities, newFacility.trim()] }));
    setNewFacility('');
  };

  const addActivity = () => {
    if (!newActivity.trim()) return;
    setFormData(prev => ({ ...prev, activities: [...prev.activities, newActivity.trim()] }));
    setNewActivity('');
  };

  const addNearby = () => {
    if (!newNearby.trim()) return;
    setFormData(prev => ({ ...prev, nearbyPlaces: [...prev.nearbyPlaces, newNearby.trim()] }));
    setNewNearby('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.district || !formData.coverPhoto) {
      return toast.error('নাম, জেলা এবং কভার ফটো আবশ্যক');
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'destinations'), {
        ...formData,
        lat: parseFloat(formData.lat) || null,
        lng: parseFloat(formData.lng) || null,
        entryFee: parseFloat(formData.entryFee) || 0,
        rating: parseFloat(formData.rating) || 4.5,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      toast.success('ডেস্টিনেশন সফলভাবে যোগ হয়েছে! 🎉');
      navigate('/places');
    } catch (err) {
      console.error(err);
      toast.error('যোগ করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-20">
      <div className="max-w-4xl mx-auto px-4">
        
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-green mb-4 font-medium">
          <ArrowLeft size={16} /> ফিরে যান
        </button>

        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800">
          <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white mb-6">নতুন ডেস্টিনেশন যোগ করুন</h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">জায়গার নাম *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="যেমন: সাজেক ভ্যালি"
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                  required
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">ক্যাটাগরি *</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                >
                  {['Beach', 'Hill', 'Waterfall', 'Forest', 'Historical', 'Haor', 'Resort', 'Other'].map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cover Photo */}
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">কভার ফটো *</label>
              <div className="mt-1 relative h-48 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center">
                {formData.coverPhoto ? (
                  <>
                    <img src={formData.coverPhoto} alt="Cover" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, coverPhoto: '' }))}
                      className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full"
                    >
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <div className="text-center text-gray-400">
                    {uploadingCover ? <Loader2 className="animate-spin mx-auto" size={32} /> : (
                      <>
                        <Upload size={32} className="mx-auto mb-2" />
                        <p className="text-sm">কভার ফটো আপলোড করুন</p>
                      </>
                    )}
                  </div>
                )}
                {!uploadingCover && (
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                )}
              </div>
            </div>

            {/* Gallery */}
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">গ্যালারি (একাধিক ছবি)</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {formData.gallery.map((img, idx) => (
                  <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-200">
                    <img src={img} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(idx)}
                      className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                <label className="w-20 h-20 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center cursor-pointer hover:border-brand-green transition">
                  {uploadingGallery ? <Loader2 className="animate-spin" size={20} /> : <Plus size={20} className="text-gray-400" />}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="hidden"
                    disabled={uploadingGallery}
                  />
                </label>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">বিস্তারিত বর্ণনা</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                placeholder="জায়গার বিস্তারিত পরিচিতি..."
                className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"
              />
            </div>

            {/* Location Details */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">দেশ</label>
                <input type="text" name="country" value={formData.country} onChange={handleChange} className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">বিভাগ</label>
                <select name="division" value={formData.division} onChange={handleChange} className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white">
                  <option value="">সিলেক্ট করুন</option>
                  {['Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Barishal', 'Sylhet', 'Rangpur', 'Mymensingh'].map(div => (
                    <option key={div} value={div}>{div}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">জেলা *</label>
                <input type="text" name="district" value={formData.district} onChange={handleChange} placeholder="যেমন: রাঙ্গামাটি" className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" required />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">উপজেলা</label>
                <input type="text" name="upazila" value={formData.upazila} onChange={handleChange} className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
              </div>
            </div>

            {/* GPS */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Latitude</label>
                <input type="text" name="lat" value={formData.lat} onChange={handleChange} placeholder="23.3833" className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Longitude</label>
                <input type="text" name="lng" value={formData.lng} onChange={handleChange} placeholder="92.2833" className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
              </div>
            </div>

            {/* Google Maps Link */}
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Google Maps লিংক</label>
              <input type="text" name="googleMapsLink" value={formData.googleMapsLink} onChange={handleChange} placeholder="https://maps.google.com/..." className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
            </div>

            {/* Facilities & Activities */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">সুবিধাসমূহ</label>
                <div className="flex gap-2 mt-1">
                  <input type="text" value={newFacility} onChange={(e) => setNewFacility(e.target.value)} placeholder="যেমন: হোটেল" className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
                  <button type="button" onClick={addFacility} className="px-4 bg-brand-green text-white rounded-xl font-bold">+</button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.facilities.map((f, idx) => (
                    <span key={idx} className="bg-green-100 text-green-700 text-xs px-3 py-1 rounded-full flex items-center gap-1">
                      {f}
                      <button type="button" onClick={() => setFormData(prev => ({ ...prev, facilities: prev.facilities.filter((_, i) => i !== idx) }))}>×</button>
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">কী কী করা যাবে</label>
                <div className="flex gap-2 mt-1">
                  <input type="text" value={newActivity} onChange={(e) => setNewActivity(e.target.value)} placeholder="যেমন: ট্রেকিং" className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
                  <button type="button" onClick={addActivity} className="px-4 bg-brand-green text-white rounded-xl font-bold">+</button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.activities.map((a, idx) => (
                    <span key={idx} className="bg-orange-100 text-orange-700 text-xs px-3 py-1 rounded-full flex items-center gap-1">
                      {a}
                      <button type="button" onClick={() => setFormData(prev => ({ ...prev, activities: prev.activities.filter((_, i) => i !== idx) }))}>×</button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Nearby Places */}
            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">কাছাকাছি জায়গা</label>
              <div className="flex gap-2 mt-1">
                <input type="text" value={newNearby} onChange={(e) => setNewNearby(e.target.value)} placeholder="যেমন: কংলাক পাহাড়" className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
                <button type="button" onClick={addNearby} className="px-4 bg-brand-green text-white rounded-xl font-bold">+</button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.nearbyPlaces.map((n, idx) => (
                  <span key={idx} className="bg-blue-100 text-blue-700 text-xs px-3 py-1 rounded-full flex items-center gap-1">
                    {n}
                    <button type="button" onClick={() => setFormData(prev => ({ ...prev, nearbyPlaces: prev.nearbyPlaces.filter((_, i) => i !== idx) }))}>×</button>
                  </span>
                ))}
              </div>
            </div>

            {/* Other Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">প্রবেশ মূল্য (৳)</label>
                <input type="number" name="entryFee" value={formData.entryFee} onChange={handleChange} placeholder="50" className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">খোলা থাকার সময়</label>
                <input type="text" name="openingHours" value={formData.openingHours} onChange={handleChange} placeholder="সকাল ৮টা - সন্ধ্যা ৬টা" className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">সেরা সময়</label>
                <input type="text" name="bestTime" value={formData.bestTime} onChange={handleChange} placeholder="শীতকাল" className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">যোগাযোগ</label>
                <input type="text" name="contactInfo" value={formData.contactInfo} onChange={handleChange} placeholder="+8801XXXXXXXXX" className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">যাতায়াতের মাধ্যম</label>
                <input type="text" name="transport" value={formData.transport} onChange={handleChange} placeholder="বাস, জিপ" className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">নিরাপত্তা নির্দেশনা</label>
              <textarea
                name="safetyInfo"
                value={formData.safetyInfo}
                onChange={handleChange}
                rows={3}
                placeholder="নিরাপত্তা সম্পর্কিত তথ্য..."
                className="w-full mt-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-green text-white py-3 rounded-xl font-bold hover:bg-green-800 transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : 'ডেস্টিনেশন যোগ করুন'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}