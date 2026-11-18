import { useState } from 'react';
import { X, Image as ImageIcon, MapPin, AlignLeft, Loader2 } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function AddDestinationModal({ onClose, onAdded }) {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    description: '',
    image: '',
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.location) {
      return toast.error('Name and Location are required!');
    }

    setLoading(true);
    
    // নতুন ডেস্টিনেশনের ডেটা অবজেক্ট
    const newDestinationData = {
      ...formData,
      authorId: user?.uid || 'anonymous',
      authorName: profile?.name || 'Explorer',
      authorAvatar: profile?.avatar || '',
      rating: 0,
      reviews: 0,
      createdAt: new Date().toISOString(), // লোকাল স্টোরেজের জন্য
    };

    try {
      // ১. ফায়ারবেসে সেভ করার চেষ্টা
      const docRef = await addDoc(collection(db, 'destinations'), {
        ...newDestinationData,
        createdAt: serverTimestamp(),
      });
      
      toast.success('Destination added successfully!');
      onAdded({ id: docRef.id, ...newDestinationData });
      
    } catch (error) {
      console.error("Firebase save failed, saving to LocalStorage:", error);
      
      // ২. ফায়ারবেস ফেইল করলে লোকাল স্টোরেজে সেভ করবে
      try {
        const existingData = JSON.parse(localStorage.getItem('dda_destinations') || '[]');
        const localId = 'local_' + Date.now();
        const localDataToSave = { id: localId, ...newDestinationData };
        
        const updatedData = [localDataToSave, ...existingData];
        localStorage.setItem('dda_destinations', JSON.stringify(updatedData));
        
        toast.success('Saved Locally (Firebase Error)!');
        onAdded(localDataToSave);
      } catch (localError) {
        toast.error('Failed to add destination. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b dark:border-gray-800">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white">Add New Destination</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Destination Name *</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Sajek Valley"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-gray-800 dark:text-white"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Location *</label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="e.g. Rangamati, Bangladesh"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-gray-800 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Image URL (Optional)</label>
            <div className="relative">
              <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="url"
                name="image"
                value={formData.image}
                onChange={handleChange}
                placeholder="https://example.com/image.jpg"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-gray-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Description (Optional)</label>
            <div className="relative">
              <AlignLeft className="absolute left-3 top-3 text-gray-400" size={18} />
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Write something about this place..."
                rows="3"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-gray-800 dark:text-white resize-none"
              ></textarea>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <><Loader2 className="animate-spin" size={18} /> Adding...</> : 'Add Destination'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}