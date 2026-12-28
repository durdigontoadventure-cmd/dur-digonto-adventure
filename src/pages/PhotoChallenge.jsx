import { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { db, storage } from '../firebase/config';
import {
  collection, query, where, orderBy, onSnapshot, addDoc,
  updateDoc, deleteDoc, doc, increment, arrayUnion, arrayRemove,
  serverTimestamp, setDoc
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import toast from 'react-hot-toast';
// ✅ User আইকন যোগ করা হয়েছে
import {
  Camera, Upload, Heart, Trophy, Clock, Users, MapPin, Trash2,
  Loader2, Image as ImageIcon, X, ChevronRight, Award, Filter,
  Plus, Sparkles, Share2, Crown, CheckCircle2, AlertCircle, Eye, User
} from 'lucide-react';

// ✅ ডিফল্ট চ্যালেঞ্জ (Firestore-এ active না থাকলে অটো তৈরি হবে)
const DEFAULT_CHALLENGE = {
  id: 'default-nature',
  title: 'সবুজ প্রকৃতি',
  description: 'এই সপ্তাহে বাংলাদেশের কোনো সবুজ জায়গার ছবি তুলুন — পাহাড়, বন, নদী বা মাঠ।',
  theme: 'nature',
  startDate: new Date(),
  endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  status: 'active',
  participantCount: 0,
};

// ✅ Cloudinary unsigned upload (Firebase Storage ব্যর্থ হলে ফলব্যাক)
const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

// ✅ ইমেজ কম্প্রেশন — ক্যানভাসে রিসাইজ করে সাইজ কমানো
const compressImage = (file, maxWidth = 1200, quality = 0.8) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxWidth) {
          height = (maxWidth / width) * height;
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Compression failed'));
        }, 'image/jpeg', quality);
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
};

