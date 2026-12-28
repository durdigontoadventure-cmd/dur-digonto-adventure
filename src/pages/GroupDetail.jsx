import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  doc, getDoc, updateDoc, arrayUnion, arrayRemove, collection,
  query, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc,
  increment, getDocs
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft, Users, MapPin, Lock, Globe, Shield, Crown,
  UserPlus, UserMinus, Settings, Trash2, Plus, Send,
  Image as ImageIcon, Heart, MessageCircle, Share2, Clock,
  Check, X, Loader2, Camera
} from 'lucide-react';
import toast from 'react-hot-toast';
import { uploadToCloudinary } from '../lib/cloudinary';

export default function GroupDetail() {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('posts');
  const [postText, setPostText] = useState('');
  const [postImage, setPostImage] = useState(null);
  const [posting, setPosting] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [postingImage, setPostingImage] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false); // ✅ ব্যানার আপলোড স্টেট

  // ✅ গ্রুপ লোড
  useEffect(() => {
    const loadGroup = async () => {
      try {
        const docRef = doc(db, 'groups', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setGroup({ id: docSnap.id, ...docSnap.data() });
        } else {
          toast.error('গ্রুপটি খুঁজে পাওয়া যায়নি');
          navigate('/groups');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadGroup();
    window.scrollTo(0, 0);
  }, [id, navigate]);

  // ✅ গ্রুপ পোস্ট লোড
  useEffect(() => {
    if (!id) return;
    const q = query(collection(db, 'groups', id, 'posts'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.error(err));
    return () => unsub();
  }, [id]);

  // ✅ মেম্বার লোড
  const loadMembers = async () => {
    if (!group) return;
    setMembersLoading(true);
    try {
      const ids = group.memberIds || [];
      if (ids.length === 0) {
        setMembers([]);
        setMembersLoading(false);
        return;
      }
      const chunks = [];
      for (let i = 0; i < ids.length; i += 10) chunks.push(ids.slice(i, i + 10));
      const promises = chunks.map(chunk =>
        getDocs(query(collection(db, 'users'), where('__name__', 'in', chunk)))
      );
      const snapshots = await Promise.all(promises);
      const fetched = [];
      snapshots.forEach(snap => snap.forEach(d => fetched.push({ id: d.id, ...d.data() })));
      setMembers(fetched);
    } catch (err) {
      console.error(err);
    } finally {
      setMembersLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'members' && group) loadMembers();
  }, [activeTab, group]);

  // ✅ ব্যানার/কভার আপলোড (অ্যাডমিন)
  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !isAdmin) return;
    setUploadingCover(true);
    try {
      const res = await uploadToCloudinary(file, null, 'dda/group-covers');
      await updateDoc(doc(db, 'groups', id), { cover: res.url });
      setGroup(prev => ({ ...prev, cover: res.url }));
      toast.success('ব্যানার আপডেট হয়েছে! 🎉');
    } catch (err) {
      console.error(err);
      toast.error('ব্যানার আপলোড করতে সমস্যা হয়েছে');
    } finally {
      setUploadingCover(false);
    }
  };

  // ✅ জয়েন
  const handleJoin = async () => {
    if (!user) return toast.error('লগইন করুন');
    try {
      if (group.privacy === 'public') {
        await updateDoc(doc(db, 'groups', id), {
          memberIds: arrayUnion(user.uid),
          membersCount: increment(1),
        });
        toast.success('গ্রুপে যোগ দিয়েছেন! 🎉');
      } else {
        await updateDoc(doc(db, 'groups', id), {
          pendingMemberIds: arrayUnion(user.uid),
        });
        toast.success('জয়েন রিকোয়েস্ট পাঠানো হয়েছে');
      }
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ লিভ
  const handleLeave = async () => {
    if (!user || !window.confirm('গ্রুপ ছাড়তে চান?')) return;
    try {
      await updateDoc(doc(db, 'groups', id), {
        memberIds: arrayRemove(user.uid),
        membersCount: increment(-1),
      });
      toast.success('গ্রুপ ছেড়েছেন');
      navigate('/groups');
    } catch (err) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ পোস্ট তৈরি
  const handlePost = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('লগইন করুন');
    if (!postText.trim() && !postImage) return toast.error('কিছু লিখুন বা ছবি দিন');

    setPosting(true);
    try {
      await addDoc(collection(db, 'groups', id, 'posts'), {
        authorId: user.uid,
        authorName: profile?.name || 'User',
        authorAvatar: profile?.avatar || '',
        content: postText.trim(),
        image: postImage || '',
        likes: [],
        commentsCount: 0,
        approved: group.privacy === 'public',
        pinned: false,
        createdAt: serverTimestamp(),
      });
      setPostText('');
      setPostImage(null);
      toast.success('পোস্ট করা হয়েছে! 🎉');
    } catch (err) {
      console.error(err);
      toast.error('পোস্ট করতে সমস্যা হয়েছে');
    } finally {
      setPosting(false);
    }
  };

  // ✅ পোস্টের ছবি আপলোড
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPostingImage(true);
    try {
      const res = await uploadToCloudinary(file, null, 'dda/groups');
      setPostImage(res.url);
      toast.success('ছবি আপলোড হয়েছে');
    } catch (err) {
      toast.error('ছবি আপলোড করতে সমস্যা হয়েছে');
    } finally {
      setPostingImage(false);
    }
  };

  // ✅ পোস্ট লাইক
  const handleLikePost = async (post) => {
    if (!user) return toast.error('লগইন করুন');
    const isLiked = post.likes?.includes(user.uid);
    try {
      await updateDoc(doc(db, 'groups', id, 'posts', post.id), {
        likes: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
      });
    } catch (err) {
      toast.error('লাইক করতে সমস্যা হয়েছে');
    }
  };

  // ✅ পোস্ট ডিলিট
  const handleDeletePost = async (postId) => {
    if (!window.confirm('পোস্ট ডিলিট করতে চান?')) return;
    try {
      await deleteDoc(doc(db, 'groups', id, 'posts', postId));
      toast.success('পোস্ট ডিলিট হয়েছে');
    } catch (err) {
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  const isAdmin = group?.adminIds?.includes(user?.uid);
  const isMember = group?.memberIds?.includes(user?.uid);
  const isPending = group?.pendingMemberIds?.includes(user?.uid);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy flex items-center justify-center pt-20">
        <Loader2 className="animate-spin text-brand-green" size={48} />
      </div>
    );
  }

  if (!group) return null;

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-20 font-sans">
      <div className="max-w-3xl mx-auto px-4">

        {/* Back */}
        <button
          onClick={() => navigate('/groups')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-green mb-4 font-medium"
        >
          <ArrowLeft size={16} /> সব গ্রুপ
        </button>

        {/* Group Header */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden mb-4">
          <div className="relative h-40 bg-gradient-to-r from-brand-green to-emerald-600">
            {group.cover && (
              <img src={group.cover} alt="" className="w-full h-full object-cover opacity-90" />
            )}

            {/* ✅ ব্যানার পরিবর্তন বাটন (শুধু অ্যাডমিন) */}
            {isAdmin && (
              <label className="absolute bottom-3 right-3 bg-black/70 hover:bg-black text-white text-xs font-bold px-3 py-2 rounded-lg cursor-pointer flex items-center gap-1.5 transition">
                {uploadingCover ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                {uploadingCover ? 'আপলোড হচ্ছে...' : 'Change Cover'}
                <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" disabled={uploadingCover} />
              </label>
            )}

            <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
              {group.privacy === 'public' ? <Globe size={12} /> : <Lock size={12} />}
              {group.privacy}
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-start gap-4 -mt-12">
              <div className="w-20 h-20 rounded-2xl bg-brand-green flex items-center justify-center text-white font-bold text-3xl border-4 border-white dark:border-gray-900 shadow-lg">
                {group.name?.charAt(0)?.toUpperCase()}
              </div>
              <div className="flex-1 pt-2">
                <h1 className="text-xl font-bold text-gray-800 dark:text-white">{group.name}</h1>
                <p className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                  <Users size={14} /> {group.membersCount || 1} সদস্য
                  {group.location && <><MapPin size={14} /> {group.location}</>}
                </p>
              </div>
            </div>

            {group.description && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-4">{group.description}</p>
            )}

            <div className="flex gap-2 mt-4">
              {isMember ? (
                <button
                  onClick={handleLeave}
                  className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 py-2.5 rounded-xl font-semibold text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition flex items-center justify-center gap-1"
                >
                  <UserMinus size={16} /> Leave Group
                </button>
              ) : isPending ? (
                <button disabled className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-500 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-1">
                  <Clock size={16} /> Request Pending
                </button>
              ) : (
                <button
                  onClick={handleJoin}
                  className="flex-1 bg-brand-green text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-green-700 transition flex items-center justify-center gap-1"
                >
                  <UserPlus size={16} /> {group.privacy === 'public' ? 'Join Group' : 'Request to Join'}
                </button>
              )}
              {isAdmin && (
                <button
                  onClick={() => setShowSettings(true)}
                  className="px-4 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl font-semibold text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition"
                >
                  <Settings size={16} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-800 mb-4">
          {[
            { id: 'posts', label: 'Posts', icon: MessageCircle },
            { id: 'members', label: 'Members', icon: Users },
            { id: 'about', label: 'About', icon: Shield },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition ${
                activeTab === tab.id
                  ? 'text-brand-green border-b-2 border-brand-green'
                  : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <tab.icon size={16} /> {tab.label}
            </button>
          ))}
        </div>

        {/* Posts Tab */}
        {activeTab === 'posts' && (
          <>
            {isMember && (
              <form onSubmit={handlePost} className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 mb-4">
                <div className="flex gap-3">
                  <img
                    src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name}`}
                    alt=""
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <textarea
                      value={postText}
                      onChange={(e) => setPostText(e.target.value)}
                      rows={2}
                      placeholder="গ্রুপে কিছু শেয়ার করুন..."
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white resize-none"
                    />
                    {postImage && (
                      <div className="relative mt-2">
                        <img src={postImage} alt="" className="w-full h-40 object-cover rounded-xl" />
                        <button
                          type="button"
                          onClick={() => setPostImage(null)}
                          className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}
                    <div className="flex justify-between items-center mt-2">
                      <label className="cursor-pointer p-2 text-gray-500 hover:text-brand-green rounded-lg">
                        {postingImage ? <Loader2 size={18} className="animate-spin" /> : <ImageIcon size={18} />}
                        <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={postingImage} />
                      </label>
                      <button
                        type="submit"
                        disabled={posting || (!postText.trim() && !postImage)}
                        className="bg-brand-green text-white px-5 py-2 rounded-xl font-semibold text-sm hover:bg-green-700 transition disabled:opacity-50 flex items-center gap-1"
                      >
                        {posting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                        পোস্ট করুন
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            )}

            {posts.length === 0 ? (
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-10 text-center border border-gray-100 dark:border-gray-800">
                <MessageCircle size={40} className="mx-auto text-gray-300 mb-3" />
                <p className="text-sm text-gray-500">এখনো কোনো পোস্ট নেই</p>
              </div>
            ) : (
              <div className="space-y-4">
                {posts.map(post => {
                  const isLiked = post.likes?.includes(user?.uid);
                  return (
                    <div key={post.id} className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={post.authorAvatar || `https://ui-avatars.com/api/?name=${post.authorName}`}
                            alt={post.authorName}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                          <div>
                            <p className="font-semibold text-sm text-gray-800 dark:text-white">{post.authorName}</p>
                            <p className="text-xs text-gray-500">
                              {post.createdAt?.toDate?.().toLocaleString() || 'Just now'}
                            </p>
                          </div>
                        </div>
                        {(post.authorId === user?.uid || isAdmin) && (
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="text-gray-400 hover:text-red-500 p-1"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>

                      {post.content && (
                        <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap mb-3">{post.content}</p>
                      )}

                      {post.image && (
                        <img src={post.image} alt="" className="w-full rounded-xl mb-3" />
                      )}

                      <div className="flex items-center gap-4 pt-3 border-t border-gray-100 dark:border-gray-800">
                        <button
                          onClick={() => handleLikePost(post)}
                          className={`flex items-center gap-1 text-sm font-semibold transition ${
                            isLiked ? 'text-red-500' : 'text-gray-500 hover:text-red-500'
                          }`}
                        >
                          <Heart size={16} className={isLiked ? 'fill-red-500' : ''} />
                          {post.likes?.length || 0}
                        </button>
                        <button className="flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-brand-green transition">
                          <MessageCircle size={16} /> {post.commentsCount || 0}
                        </button>
                        <button className="flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-brand-green transition">
                          <Share2 size={16} /> Share
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Members Tab */}
        {activeTab === 'members' && (
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800">
            {membersLoading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="animate-spin text-brand-green" size={24} />
              </div>
            ) : members.length === 0 ? (
              <p className="text-center text-gray-500 text-sm py-6">কোনো সদস্য নেই</p>
            ) : (
              <div className="space-y-2">
                {members.map(member => (
                  <Link
                    key={member.id}
                    to={`/profile/${member.username || member.id}`}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition"
                  >
                    <img
                      src={member.avatar || `https://ui-avatars.com/api/?name=${member.name}`}
                      alt={member.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-sm text-gray-800 dark:text-white flex items-center gap-1">
                        {member.name}
                        {group.adminIds?.includes(member.id) && (
                          <Crown size={12} className="text-yellow-500" />
                        )}
                      </p>
                      <p className="text-xs text-gray-500">@{member.username || 'user'}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* About Tab */}
        {activeTab === 'about' && (
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800 space-y-4">
            {group.description && (
              <div>
                <h3 className="font-bold text-sm text-gray-800 dark:text-white mb-2">বর্ণনা</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">{group.description}</p>
              </div>
            )}
            {group.rules && (
              <div>
                <h3 className="font-bold text-sm text-gray-800 dark:text-white mb-2">গ্রুপের নিয়ম</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{group.rules}</p>
              </div>
            )}
            <div>
              <h3 className="font-bold text-sm text-gray-800 dark:text-white mb-2">তথ্য</h3>
              <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <li className="flex items-center gap-2"><Globe size={14} /> প্রাইভেসি: {group.privacy}</li>
                {group.location && <li className="flex items-center gap-2"><MapPin size={14} /> লোকেশন: {group.location}</li>}
                <li className="flex items-center gap-2"><Users size={14} /> সদস্য: {group.membersCount || 1}</li>
                <li className="flex items-center gap-2"><Clock size={14} /> তৈরি: {group.createdAt?.toDate?.().toLocaleDateString() || 'N/A'}</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}