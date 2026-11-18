import { useState, useEffect } from 'react';
import { 
  Hotel, Plus, Search, Trash2, Edit, X, 
  MapPin, Star, UploadCloud, Loader2 
} from 'lucide-react';
import { 
  collection, query, onSnapshot, addDoc, 
  deleteDoc, doc, updateDoc, serverTimestamp 
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import toast from 'react-hot-toast';

export default function AdminHotels() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  // Form State
  const [formData, setFormData] = useState({
    name: '', location: '', price: '', rating: '4.5', description: '', coverImage: ''
  });
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'hotels'));
    const unsub = onSnapshot(q, (snap) => {
      setHotels(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleImageUpload = async (file) => {
    if (!file) return '';
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    try {
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST', body: formData
      });
      const data = await res.json();
      return data.secure_url;
    } catch (error) {
      toast.error('Image upload failed');
      return '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.location || !formData.price) {
      return toast.error('Name, Location and Price are required!');
    }
    
    setSubmitting(true);
    try {
      let imageUrl = formData.coverImage;
      
      // যদি নতুন ছবি সিলেক্ট করা হয়
      if (coverFile) {
        imageUrl = await handleImageUpload(coverFile);
      }

      const hotelData = {
        ...formData,
        price: Number(formData.price),
        rating: Number(formData.rating),
        coverImage: imageUrl,
        updatedAt: serverTimestamp()
      };

      if (editingId) {
        await updateDoc(doc(db, 'hotels', editingId), hotelData);
        toast.success('Hotel Updated Successfully!');
      } else {
        await addDoc(collection(db, 'hotels'), {
          ...hotelData,
          createdAt: serverTimestamp()
        });
        toast.success('Hotel Added Successfully!');
      }
      
      closeModal();
    } catch (error) {
      console.error(error);
      toast.error('Something went wrong!');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await deleteDoc(doc(db, 'hotels', id));
      toast.success('Hotel Deleted!');
    } catch (error) {
      toast.error('Failed to delete hotel');
    }
  };

  const openModal = (hotel = null) => {
    if (hotel) {
      setEditingId(hotel.id);
      setFormData({
        name: hotel.name, location: hotel.location, price: hotel.price, 
        rating: hotel.rating, description: hotel.description || '', coverImage: hotel.coverImage || ''
      });
      setCoverPreview(hotel.coverImage || '');
    } else {
      setEditingId(null);
      setFormData({ name: '', location: '', price: '', rating: '4.5', description: '', coverImage: '' });
      setCoverPreview('');
    }
    setCoverFile(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const filteredHotels = hotels.filter(h => 
    h.name?.toLowerCase().includes(search.toLowerCase()) || 
    h.location?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <Hotel className="text-brand-green" /> Manage Hotels
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Add, edit, or remove hotels from the platform.</p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search hotels..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none text-sm dark:text-white"
            />
          </div>
          <button onClick={() => openModal()} className="bg-brand-green text-white px-5 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-green-800 transition shadow-md whitespace-nowrap">
            <Plus size={18} /> Add Hotel
          </button>
        </div>
      </div>

      {/* Hotels Grid */}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={40} /></div>
      ) : filteredHotels.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
          <Hotel size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">No Hotels Found</h3>
          <p className="text-gray-500 mb-6">Add your first hotel to get started.</p>
          <button onClick={() => openModal()} className="bg-brand-green text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-800 transition">
            + Add Hotel
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHotels.map(hotel => (
            <div key={hotel.id} className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col">
              <div className="relative h-48 bg-gray-200">
                <img src={hotel.coverImage || 'https://images.unsplash.com/photo-1566073771259-6a8506099945'} alt={hotel.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white line-clamp-1">{hotel.name}</h3>
                <p className="text-sm text-gray-500 flex items-center gap-1 mt-1 mb-3"><MapPin size={14}/> {hotel.location}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-4">{hotel.description}</p>
                
                <div className="flex justify-between items-center mt-auto pt-4 border-t border-gray-100 dark:border-gray-700">
                  <span className="font-bold text-brand-green">৳ {hotel.price}</span>
                  <div className="flex gap-2">
                    <button onClick={() => openModal(hotel)} className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition"><Edit size={16} /></button>
                    <button onClick={() => handleDelete(hotel.id, hotel.name)} className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition"><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-4 border-b dark:border-gray-800">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">{editingId ? 'Edit Hotel' : 'Add New Hotel'}</h2>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-full dark:hover:bg-gray-800"><X size={20} className="text-gray-500" /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Hotel Name *</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-brand-green dark:text-white" required />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Location *</label>
                <input type="text" value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-brand-green dark:text-white" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Price (৳) *</label>
                  <input type="number" value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-brand-green dark:text-white" required />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Rating</label>
                  <input type="number" step="0.1" max="5" min="1" value={formData.rating} onChange={(e) => setFormData({...formData, rating: e.target.value})} className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-brand-green dark:text-white" />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} rows="2" className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-brand-green dark:text-white resize-none"></textarea>
              </div>
              
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Cover Image</label>
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-2 text-center relative">
                  {coverPreview ? (
                    <div className="relative inline-block w-full">
                      <img src={coverPreview} alt="Preview" className="h-32 w-full object-cover rounded-lg" />
                      <button type="button" onClick={() => { setCoverFile(null); setCoverPreview(''); }} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1"><X size={14} /></button>
                    </div>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center justify-center py-4">
                      <UploadCloud size={24} className="text-brand-green mb-1" />
                      <span className="text-xs text-gray-500">Click to upload image</span>
                      <input type="file" accept="image/*" onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) { setCoverFile(file); setCoverPreview(URL.createObjectURL(file)); }
                      }} className="hidden" />
                    </label>
                  )}
                </div>
              </div>

              <div className="pt-2">
                <button type="submit" disabled={submitting} className="w-full bg-brand-green text-white py-3 rounded-xl font-bold hover:bg-green-800 transition disabled:opacity-50 flex justify-center items-center gap-2">
                  {submitting ? <Loader2 className="animate-spin" size={18} /> : (editingId ? 'Update Hotel' : 'Add Hotel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}