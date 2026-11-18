import { useState } from 'react';
import { X, Loader2, Image as ImageIcon } from 'lucide-react';
import { uploadToCloudinary } from '../lib/cloudinary';
import { useTrackingStore } from '../store/useTrackingStore';
import { useGeoLocation } from '../hooks/useGeoLocation';
import toast from 'react-hot-toast';

export default function AddWaypointModal({ onClose }) {
  const { position } = useGeoLocation();
  const { addWaypoint } = useTrackingStore();
  const [note, setNote] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSave = async () => {
    if (!note.trim() && !file) return toast.error('ছবি বা নোট দিন');
    if (!position) return toast.error('GPS লোকেশন পাওয়া যাচ্ছে না');

    setUploading(true);
    try {
      let imageUrl = '';
      if (file) {
        const res = await uploadToCloudinary(file);
        imageUrl = res.url;
      }

      addWaypoint({
        id: Date.now().toString(),
        lat: position.lat,
        lng: position.lng,
        note: note.trim(),
        image: imageUrl,
        timestamp: new Date().toISOString(),
      });

      toast.success('ওয়েপয়েন্ট যোগ হয়েছে!');
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-lg text-brand-charcoal dark:text-white">ওয়েপয়েন্ট যোগ করুন</h3>
          <button onClick={onClose}><X size={20} /></button>
        </div>

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="এই জায়গায় কী বিশেষত্ব আছে?"
          className="input min-h-[80px]"
        />

        <div className="relative h-32 border-2 border-dashed rounded-xl flex items-center justify-center overflow-hidden bg-brand-cloud dark:bg-gray-800">
          {preview ? (
            <img src={preview} className="w-full h-full object-cover" alt="" />
          ) : (
            <div className="text-center text-brand-stone">
              <ImageIcon size={24} className="mx-auto mb-1" />
              <p className="text-xs">ছবি যোগ করুন</p>
            </div>
          )}
          <input type="file" accept="image/*" onChange={handleFile} className="absolute inset-0 opacity-0 cursor-pointer" />
        </div>

        <button onClick={handleSave} disabled={uploading} className="btn-primary w-full flex items-center justify-center gap-2">
          {uploading ? <Loader2 className="animate-spin" size={16} /> : null} সেভ করুন
        </button>
      </div>
    </div>
  );
}