export default function PhotoChallenge() {
  const { user, profile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const fileInputRef = useRef(null);

  const [challenges, setChallenges] = useState([]);
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [entries, setEntries] = useState([]);
  const [myEntries, setMyEntries] = useState([]);
  const [pastChallenges, setPastChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [activeTab, setActiveTab] = useState('entries');
  const [sortBy, setSortBy] = useState('votes'); // votes | recent

  // ✅ ছবি আপলোড স্টেট
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [locationName, setLocationName] = useState('');

  // ✅ এন্ট্রি ডিটেইল মোডাল
  const [detailEntry, setDetailEntry] = useState(null);

  // ✅ ১. চ্যালেঞ্জ লোড + অটো-সিড
  useEffect(() => {
    const q = query(collection(db, 'challenges'), orderBy('startDate', 'desc'));
    const unsub = onSnapshot(q, async (snap) => {
      let all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      let active = all.find(c => c.status === 'active');

      // ✅ কোনো active চ্যালেঞ্জ না থাকলে ডিফল্ট তৈরি করুন
      if (!active && user) {
        try {
          const refDoc = doc(collection(db, 'challenges'));
          await setDoc(refDoc, {
            ...DEFAULT_CHALLENGE,
            id: refDoc.id,
            startDate: serverTimestamp(),
            endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            createdBy: user.uid,
          });
          active = { ...DEFAULT_CHALLENGE, id: refDoc.id };
          all = [active, ...all];
        } catch (err) {
          console.warn('Auto-seed challenge failed:', err.message);
          active = DEFAULT_CHALLENGE;
        }
      }

      setChallenges(all);
      setActiveChallenge(active || DEFAULT_CHALLENGE);
      setPastChallenges(all.filter(c => c.status === 'completed'));
      setLoading(false);
    }, (err) => {
      console.warn('Challenges load error:', err.message);
      setActiveChallenge(DEFAULT_CHALLENGE);
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  // ✅ ২. চলমান চ্যালেঞ্জের এন্ট্রি লোড
  useEffect(() => {
    if (!activeChallenge) return;
    const q = query(
      collection(db, 'challengeEntries'),
      where('challengeId', '==', activeChallenge.id)
    );
    const unsub = onSnapshot(q, (snap) => {
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setEntries(all);
      if (user) setMyEntries(all.filter(e => e.userId === user.uid));
      setLoading(false);
    }, (err) => console.warn('Entries load error:', err.message));
    return () => unsub();
  }, [activeChallenge, user]);

  // ✅ ৩. URL থেকে এন্ট্রি হাইলাইট
  useEffect(() => {
    const entryId = searchParams.get('entry');
    if (entryId && entries.length > 0) {
      const found = entries.find(e => e.id === entryId);
      if (found) setDetailEntry(found);
    }
  }, [searchParams, entries]);

  // ✅ ৪. ছবি নির্বাচন
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      return toast.error('শুধু ছবি আপলোড করুন');
    }
    if (file.size > 10 * 1024 * 1024) {
      return toast.error('ছবির সাইজ ১০ MB-এর কম হতে হবে');
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  // ✅ ৫. ছবি আপলোড (কম্প্রেশন + Firebase Storage + Cloudinary ফলব্যাক)
  const handleUpload = async () => {
    if (!user) return toast.error('লগইন করুন');
    if (!selectedFile) return toast.error('ছবি নির্বাচন করুন');
    if (!activeChallenge) return toast.error('কোনো চ্যালেঞ্জ নেই');
    if (myEntries.length > 0) return toast.error('আপনি এই চ্যালেঞ্জে ইতিমধ্যে অংশ নিয়েছেন');

    setUploading(true);
    setUploadProgress(0);

    try {
      // ✅ কম্প্রেশন
      let fileToUpload = selectedFile;
      try {
        const compressed = await compressImage(selectedFile, 1200, 0.8);
        fileToUpload = new File([compressed], `compressed_${Date.now()}.jpg`, { type: 'image/jpeg' });
      } catch (err) {
        console.warn('Compression failed, uploading original:', err);
      }

      let photoUrl = null;
      let storagePath = null;

      // ✅ Firebase Storage-এ আপলোড চেষ্টা
      try {
        const fileName = `challenges/${activeChallenge.id}/${user.uid}_${Date.now()}.jpg`;
        const storageRef = ref(storage, fileName);
        const uploadTask = uploadBytesResumable(storageRef, fileToUpload);

        await new Promise((resolve, reject) => {
          uploadTask.on(
            'state_changed',
            (snap) => {
              const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
              setUploadProgress(pct);
            },
            reject,
            async () => {
              photoUrl = await getDownloadURL(storageRef);
              storagePath = fileName;
              resolve();
            }
          );
        });
      } catch (storageErr) {
        console.warn('Firebase Storage failed, trying Cloudinary:', storageErr.message);

        // ✅ Cloudinary ফলব্যাক
        if (CLOUD_NAME && UPLOAD_PRESET) {
          const formData = new FormData();
          formData.append('file', fileToUpload);
          formData.append('upload_preset', UPLOAD_PRESET);
          formData.append('folder', `dda/challenges/${activeChallenge.id}`);

          const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
            method: 'POST',
            body: formData,
          });
          const data = await res.json();
          if (!data.secure_url) throw new Error(data.error?.message || 'Cloudinary upload failed');
          photoUrl = data.secure_url;
        } else {
          throw new Error('No upload method available');
        }
      }

      if (!photoUrl) throw new Error('Upload failed');

      // ✅ Firestore-এ এন্ট্রি তৈরি
      await addDoc(collection(db, 'challengeEntries'), {
        challengeId: activeChallenge.id,
        userId: user.uid,
        userName: profile?.name || 'User',
        userAvatar: profile?.avatar || '',
        photoUrl,
        storagePath: storagePath || '',
        caption: caption.trim(),
        location: locationName.trim(),
        votes: 0,
        votedBy: [],
        createdAt: serverTimestamp(),
      });

      // ✅ participantCount বাড়ান
      try {
        await updateDoc(doc(db, 'challenges', activeChallenge.id), {
          participantCount: increment(1),
        });
      } catch {}

      toast.success('ছবি সফলভাবে জমা হয়েছে! 🎉');
      resetUploadForm();
    } catch (err) {
      console.error(err);
      toast.error('আপলোড করতে সমস্যা হয়েছে: ' + (err.message || 'Unknown error'));
    } finally {
      setUploading(false);
    }
  };

  const resetUploadForm = () => {
    setShowUpload(false);
    setSelectedFile(null);
    setPreviewUrl('');
    setCaption('');
    setLocationName('');
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ✅ ৬. ভোট দেওয়া / প্রত্যাহার
  const handleVote = async (entryId) => {
    if (!user) return toast.error('লগইন করুন');
    const entry = entries.find(e => e.id === entryId);
    if (!entry) return;
    if (entry.userId === user.uid) return toast.error('নিজের ছবিতে ভোট দেওয়া যাবে না');

    const alreadyVoted = entry.votedBy?.includes(user.uid);
    try {
      await updateDoc(doc(db, 'challengeEntries', entryId), {
        votes: increment(alreadyVoted ? -1 : 1),
        votedBy: alreadyVoted ? arrayRemove(user.uid) : arrayUnion(user.uid),
      });
      toast.success(alreadyVoted ? 'ভোট প্রত্যাহার করা হয়েছে' : 'ভোট দেওয়া হয়েছে! ❤️');
    } catch {
      toast.error('ভোট দিতে সমস্যা হয়েছে');
    }
  };

  // ✅ ৭. নিজের এন্ট্রি মুছে ফেলা
  const handleDeleteEntry = async (entry) => {
    if (!window.confirm('আপনার এই ছবিটি মুছে ফেলবেন?')) return;
    try {
      await deleteDoc(doc(db, 'challengeEntries', entry.id));
      if (entry.storagePath) {
        await deleteObject(ref(storage, entry.storagePath)).catch(() => {});
      }
      await updateDoc(doc(db, 'challenges', activeChallenge.id), {
        participantCount: increment(-1),
      }).catch(() => {});
      toast.success('এন্ট্রি মুছে ফেলা হয়েছে');
    } catch {
      toast.error('মুছে ফেলতে সমস্যা হয়েছে');
    }
  };

  // ✅ ৮. শেয়ার
  const handleShare = async (entry) => {
    const url = `${window.location.origin}/challenge?entry=${entry.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: entry.caption || 'Photo Challenge', url });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success('লিংক কপি হয়েছে!');
    } catch {
      toast.error('শেয়ার করা যায়নি');
    }
  };

  // ✅ সাজানো
  const sortedEntries = useMemo(() => {
    const arr = [...entries];
    if (sortBy === 'recent') {
      arr.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    } else {
      arr.sort((a, b) => (b.votes || 0) - (a.votes || 0));
    }
    return arr;
  }, [entries, sortBy]);

  const leaderboard = useMemo(() => {
    return [...entries].sort((a, b) => (b.votes || 0) - (a.votes || 0)).slice(0, 10);
  }, [entries]);

  const remainingTime = useMemo(() => {
    if (!activeChallenge?.endDate) return null;
    const end = activeChallenge.endDate?.toDate
      ? activeChallenge.endDate.toDate()
      : new Date(activeChallenge.endDate);
    const diff = end - new Date();
    if (diff <= 0) return 'সমাপ্ত';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    if (days > 0) return `${days} দিন ${hours} ঘণ্টা বাকি`;
    return `${hours} ঘণ্টা বাকি`;
  }, [activeChallenge]);

  const hasEntered = myEntries.length > 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy flex items-center justify-center">
        <Loader2 className="animate-spin text-brand-green" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pt-20 pb-24">
      <div className="max-w-5xl mx-auto px-4">

        {/* ✅ হেডার */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
            <Camera className="text-brand-green" size={26} /> Photo Challenge
          </h1>
          <p className="text-sm text-brand-stone mt-1">
            আপনার ভ্রমণের সেরা মুহূর্তগুলো শেয়ার করুন এবং XP জিতুন
          </p>
        </div>

        {/* ✅ চলমান চ্যালেঞ্জ কার্ড */}
        {activeChallenge && (
          <div className="bg-gradient-to-br from-pink-500 via-rose-500 to-orange-500 rounded-3xl p-6 md:p-8 text-white shadow-xl mb-6 relative overflow-hidden">
            <div className="absolute -right-8 -top-8 opacity-10">
              <Camera size={200} />
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={18} className="text-yellow-200" />
                <span className="text-xs font-bold uppercase tracking-wider text-white/90">
                  Active Challenge
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold mb-2">
                {activeChallenge.title}
              </h2>
              <p className="text-white/90 max-w-lg mb-4">
                {activeChallenge.description}
              </p>

              <div className="flex flex-wrap gap-3 text-sm mb-5">
                <span className="flex items-center gap-1.5 bg-white/15 backdrop-blur-sm px-3 py-1.5 rounded-full">
                  <Clock size={14} /> {remainingTime || 'চলমান'}
                </span>
                <span className="flex items-center gap-1.5 bg-white/15 backdrop-blur-sm px-3 py-1.5 rounded-full">
                  <Users size={14} /> {entries.length} জন অংশ নিয়েছেন
                </span>
                <span className="flex items-center gap-1.5 bg-white/15 backdrop-blur-sm px-3 py-1.5 rounded-full">
                  <ImageIcon size={14} /> {entries.length} টি ছবি
                </span>
              </div>

              {!user ? (
                <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3 text-sm">
                  <AlertCircle size={16} className="inline mr-1" /> চ্যালেঞ্জে অংশ নিতে লগইন করুন
                </div>
              ) : hasEntered ? (
                <div className="flex flex-wrap gap-3">
                  <span className="flex items-center gap-2 bg-white/15 backdrop-blur-sm px-4 py-2.5 rounded-xl font-bold text-sm">
                    <CheckCircle2 size={18} /> আপনি অংশ নিয়েছেন
                  </span>
                  <button
                    onClick={() => setActiveTab('my')}
                    className="bg-white text-rose-600 px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-gray-100 transition"
                  >
                    আমার এন্ট্রি দেখুন
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowUpload(true)}
                  className="bg-white text-rose-600 px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-gray-100 transition shadow-md"
                >
                  <Upload size={18} /> ছবি জমা দিন
                </button>
              )}
            </div>
          </div>
        )}

        {/* ✅ ট্যাব */}
        <div className="flex border-b border-gray-200 dark:border-gray-800 mb-6 overflow-x-auto hide-scrollbar">
          {[
            { id: 'entries', label: 'Entries', icon: ImageIcon, count: entries.length },
            { id: 'leaderboard', label: 'Leaderboard', icon: Trophy, count: null },
            { id: 'my', label: 'My Entries', icon: User, count: myEntries.length },
            { id: 'past', label: 'Past', icon: Clock, count: pastChallenges.length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-bold whitespace-nowrap transition border-b-2 ${
                activeTab === tab.id
                  ? 'text-brand-green border-brand-green'
                  : 'text-gray-500 border-transparent hover:text-brand-charcoal dark:hover:text-white'
              }`}
            >
              <tab.icon size={16} /> {tab.label}
              {tab.count !== null && `(${tab.count})`}
            </button>
          ))}
        </div>

        {/* ✅ Entries ট্যাব */}
        {activeTab === 'entries' && (
          <>
            {entries.length > 0 && (
              <div className="flex justify-end mb-4">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm outline-none focus:border-brand-green dark:text-white"
                >
                  <option value="votes">সর্বাধিক ভোট</option>
                  <option value="recent">সাম্প্রতিক</option>
                </select>
              </div>
            )}

            {sortedEntries.length === 0 ? (
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-16 text-center border border-gray-100 dark:border-gray-800">
                <Camera size={56} className="mx-auto text-gray-300 mb-4" />
                <h3 className="text-xl font-bold text-brand-charcoal dark:text-white mb-2">এখনো কোনো ছবি জমা পড়েনি</h3>
                <p className="text-gray-500 text-sm mb-6">প্রথম ব্যক্তি হিসেবে আপনার ছবি জমা দিয়ে চ্যালেঞ্জ শুরু করুন!</p>
                {user && !hasEntered && (
                  <button
                    onClick={() => setShowUpload(true)}
                    className="bg-brand-green text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-800 transition inline-flex items-center gap-2"
                  >
                    <Upload size={18} /> ছবি জমা দিন
                  </button>
                )}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {sortedEntries.map(entry => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    currentUserId={user?.uid}
                    onVote={handleVote}
                    onShare={handleShare}
                    onOpen={() => setDetailEntry(entry)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* ✅ Leaderboard ট্যাব */}
        {activeTab === 'leaderboard' && (
          leaderboard.length === 0 ? (
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-16 text-center border border-gray-100 dark:border-gray-800">
              <Trophy size={56} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">লিডারবোর্ড দেখাতে এখনো কোনো এন্ট্রি নেই।</p>
            </div>
          ) : (
            <div className="space-y-3">
              {leaderboard.map((entry, idx) => (
                <div key={entry.id} className={`bg-white dark:bg-gray-900 rounded-2xl shadow-sm border p-4 flex items-center gap-4 ${
                  idx === 0 ? 'border-yellow-400 ring-1 ring-yellow-300' : 'border-gray-100 dark:border-gray-800'
                }`}>
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-lg shrink-0 ${
                    idx === 0 ? 'bg-yellow-400 text-yellow-900' :
                    idx === 1 ? 'bg-gray-300 text-gray-700' :
                    idx === 2 ? 'bg-orange-400 text-white' :
                    'bg-gray-100 dark:bg-gray-800 text-gray-500'
                  }`}>
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                  </div>
                  <img
                    src={entry.photoUrl}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 cursor-pointer"
                    alt=""
                    onClick={() => setDetailEntry(entry)}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-brand-charcoal dark:text-white truncate">{entry.userName}</p>
                    <p className="text-xs text-gray-500 truncate">{entry.caption || 'কোনো ক্যাপশন নেই'}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-extrabold text-brand-green text-xl">{entry.votes || 0}</p>
                    <p className="text-xs text-gray-500">ভোট</p>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* ✅ My Entries ট্যাব */}
        {activeTab === 'my' && (
          myEntries.length === 0 ? (
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-16 text-center border border-gray-100 dark:border-gray-800">
              <ImageIcon size={56} className="mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-bold text-brand-charcoal dark:text-white mb-2">আপনি এখনো অংশ নেননি</h3>
              <p className="text-gray-500 text-sm mb-6">চলমান চ্যালেঞ্জে ছবি জমা দিয়ে যাত্রা শুরু করুন!</p>
              {!hasEntered && (
                <button
                  onClick={() => setShowUpload(true)}
                  className="bg-brand-green text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-800 transition inline-flex items-center gap-2"
                >
                  <Upload size={18} /> ছবি জমা দিন
                </button>
              )}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {myEntries.map(entry => (
                <div key={entry.id} className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
                  <div className="relative">
                    <img
                      src={entry.photoUrl}
                      className="w-full h-48 object-cover cursor-pointer"
                      alt=""
                      onClick={() => setDetailEntry(entry)}
                    />
                    <div className="absolute top-3 right-3 flex gap-2">
                      <button
                        onClick={() => handleShare(entry)}
                        className="bg-white/90 dark:bg-gray-800/90 text-blue-500 p-2 rounded-full shadow"
                        title="Share"
                      >
                        <Share2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteEntry(entry)}
                        className="bg-white/90 dark:bg-gray-800/90 text-red-500 p-2 rounded-full shadow"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-sm text-brand-charcoal dark:text-gray-300 line-clamp-2">{entry.caption || 'কোনো ক্যাপশন নেই'}</p>
                    <div className="flex justify-between items-center mt-3">
                      <span className="flex items-center gap-1 text-xs font-bold text-brand-orange">
                        <Heart size={14} className="fill-brand-orange" /> {entry.votes || 0} ভোট
                      </span>
                      {entry.location && (
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          <MapPin size={12} /> {entry.location}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* ✅ Past Challenges ট্যাব */}
        {activeTab === 'past' && (
          pastChallenges.length === 0 ? (
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-16 text-center border border-gray-100 dark:border-gray-800">
              <Clock size={56} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">এখনো কোনো চ্যালেঞ্জ সম্পন্ন হয়নি।</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pastChallenges.map(c => (
                <div key={c.id} className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
                        <Trophy size={16} className="text-yellow-500" /> {c.title}
                      </h3>
                      <p className="text-xs text-gray-500 mt-1">{c.description}</p>
                    </div>
                    <span className="text-xs font-bold bg-gray-100 dark:bg-gray-800 text-gray-500 px-2.5 py-1 rounded-full">
                      সম্পন্ন
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-3">
                    👥 {c.participantCount || 0} জন অংশ নিয়েছেন
                  </p>
                </div>
              ))}
            </div>
          )
        )}

      </div>

      {/* ✅ ছবি আপলোড মোডাল */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden my-8">
            <div className="flex justify-between items-center p-5 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-lg font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
                <Upload size={20} className="text-brand-green" /> ছবি জমা দিন
              </h2>
              <button onClick={resetUploadForm} className="text-gray-400 hover:text-red-500">
                <X size={22} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {previewUrl ? (
                <div className="relative">
                  <img src={previewUrl} className="w-full h-64 object-cover rounded-xl" alt="Preview" />
                  <button
                    onClick={() => { setSelectedFile(null); setPreviewUrl(''); }}
                    className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full shadow"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-64 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl flex flex-col items-center justify-center gap-2 text-gray-500 hover:border-brand-green hover:text-brand-green transition"
                >
                  <Camera size={40} />
                  <span className="font-bold text-sm">ছবি নির্বাচন করুন</span>
                  <span className="text-xs">ক্যামেরা বা গ্যালারি থেকে</span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />

              <div>
                <label className="text-xs font-bold text-gray-500 mb-1 block">ক্যাপশন (ঐচ্ছিক)</label>
                <input
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="ছবির গল্প লিখুন..."
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm outline-none focus:border-brand-green dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 mb-1 block">স্থান (ঐচ্ছিক)</label>
                <input
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="যেমন: সুন্দরবন, সাজেক..."
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm outline-none focus:border-brand-green dark:text-white"
                />
              </div>

              {uploading && (
                <div>
                  <div className="h-2 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-green rounded-full transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1 text-center">
                    {uploadProgress}% আপলোড হয়েছে...
                  </p>
                </div>
              )}

              <button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                className="w-full bg-brand-green text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploading ? (
                  <>
                    <Loader2 className="animate-spin" size={18} /> আপলোড হচ্ছে...
                  </>
                ) : (
                  <>
                    <Upload size={18} /> জমা দিন
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ এন্ট্রি ডিটেইল মোডাল */}
      {detailEntry && (
        <div className="fixed inset-0 bg-black/90 z-[110] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-8">
            <div className="flex justify-between items-center p-4 border-b border-gray-100 dark:border-gray-800">
              <h3 className="font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
                <Eye size={18} className="text-brand-green" /> এন্ট্রি বিস্তারিত
              </h3>
              <button
                onClick={() => {
                  setDetailEntry(null);
                  if (searchParams.get('entry')) {
                    searchParams.delete('entry');
                    setSearchParams(searchParams);
                  }
                }}
                className="text-gray-400 hover:text-red-500"
              >
                <X size={22} />
              </button>
            </div>

            <div className="p-4">
              <img src={detailEntry.photoUrl} className="w-full max-h-[60vh] object-contain rounded-xl bg-black" alt="" />

              <div className="flex items-center gap-3 mt-4">
                {detailEntry.userAvatar ? (
                  <img src={detailEntry.userAvatar} className="w-10 h-10 rounded-full object-cover" alt="" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-brand-green text-white font-bold flex items-center justify-center">
                    {(detailEntry.userName || 'U')[0]}
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-bold text-brand-charcoal dark:text-white">{detailEntry.userName}</p>
                  {detailEntry.location && (
                    <p className="text-xs text-gray-500 flex items-center gap-1">
                      <MapPin size={12} /> {detailEntry.location}
                    </p>
                  )}
                </div>
              </div>

              {detailEntry.caption && (
                <p className="mt-3 text-sm text-brand-charcoal dark:text-gray-300">
                  {detailEntry.caption}
                </p>
              )}

              <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                <span className="flex items-center gap-2 font-bold text-brand-orange">
                  <Heart size={18} className="fill-brand-orange" /> {detailEntry.votes || 0} ভোট
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleShare(detailEntry)}
                    className="flex items-center gap-1 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-bold text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition"
                  >
                    <Share2 size={16} /> শেয়ার
                  </button>
                  {detailEntry.userId !== user?.uid && (
                    <button
                      onClick={() => { handleVote(detailEntry.id); }}
                      className={`flex items-center gap-1 px-4 py-2 rounded-xl text-sm font-bold transition ${
                        detailEntry.votedBy?.includes(user?.uid)
                          ? 'bg-red-500 text-white hover:bg-red-600'
                          : 'bg-brand-green text-white hover:bg-green-800'
                      }`}
                    >
                      <Heart size={16} className={detailEntry.votedBy?.includes(user?.uid) ? 'fill-white' : ''} />
                      {detailEntry.votedBy?.includes(user?.uid) ? 'ভোট প্রত্যাহার' : 'ভোট দিন'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

/* ================== এন্ট্রি কার্ড ================== */
function EntryCard({ entry, currentUserId, onVote, onShare, onOpen }) {
  const hasVoted = entry.votedBy?.includes(currentUserId);
  const isOwn = entry.userId === currentUserId;

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden group relative">
      <div className="relative">
        <img
          src={entry.photoUrl}
          className="w-full h-52 object-cover cursor-pointer"
          alt={entry.caption || 'entry'}
          onClick={onOpen}
        />
        <div className="absolute top-3 left-3 bg-black/60 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
          <Heart size={12} className="fill-red-400 text-red-400" /> {entry.votes || 0}
        </div>
        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition flex gap-2">
          <button
            onClick={() => onShare(entry)}
            className="bg-white/90 dark:bg-gray-800/90 text-blue-500 p-2 rounded-full shadow"
            title="Share"
          >
            <Share2 size={14} />
          </button>
          <button
            onClick={onOpen}
            className="bg-white/90 dark:bg-gray-800/90 text-gray-700 dark:text-gray-200 p-2 rounded-full shadow"
            title="View"
          >
            <Eye size={14} />
          </button>
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          {entry.userAvatar ? (
            <img src={entry.userAvatar} className="w-6 h-6 rounded-full object-cover" alt="" />
          ) : (
            <div className="w-6 h-6 rounded-full bg-brand-green text-white text-[10px] font-bold flex items-center justify-center">
              {(entry.userName || 'U')[0]}
            </div>
          )}
          <span className="text-xs font-bold text-brand-charcoal dark:text-white truncate">{entry.userName}</span>
          {isOwn && (
            <span className="text-[10px] font-bold bg-brand-green/10 text-brand-green px-2 py-0.5 rounded-full">আপনি</span>
          )}
        </div>

        {entry.caption && (
          <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2 mb-2">{entry.caption}</p>
        )}
        {entry.location && (
          <p className="text-xs text-gray-500 flex items-center gap-1 mb-3">
            <MapPin size={10} /> {entry.location}
          </p>
        )}

        <button
          onClick={() => !isOwn && onVote(entry.id)}
          disabled={isOwn}
          className={`w-full py-2 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
            isOwn
              ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 cursor-not-allowed'
              : hasVoted
                ? 'bg-red-500 text-white hover:bg-red-600'
                : 'bg-brand-green/10 text-brand-green hover:bg-brand-green hover:text-white'
          }`}
        >
          <Heart size={16} className={hasVoted ? 'fill-white' : ''} />
          {isOwn ? 'নিজের ছবি' : hasVoted ? 'ভোট প্রত্যাহার' : 'ভোট দিন'}
        </button>
      </div>
    </div>
  );
}