import { useState, useEffect, useRef, useMemo } from 'react';
import { 
  ArrowLeft, Camera, Heart, Trophy, X, Upload, 
  Image as ImageIcon, Loader2, AlertCircle, RefreshCw, 
  Medal, Award, Eye, Crown
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { 
  collection, query, orderBy, onSnapshot, addDoc, 
  serverTimestamp, doc, updateDoc, arrayUnion, arrayRemove, runTransaction 
} from 'firebase/firestore';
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
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // ✅ Upload States
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  
  // ✅ Full Screen Image Viewer
  const [viewingImage, setViewingImage] = useState(null);

  // ✅ Firebase ডাটা লোড (Error Handling সহ)
  useEffect(() => {
    setLoading(true);
    setError(null);
    
    const q = query(collection(db, 'photoChallenges'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setEntries(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (err) => {
      console.error("Error loading entries:", err);
      setError("ছবিগুলো লোড করতে সমস্যা হয়েছে। ইন্টারনেট চেক করুন।");
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // ✅ Cleanup: Unmount হলে Preview URL Revoke
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // ✅ Modal Reset Function
  const resetUploadForm = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setCaption('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const closeModal = () => {
    if (uploading) return; // Upload চলাকালীন বন্ধ হবে না
    resetUploadForm();
    setIsModalOpen(false);
  };

  // ✅ File Change with Validation
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Size Check
    if (file.size > 10 * 1024 * 1024) {
      return toast.error('ছবিটি ১০ MB এর কম হতে হবে');
    }
    
    // Type Check (শুধু JPG, PNG, WEBP)
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return toast.error('শুধুমাত্র JPG, PNG বা WEBP ছবি দিন');
    }
    
    // পুরোনো Preview URL Revoke
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  // ✅ Upload with Response Validation
  const handleUpload = async () => {
    if (!user) return toast.error('লগইন করুন');
    if (!selectedFile) return toast.error('একটি ছবি সিলেক্ট করুন');
    if (uploading) return; // Duplicate submit prevention

    setUploading(true);
    try {
      // ১. Cloudinary Upload
      const res = await uploadToCloudinary(selectedFile, null, 'dda/challenges');
      
      if (!res?.url) throw new Error('Image upload failed');
      
      // ২. Firebase Save
      await addDoc(collection(db, 'photoChallenges'), {
        authorId: user.uid,
        authorName: profile?.name || 'User',
        authorAvatar: profile?.avatar || '',
        imageUrl: res.url,
        caption: caption.trim().substring(0, 200), // Max 200 chars
        likes: [],
        likesCount: 0,
        createdAt: serverTimestamp(),
      });

      toast.success('আপনার ছবি সফলভাবে জমা হয়েছে! 🎉');
      
      resetUploadForm();
      setIsModalOpen(false);
      
    } catch (err) {
      console.error(err);
      toast.error('ছবি আপলোড করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setUploading(false);
    }
  };

  // ✅ Like with Transaction (Race Condition Fix)
  const handleLike = async (entryId) => {
    if (!user) return toast.error('লগইন করুন');
    
    try {
      const entryRef = doc(db, 'photoChallenges', entryId);
      
      await runTransaction(db, async (transaction) => {
        const entryDoc = await transaction.get(entryRef);
        if (!entryDoc.exists()) throw new Error("Entry not found");
        
        const data = entryDoc.data();
        const currentLikes = data.likes || [];
        const isLiked = currentLikes.includes(user.uid);
        const newCount = data.likesCount || 0;
        
        transaction.update(entryRef, {
          likes: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
          likesCount: isLiked ? Math.max(0, newCount - 1) : newCount + 1
        });
      });
    } catch (err) {
      console.error(err);
      toast.error('লাইক দিতে সমস্যা হয়েছে');
    }
  };

  // ✅ Sorted Entries with useMemo (State Mutation Fix)
  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0));
  }, [entries]);

  // ✅ Top 3
  const topThree = sortedEntries.slice(0, 3);

  // ✅ Ranking Badge
  const getRankBadge = (index) => {
    if (index === 0) return { icon: <Crown size={16} className="text-yellow-500" />, bg: 'bg-yellow-400', text: 'text-yellow-900' };
    if (index === 1) return { icon: <Medal size={16} className="text-gray-400" />, bg: 'bg-gray-300', text: 'text-gray-800' };
    if (index === 2) return { icon: <Award size={16} className="text-orange-400" />, bg: 'bg-orange-300', text: 'text-orange-900' };
    return null;
  };

  return (
    <div className="max-w-4xl mx-auto p-4 pt-20 pb-24 space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-brand-stone hover:text-brand-green">
        <ArrowLeft size={16} /> ফিরে যান
      </button>

      {/* Challenge Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 p-8 text-white shadow-lg">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-4 right-4 text-8xl">📸</div>
          <div className="absolute bottom-4 left-4 text-6xl">🏔️</div>
        </div>
        <div className="relative z-10">
          <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest mb-3 inline-block">Weekly Challenge</span>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">সেরা পাহাড়ি দৃশ্য 🌄</h1>
          <p className="text-sm text-white/90 mb-6 max-w-md">এই সপ্তাহের থিম হলো পাহাড় ও প্রকৃতি। আপনার তোলা সেরা ছবিটি জমা দিন এবং ভোট দিন।</p>
          <button 
            onClick={() => setIsModalOpen(true)} 
            className="bg-white text-purple-600 px-6 py-2.5 rounded-full font-bold flex items-center gap-2 hover:bg-gray-100 transition shadow-md active:scale-95"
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
        ) : error ? (
          <div className="card p-6 text-center bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-2xl">
            <AlertCircle size={32} className="text-red-500 mx-auto mb-2" />
            <p className="text-red-600 dark:text-red-400 text-sm mb-4">{error}</p>
            <button onClick={() => window.location.reload()} className="btn-primary flex items-center gap-2 mx-auto px-4 py-2 text-sm">
              <RefreshCw size={16} /> আবার চেষ্টা করুন
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800">
            <ImageIcon size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 mb-4">এখনো কোনো ছবি জমা পড়েনি।</p>
            <button onClick={() => setIsModalOpen(true)} className="btn-primary text-sm px-4 py-2">
              প্রথম ছবিটি দিন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {sortedEntries.map((entry, index) => {
              const isLiked = entry.likes?.includes(user?.uid);
              const rankBadge = getRankBadge(index);
              
              return (
                <div key={entry.id} className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 group relative">
                  {/* Rank Badge */}
                  {rankBadge ? (
                    <div className={`absolute top-3 left-3 ${rankBadge.bg} ${rankBadge.text} font-bold px-2 py-1 rounded-md text-xs z-10 flex items-center gap-1 shadow-md`}>
                      {rankBadge.icon} #{index + 1}
                    </div>
                  ) : (
                    <div className="absolute top-3 left-3 bg-black/60 backdrop-blur text-white font-bold px-2 py-1 rounded-md text-xs z-10">
                      #{index + 1}
                    </div>
                  )}
                  
                  {/* View Full Screen Button */}
                  <button 
                    onClick={() => setViewingImage(entry.imageUrl)}
                    className="absolute top-3 right-3 bg-black/60 backdrop-blur text-white p-1.5 rounded-md text-xs z-10 opacity-0 group-hover:opacity-100 transition"
                  >
                    <Eye size={14} />
                  </button>
                  
                  {/* Image */}
                  <div 
                    onClick={() => setViewingImage(entry.imageUrl)}
                    className="cursor-pointer overflow-hidden"
                  >
                    <img 
                      src={entry.imageUrl} 
                      className="w-full h-56 object-cover group-hover:scale-105 transition duration-500" 
                      alt={entry.caption}
                      loading="lazy"
                      onError={(e) => { e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Found'; }}
                    />
                  </div>
                  
                  {/* Details */}
                  <div className="p-4">
                    {entry.caption && <p className="text-sm mb-3 line-clamp-2 text-brand-charcoal dark:text-gray-300">{entry.caption}</p>}
                    
                    <div className="flex items-center justify-between mt-auto">
                      <div className="flex items-center gap-2">
                        <img src={entry.authorAvatar || `https://ui-avatars.com/api/?name=${entry.authorName}`} className="w-6 h-6 rounded-full" alt="" />
                        <p className="font-semibold text-xs text-brand-charcoal dark:text-white truncate max-w-[80px]">{entry.authorName}</p>
                      </div>
                      <button 
                        onClick={() => handleLike(entry.id)} 
                        className={`flex items-center gap-1 text-sm font-bold px-2 py-1 rounded-md transition ${isLiked ? 'bg-red-50 text-red-500 dark:bg-red-500/10' : 'bg-gray-50 dark:bg-gray-800 text-gray-500 hover:text-red-500'}`}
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

      {/* Full Screen Image Viewer */}
      {viewingImage && (
        <div className="fixed inset-0 bg-black/95 z-[200] flex items-center justify-center p-4" onClick={() => setViewingImage(null)}>
          <button className="absolute top-4 right-4 text-white p-2 hover:bg-white/20 rounded-full transition">
            <X size={24} />
          </button>
          <img src={viewingImage} className="max-w-full max-h-full object-contain rounded-lg" alt="Full view" />
        </div>
      )}

      {/* Upload Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button 
              onClick={closeModal} 
              disabled={uploading}
              className="absolute top-4 right-4 p-2 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-gray-200 transition disabled:opacity-50"
            >
              <X size={18} />
            </button>
            
            <h2 className="text-xl font-bold text-brand-charcoal dark:text-white mb-4">ছবি জমা দিন</h2>

            {/* Image Preview */}
            <div 
              onClick={() => !uploading && fileInputRef.current?.click()}
              className={`relative w-full h-56 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 flex flex-col items-center justify-center overflow-hidden cursor-pointer hover:border-brand-green transition bg-gray-50 dark:bg-gray-800 mb-4 ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {previewUrl ? (
                <>
                  <img src={previewUrl} className="w-full h-full object-cover" alt="Preview" />
                  {!uploading && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition">
                      <p className="text-white font-bold text-sm bg-black/60 px-3 py-1.5 rounded-lg">Change Photo</p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <Camera size={32} className="text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500 font-medium">ছবি সিলেক্ট করতে ক্লিক করুন</p>
                  <p className="text-xs text-gray-400 mt-1">JPG, PNG, WEBP (Max 10MB)</p>
                </>
              )}
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden ref={fileInputRef} onChange={handleFileChange} disabled={uploading} />
            </div>

            {/* Caption */}
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="ছবির সম্পর্কে কিছু লিখুন (ঐচ্ছিক)..."
              maxLength={200}
              disabled={uploading}
              className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 outline-none focus:ring-2 focus:ring-brand-green/50 text-sm mb-1 resize-none dark:text-white"
              rows="2"
            />
            <p className="text-[10px] text-gray-400 text-right mb-4">{caption.length}/200</p>

            {/* Submit */}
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