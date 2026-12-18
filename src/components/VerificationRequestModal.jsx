import { useState } from 'react';
import { X, Upload, Loader2 } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../lib/cloudinary';
import toast from 'react-hot-toast';

export default function VerificationRequestModal({ onClose }) {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    verificationType: 'nid',
    fullName: '',
    documentNumber: '',
    dateOfBirth: '',
    phoneNumber: '',
    address: '',
    documentFrontUrl: '',
    documentBackUrl: '',
    selfieUrl: '',
    additionalDocs: [],
  });

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // ডকুমেন্ট আপলোড
  const handleDocUpload = async (e, fieldName) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      const res = await uploadToCloudinary(file);
      setFormData(prev => ({ ...prev, [fieldName]: res.url }));
      toast.success('আপলোড হয়েছে!');
    } catch (err) {
      toast.error('আপলোড করতে সমস্যা হয়েছে');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.fullName || !formData.documentNumber || !formData.documentFrontUrl) {
      return toast.error('সব প্রয়োজনীয় তথ্য দিন');
    }

    setLoading(true);
    try {
      // ✅ Firestore-এ verificationRequests ডকুমেন্ট তৈরি
      await addDoc(collection(db, 'verificationRequests'), {
        // ইউজার ইনফো
        userId: user.uid,
        userName: profile?.name || 'User',
        userEmail: user.email || '',
        userAvatar: profile?.avatar || '',
        userUsername: profile?.username || '',
        
        // ভেরিফিকেশন তথ্য
        ...formData,
        
        // স্ট্যাটাস
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      // ✅ ইউজারের প্রোফাইলে স্ট্যাটাস আপডেট
      await updateDoc(doc(db, 'users', user.uid), {
        verificationStatus: 'pending',
        verificationType: formData.verificationType,
      });

      toast.success('ভেরিফিকেশন আবেদন পাঠানো হয়েছে! ✅');
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('আবেদন পাঠাতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold dark:text-white">ভেরিফিকেশনের জন্য আবেদন করুন</h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-semibold">ভেরিফিকেশনের ধরন</label>
            <select
              name="verificationType"
              value={formData.verificationType}
              onChange={handleChange}
              className="w-full mt-1 px-4 py-2.5 rounded-xl border dark:bg-gray-800 dark:text-white"
            >
              <option value="nid">National ID (NID)</option>
              <option value="passport">Passport</option>
              <option value="guide">Travel Guide</option>
              <option value="business">Business</option>
              <option value="bluetick">Blue Tick</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-semibold">পুরো নাম (ডকুমেন্ট অনুযায়ী)</label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              className="w-full mt-1 px-4 py-2.5 rounded-xl border dark:bg-gray-800 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="text-sm font-semibold">ডকুমেন্ট নম্বর</label>
            <input
              type="text"
              name="documentNumber"
              value={formData.documentNumber}
              onChange={handleChange}
              className="w-full mt-1 px-4 py-2.5 rounded-xl border dark:bg-gray-800 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="text-sm font-semibold">জন্ম তারিখ</label>
            <input
              type="date"
              name="dateOfBirth"
              value={formData.dateOfBirth}
              onChange={handleChange}
              className="w-full mt-1 px-4 py-2.5 rounded-xl border dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="text-sm font-semibold">ফোন নম্বর</label>
            <input
              type="text"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              className="w-full mt-1 px-4 py-2.5 rounded-xl border dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="text-sm font-semibold">ঠিকানা</label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              rows={2}
              className="w-full mt-1 px-4 py-2.5 rounded-xl border dark:bg-gray-800 dark:text-white"
            />
          </div>

          {/* ডকুমেন্ট আপলোড */}
          <div>
            <label className="text-sm font-semibold">ডকুমেন্টের সামনের ছবি *</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleDocUpload(e, 'documentFrontUrl')}
              className="w-full mt-1 text-sm"
            />
            {formData.documentFrontUrl && (
              <img src={formData.documentFrontUrl} alt="Front" className="w-20 h-20 object-cover rounded-lg mt-2" />
            )}
          </div>

          <div>
            <label className="text-sm font-semibold">ডকুমেন্টের পেছনের ছবি</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleDocUpload(e, 'documentBackUrl')}
              className="w-full mt-1 text-sm"
            />
            {formData.documentBackUrl && (
              <img src={formData.documentBackUrl} alt="Back" className="w-20 h-20 object-cover rounded-lg mt-2" />
            )}
          </div>

          <div>
            <label className="text-sm font-semibold">ডকুমেন্ট ধরে সেলফি (ঐচ্ছিক)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleDocUpload(e, 'selfieUrl')}
              className="w-full mt-1 text-sm"
            />
            {formData.selfieUrl && (
              <img src={formData.selfieUrl} alt="Selfie" className="w-20 h-20 object-cover rounded-lg mt-2" />
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : 'আবেদন পাঠান'}
          </button>
        </form>
      </div>
    </div>
  );
}