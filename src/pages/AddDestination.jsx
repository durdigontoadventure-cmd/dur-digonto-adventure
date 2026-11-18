import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, ArrowRight, CheckCircle2, MapPin, 
  Image as ImageIcon, AlignLeft, Wallet, Star, 
  Map, Calendar, Users, Navigation, UploadCloud, X, Loader2
} from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config'; 
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const CATEGORIES = [
  'Hill & Mountains', 'Sea & Beach', 'Forest & Nature', 
  'Waterfalls', 'River & Haor', 'Historical Places', 'Island', 'Other'
];

export default function AddDestination() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryPreviews, setGalleryPreviews] = useState([]);

  const [formData, setFormData] = useState({
    name: '', category: 'Hill & Mountains', division: '', district: '', 
    shortDescription: '', googleMapsLink: '', visitDate: '', 
    transport: '', companions: '', totalCost: '', 
    experience: '', bestMoment: '', rating: 5, agreed: false
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleCoverChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) return toast.error('ছবির সাইজ ২ মেগাবাইটের কম হতে হবে!');
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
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

  // Cloudinary-তে ছবি আপলোড
  const uploadImageToCloudinary = async (file) => {
    if (!file) return '';
    
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
      toast.error('Cloudinary config missing in .env file!');
      return '';
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    try {
      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      
      if (data.secure_url) {
        return data.secure_url; 
      } else {
        throw new Error(data.error?.message || 'Image upload failed');
      }
    } catch (error) {
      console.error("Cloudinary Error:", error);
      return '';
    }
  };

  const nextStep = () => {
    if (step === 1) {
      if (!formData.name || !formData.district || !formData.division) {
        return toast.error('Name, Division and District are required!');
      }
      if (!coverFile) {
        return toast.error('Please upload a cover photo!');
      }
    }
    if (step === 3 && !formData.experience) {
      return toast.error('Please write your travel experience!');
    }
    setStep(prev => prev + 1);
    window.scrollTo(0, 0);
  };

  const prevStep = () => {
    setStep(prev => prev - 1);
    window.scrollTo(0, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.agreed) {
      return toast.error('Please agree to the Community Guidelines.');
    }

    setLoading(true);
    toast.loading('Uploading images & saving data...', { id: 'submit' });
    
    try {
      let coverPhotoURL = '';
      if (coverFile) {
        coverPhotoURL = await uploadImageToCloudinary(coverFile);
        if (!coverPhotoURL) throw new Error("Cover photo upload failed");
      }

      let galleryURLs = [];
      if (galleryFiles.length > 0) {
        galleryURLs = await Promise.all(galleryFiles.map(file => uploadImageToCloudinary(file)));
      }

      const destinationData = {
        ...formData,
        coverPhoto: coverPhotoURL,
        galleryPhotos: galleryURLs.filter(url => url !== '').join(','), 
        authorId: user?.uid || 'anonymous',
        authorName: profile?.name || 'Explorer',
        authorAvatar: profile?.avatar || '',
        status: 'pending',
        featured: false, // নতুন জায়গা ডিফল্টভাবে ফিচার্ড হবে না
      };

      await addDoc(collection(db, 'destinations'), {
        ...destinationData,
        createdAt: serverTimestamp(),
      });
      
      toast.success('Destination Submitted for Review!', { id: 'submit' });
      navigate('/destinations');
      
    } catch (error) {
      console.error("Submission failed:", error);
      toast.error(`Error: ${error.message || 'Something went wrong!'}`, { id: 'submit' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-gray-900 pb-24 pt-24 px-4 font-sans">
      <div className="max-w-3xl mx-auto">
        
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Share a Destination</h1>
          <p className="text-gray-500 mt-2">Add your travel experience to help the community.</p>
        </div>

        {/* Progress Bar */}
        <div className="flex items-center justify-between mb-8 relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-gray-200 dark:bg-gray-700 z-0"></div>
          <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-green-600 z-0 transition-all duration-300" style={{ width: `${((step - 1) / 3) * 100}%` }}></div>
          
          {[1, 2, 3, 4].map(num => (
            <div key={num} className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${step >= num ? 'bg-green-600 text-white' : 'bg-white text-gray-400 border-2 border-gray-200 dark:border-gray-700 dark:bg-gray-800'}`}>
              {step > num ? <CheckCircle2 size={18} /> : num}
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 md:p-8">
          
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4 border-b pb-2 dark:border-gray-700">
                <MapPin className="text-green-600" /> Basic Information
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Place Name *</label>
                  <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="e.g. Sajek Valley" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none dark:text-white" required />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Category *</label>
                  <select name="category" value={formData.category} onChange={handleChange} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none dark:text-white">
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Division *</label>
                  <input type="text" name="division" value={formData.division} onChange={handleChange} placeholder="e.g. Chattogram" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none dark:text-white" required />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">District *</label>
                  <input type="text" name="district" value={formData.district} onChange={handleChange} placeholder="e.g. Rangamati" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none dark:text-white" required />
                </div>
              </div>

              {/* Cover Photo */}
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Cover Photo *</label>
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-4 text-center hover:bg-gray-50 dark:hover:bg-gray-900 transition relative">
                  {coverPreview ? (
                    <div className="relative inline-block">
                      <img src={coverPreview} alt="Cover Preview" className="h-40 object-cover rounded-lg shadow-sm" />
                      <button type="button" onClick={() => { setCoverFile(null); setCoverPreview(''); }} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md">
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center justify-center py-6">
                      <UploadCloud size={40} className="text-green-600 mb-2" />
                      <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Click to upload cover photo</span>
                      <span className="text-xs text-gray-500 mt-1">JPG, PNG (Max 2MB)</span>
                      <input type="file" accept="image/*" onChange={handleCoverChange} className="hidden" />
                    </label>
                  )}
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Short Description *</label>
                <textarea name="shortDescription" value={formData.shortDescription} onChange={handleChange} placeholder="Write a brief overview..." rows="3" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none resize-none dark:text-white" required></textarea>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4 border-b pb-2 dark:border-gray-700">
                <Navigation className="text-green-600" /> Location & Travel Details
              </h2>
              
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Google Maps Link (Optional)</label>
                <input type="url" name="googleMapsLink" value={formData.googleMapsLink} onChange={handleChange} placeholder="https://maps.google.com/..." className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none dark:text-white" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Visit Date</label>
                  <input type="date" name="visitDate" value={formData.visitDate} onChange={handleChange} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none dark:text-white" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Transport Used</label>
                  <input type="text" name="transport" value={formData.transport} onChange={handleChange} placeholder="e.g. Bus, Bike" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none dark:text-white" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Travel Companions</label>
                  <input type="text" name="companions" value={formData.companions} onChange={handleChange} placeholder="e.g. Family, Friends" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none dark:text-white" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Total Cost (BDT)</label>
                  <input type="number" name="totalCost" value={formData.totalCost} onChange={handleChange} placeholder="e.g. 5000" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none dark:text-white" />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4 border-b pb-2 dark:border-gray-700">
                <Star className="text-green-600" /> Your Experience
              </h2>
              
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Your Travel Story *</label>
                <textarea name="experience" value={formData.experience} onChange={handleChange} placeholder="Describe your journey..." rows="4" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none resize-none dark:text-white" required></textarea>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Best Moment / Highlights</label>
                <textarea name="bestMoment" value={formData.bestMoment} onChange={handleChange} placeholder="What did you like the most?" rows="2" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none resize-none dark:text-white"></textarea>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Overall Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button type="button" key={star} onClick={() => setFormData({...formData, rating: star})} className="focus:outline-none hover:scale-110 transition-transform">
                      <Star size={32} className={formData.rating >= star ? "fill-yellow-400 text-yellow-400" : "text-gray-300 dark:text-gray-600"} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4 border-b pb-2 dark:border-gray-700">
                <ImageIcon className="text-green-600" /> Gallery Photos & Submit
              </h2>
              
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Add Gallery Photos (Max 5)</label>
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-4 text-center hover:bg-gray-50 dark:hover:bg-gray-900 transition relative">
                  <label className="cursor-pointer flex flex-col items-center justify-center py-4">
                    <UploadCloud size={32} className="text-green-600 mb-2" />
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Click to upload multiple photos</span>
                    <input type="file" accept="image/*" multiple onChange={handleGalleryChange} className="hidden" />
                  </label>
                </div>

                {galleryPreviews.length > 0 && (
                  <div className="grid grid-cols-3 md:grid-cols-5 gap-3 mt-4">
                    {galleryPreviews.map((preview, index) => (
                      <div key={index} className="relative group">
                        <img src={preview} alt={`Gallery ${index}`} className="w-full h-24 object-cover rounded-lg shadow-sm" />
                        <button type="button" onClick={() => removeGalleryImage(index)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition shadow-md">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-green-50 dark:bg-gray-900/50 p-4 rounded-xl border border-green-200 dark:border-gray-700 mt-6">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" name="agreed" checked={formData.agreed} onChange={handleChange} className="mt-1 w-5 h-5 accent-green-600" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    I confirm that the information provided is accurate and I agree to the <span className="text-green-600 font-bold">Community Guidelines</span>.
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
            {step > 1 ? (
              <button type="button" onClick={prevStep} className="px-5 py-2.5 rounded-xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition flex items-center gap-2 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600">
                <ArrowLeft size={18} /> Back
              </button>
            ) : <div></div>}

            {step < 4 ? (
              <button type="button" onClick={nextStep} className="px-6 py-2.5 rounded-xl font-bold text-white bg-green-600 hover:bg-green-700 transition flex items-center gap-2 shadow-md">
                Next Step <ArrowRight size={18} />
              </button>
            ) : (
              <button type="submit" disabled={loading} className="px-8 py-3 rounded-xl font-bold text-white bg-green-600 hover:bg-green-700 transition shadow-lg disabled:opacity-50 flex items-center gap-2">
                {loading ? <><Loader2 className="animate-spin" size={18} /> Submitting...</> : <>Submit for Review <CheckCircle2 size={18} /></>}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}