import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Camera, Heart, Trophy, X, Upload, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../lib/cloudinary';
import toast from 'react-hot-toast';

export default function PhotoChallenge() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const fileInputRef = useRef(null);

  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // ✅ আপলোড স্টেটস
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);

  // ✅ ফায়ারবেস থেকে রিয়েল-টাইম ডাটা লোড
  useEffect(() => {
    const q = query(collection(db, 'photoChallenges'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setEntries(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (error) => {
      console.error("Error loading entries:", error);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // ✅ ইমেজ সিলেক্ট হ্যান্ডলার
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return toast.error('ছবিটি ১০ MB এর কম হতে হবে');
    if (!file.type.startsWith('image/')) return toast.error('শুধুমাত্র ছবি আপলোড করুন');
    
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  // ✅ ছবি আপলোড ফাংশন
  const handleUpload = async () => {
    if (!user) return toast.error('লগইন করুন');
    if (!selectedFile) return toast.error('অনুগ্রহ করে একটি ছবি সিলেক্ট করুন');

    setUploading(true);
    try {
      // ১. ক্লাউডিনারিতে আপলোড
      const res = await uploadToCloudinary(selectedFile, null, 'dda/challenges');
      
      // ২. ফায়ারবেসে ডাটা সেভ
      await addDoc(collection(db, 'photoChallenges'), {
        authorId: user.uid,
        authorName: profile?.name || 'User',
        authorAvatar: profile?.avatar || '',
        imageUrl: res.url,
        caption: caption.trim(),
        likes: [],
        likesCount: 0,
        createdAt: serverTimestamp(),
      });

      toast.success('আপনার ছবি সফলভাবে জমা হয়েছে! 🎉');
      
      // ৩. ফর্ম রিসেট
      setIsModalOpen(false);
      setSelectedFile(null);
      setPreviewUrl(null);
      setCaption('');
      
    } catch (error) {
      console.error(error);
      toast.error('ছবি আপলোড করতে সমস্যা হয়েছে');
    } finally {
      setUploading(false);
    }
  };

  // ✅ লাইক ফাংশন
  const handleLike = async (entryId, currentLikes) => {
    if (!user) return toast.error('লগইন করুন');
    const entry = entries.find(e => e.id === entryId);
    const isLiked = entry.likes?.includes(user.uid);

    try {
      const ref = doc(db, 'photoChallenges', entryId);
      await updateDoc(ref, {
        likes: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
        likesCount: currentLikes + (isLiked ? -1 : 1)
      });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 pt-20 pb-24 space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-brand-stone hover:text-brand-green">
        <ArrowLeft size={16} /> ফিরে যান
      </button>

      {/* Challenge Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-purple-600 to-pink-500 p-8 text-white shadow-lg">
        <div className="relative z-10">
          <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest mb-3 inline-block">Weekly Challenge</span>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">সেরা পাহাড়ি দৃশ্য 🌄</h1>
          <p className="text-sm text-white/90 mb-6 max-w-md">এই সপ্তাহের থিম হলো পাহাড় ও প্রকৃতি। আপনার তোলা সেরা ছবিটি জমা দিন এবং ভোট দিন।</p>
          <button 
            onClick={() => setIsModalOpen(true)} 
            className="bg-white text-purple-600 px-6 py-2.5 rounded-full font-bold flex items-center gap-2 hover:bg-gray-100 transition shadow-md"
          >
            <Camera size={18} /> ছবি জমা দিন
          </button>
        </div>
      </div>

      {/* Leaderboard / Entries */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
            <Trophy size={20} className="text-yellow-500" /> Top Entries
          </h2>
          <span className="text-sm text-gray-500">মোট {entries.length}টি ছবি</span>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={40} /></div>
        ) : entries.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800">
            <ImageIcon size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">এখনো কোনো ছবি জমা পড়েনি। প্রথম ছবিটি আপনিই দিন!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {entries.sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0)).map((entry, index) => {
              const isLiked = entry.likes?.includes(user?.uid);
              return (
                <div key={entry.id} className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 group relative">
                  <div className="absolute top-3 left-3 bg-black/60 backdrop-blur text-white font-bold px-2 py-1 rounded-md text-xs z-10">
                    #{index + 1}
                  </div>
                  <img src={entry.imageUrl} className="w-full h-56 object-cover group-hover:scale-105 transition duration-500" alt={entry.caption} />
                  
                  <div className="p-4">
                    {entry.caption && <p className="text-sm mb-3 line-clamp-2 text-brand-charcoal dark:text-gray-300">{entry.caption}</p>}
                    
                    <div className="flex items-center justify-between mt-auto">
                      <div className="flex items-center gap-2">
                        <img src={entry.authorAvatar || `https://ui-avatars.com/api/?name=${entry.authorName}`} className="w-6 h-6 rounded-full" alt="" />
                        <p className="font-semibold text-xs text-brand-charcoal dark:text-white truncate max-w-[80px]">{entry.authorName}</p>
                      </div>
                      <button 
                        onClick={() => handleLike(entry.id, entry.likesCount || 0)} 
                        className={`flex items-center gap-1 text-sm font-bold px-2 py-1 rounded-md transition ${isLiked ? 'bg-red-50 text-red-500' : 'bg-gray-50 dark:bg-gray-800 text-gray-500 hover:text-red-500'}`}
                      >
                        <Heart size={14} className={isLiked ? 'fill-red-500' : ''} /> {entry.likesCount || 0}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ✅ Upload Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 p-2 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-gray-200 transition">
              <X size={18} />
            </button>
            
            <h2 className="text-xl font-bold text-brand-charcoal dark:text-white mb-4">ছবি জমা দিন</h2>

            {/* Image Preview Area */}
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="relative w-full h-56 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 flex flex-col items-center justify-center overflow-hidden cursor-pointer hover:border-brand-green transition bg-gray-50 dark:bg-gray-800 mb-4"
            >
              {previewUrl ? (
                <>
                  <img src={previewUrl} className="w-full h-full object-cover" alt="Preview" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition">
                    <p className="text-white font-bold text-sm bg-black/60 px-3 py-1.5 rounded-lg">Change Photo</p>
                  </div>
                </>
              ) : (
                <>
                  <Camera size={32} className="text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500 font-medium">ছবি সিলেক্ট করতে ক্লিক করুন</p>
                </>
              )}
              <input type="file" accept="image/*" hidden ref={fileInputRef} onChange={handleFileChange} />
            </div>

            {/* Caption Input */}
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="ছবির সম্পর্কে কিছু লিখুন (ঐচ্ছিক)..."
              className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 outline-none focus:ring-2 focus:ring-brand-green/50 text-sm mb-4 resize-none"
              rows="2"
            />

            {/* Submit Button */}
            <button 
              onClick={handleUpload} 
              disabled={!selectedFile || uploading}
              className="w-full bg-brand-green hover:bg-green-800 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {uploading ? (
                <><Loader2 size={18} className="animate-spin" /> আপলোড হচ্ছে...</>
              ) : (
                <><Upload size={18} /> সাবমিট করুন</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}