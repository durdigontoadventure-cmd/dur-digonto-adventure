import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Calendar, MapPin, UploadCloud, X, 
  Loader2, Users, Wallet, CheckCircle2, Star, 
  Map, Tent, Camera, Bus, Hotel, Utensils, ShieldCheck
} from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const CATEGORIES = ['Mountain Hiking', 'Camping', 'Bike Tour', 'Beach Trip', 'Forest Adventure', 'Photography Tour', 'Exploring Tour'];
const EVENT_TYPES = ['Tour', 'Camping', 'Meetup', 'Trekking', 'Festival'];
const FACILITIES_LIST = ['Transportation', 'Accommodation', 'Food & Meals', 'Tour Guide', 'Safety Support', 'First Aid'];

export default function CreateEvent() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  
  const [formData, setFormData] = useState({
    title: '',
    shortDescription: '',
    fullDescription: '',
    category: 'Mountain Hiking',
    type: 'Tour',
    status: 'Registration Open', // Draft, Upcoming, Registration Open
    isFeatured: false,
    
    division: '',
    district: '',
    location: '',
    
    startDate: '',
    endDate: '',
    reportingTime: '',
    
    capacity: '',
    price: '',
    
    activities: '',
    facilities: [], // Array for checkboxes
    included: '',
    notIncluded: ''
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  };

  const handleFacilityToggle = (facility) => {
    setFormData(prev => {
      const current = prev.facilities;
      return {
        ...prev,
        facilities: current.includes(facility) 
          ? current.filter(f => f !== facility) 
          : [...current, facility]
      };
    });
  };

  const uploadImageToCloudinary = async (file) => {
    if (!file) return '';
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
    
    const data = new FormData();
    data.append('file', file);
    data.append('upload_preset', uploadPreset);

    try {
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST', body: data
      });
      const result = await res.json();
      return result.secure_url;
    } catch (error) {
      toast.error('Image upload failed');
      return '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('Please login first!');
    if (!formData.title || !formData.district || !formData.startDate) {
      return toast.error('Title, District and Start Date are required!');
    }

    setLoading(true);
    try {
      let imageUrl = '';
      if (coverFile) {
        imageUrl = await uploadImageToCloudinary(coverFile);
      }

      await addDoc(collection(db, 'events'), {
        ...formData,
        capacity: Number(formData.capacity) || 0,
        price: Number(formData.price) || 0,
        coverImage: imageUrl,
        organizerId: user.uid,
        organizerName: profile?.name || 'Traveler',
        organizerAvatar: profile?.avatar || '',
        going: [],
        interested: [],
        createdAt: serverTimestamp(),
      });

      toast.success('Event Created Successfully!');
      navigate('/events');
    } catch (error) {
      console.error(error);
      toast.error('Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-24 px-4 font-sans">
      <div className="max-w-3xl mx-auto">
        
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-green mb-6">
          <ArrowLeft size={16} /> Back to Events
        </button>

        <div className="bg-white dark:bg-gray-900 p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Create New Event</h1>
              <p className="text-sm text-gray-500 mt-1">Host an amazing travel experience for the community.</p>
            </div>
            <span className="bg-brand-green/10 text-brand-green px-3 py-1 rounded-lg text-xs font-bold">Admin Mode</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            
            {/* 1. Basic Information */}
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white border-b pb-2 dark:border-gray-700">1. Basic Information</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Event Title *</label>
                  <input type="text" name="title" value={formData.title} onChange={handleChange} placeholder="e.g. Sajek Adventure Tour 2027" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" required />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Event Category</label>
                  <select name="category" value={formData.category} onChange={handleChange} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white">
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Event Type</label>
                  <select name="type" value={formData.type} onChange={handleChange} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white">
                    {EVENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Publish Status</label>
                  <select name="status" value={formData.status} onChange={handleChange} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white">
                    <option value="Draft">Draft (Hidden)</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="Registration Open">Registration Open</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-2">
                <input type="checkbox" name="isFeatured" checked={formData.isFeatured} onChange={handleChange} className="w-5 h-5 accent-brand-green rounded" />
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1 cursor-pointer">
                  <Star size={16} className="text-yellow-500"/> Mark as Featured Event
                </label>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Short Description</label>
                <input type="text" name="shortDescription" value={formData.shortDescription} onChange={handleChange} placeholder="A brief catchphrase for the card" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
              </div>
            </section>

            {/* 2. Location & Date */}
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white border-b pb-2 dark:border-gray-700">2. Location & Date</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Division</label>
                  <input type="text" name="division" value={formData.division} onChange={handleChange} placeholder="e.g. Chattogram" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">District *</label>
                  <input type="text" name="district" value={formData.district} onChange={handleChange} placeholder="e.g. Rangamati" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" required />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Meeting Point</label>
                  <input type="text" name="location" value={formData.location} onChange={handleChange} placeholder="e.g. Sajek Valley" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Start Date *</label>
                  <input type="date" name="startDate" value={formData.startDate} onChange={handleChange} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" required />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">End Date</label>
                  <input type="date" name="endDate" value={formData.endDate} onChange={handleChange} min={formData.startDate} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Reporting Time</label>
                  <input type="time" name="reportingTime" value={formData.reportingTime} onChange={handleChange} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
                </div>
              </div>
            </section>

            {/* 3. Registration & Logistics */}
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white border-b pb-2 dark:border-gray-700">3. Registration & Logistics</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block flex items-center gap-1"><Users size={14}/> Max Capacity</label>
                  <input type="number" name="capacity" value={formData.capacity} onChange={handleChange} placeholder="e.g. 20" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block flex items-center gap-1"><Wallet size={14}/> Registration Fee (৳)</label>
                  <input type="number" name="price" value={formData.price} onChange={handleChange} placeholder="e.g. 1500" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 block">Facilities Included</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {FACILITIES_LIST.map(facility => (
                    <label key={facility} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition ${formData.facilities.includes(facility) ? 'bg-brand-green/10 border-brand-green text-brand-green' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'}`}>
                      <input 
                        type="checkbox" 
                        checked={formData.facilities.includes(facility)} 
                        onChange={() => handleFacilityToggle(facility)}
                        className="hidden" 
                      />
                      <div className={`w-4 h-4 rounded border flex items-center justify-center ${formData.facilities.includes(facility) ? 'bg-brand-green border-brand-green' : 'border-gray-300'}`}>
                        {formData.facilities.includes(facility) && <CheckCircle2 size={12} className="text-white" />}
                      </div>
                      <span className="text-xs font-semibold">{facility}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Activities (কমা দিয়ে লিখো)</label>
                <input type="text" name="activities" value={formData.activities} onChange={handleChange} placeholder="Hiking, Camping, Photography" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" />
              </div>
            </section>

            {/* 4. Media & Details */}
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white border-b pb-2 dark:border-gray-700">4. Media & Details</h2>
              
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Cover Image</label>
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-4 text-center hover:bg-gray-50 dark:hover:bg-gray-800 transition relative">
                  {coverPreview ? (
                    <div className="relative inline-block w-full">
                      <img src={coverPreview} alt="Cover" className="h-48 w-full object-cover rounded-lg" />
                      <button type="button" onClick={() => { setCoverFile(null); setCoverPreview(''); }} className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 shadow"><X size={16} /></button>
                    </div>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center justify-center py-6">
                      <UploadCloud size={32} className="text-brand-green mb-2" />
                      <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Click to upload cover photo</span>
                      <input type="file" accept="image/*" onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) { setCoverFile(file); setCoverPreview(URL.createObjectURL(file)); }
                      }} className="hidden" />
                    </label>
                  )}
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Full Description / Itinerary</label>
                <textarea name="fullDescription" value={formData.fullDescription} onChange={handleChange} rows="4" placeholder="Describe the event itinerary, rules, meeting details..." className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"></textarea>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">What's Included</label>
                  <textarea name="included" value={formData.included} onChange={handleChange} rows="2" placeholder="e.g. Bus fare, 3 meals, tent" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"></textarea>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">What's Not Included</label>
                  <textarea name="notIncluded" value={formData.notIncluded} onChange={handleChange} rows="2" placeholder="e.g. Personal expenses, extra snacks" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"></textarea>
                </div>
              </div>
            </section>

            {/* Submit */}
            <button type="submit" disabled={loading} className="w-full bg-brand-green text-white py-4 rounded-xl font-bold hover:bg-green-800 transition shadow-lg flex justify-center items-center gap-2 text-lg">
              {loading ? <><Loader2 className="animate-spin" size={20} /> Publishing...</> : 'Publish Event'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}