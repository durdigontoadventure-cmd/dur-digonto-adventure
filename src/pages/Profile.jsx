import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  doc, getDoc, collection, query, where, orderBy, onSnapshot,
  updateDoc, arrayUnion, arrayRemove, increment, getDocs, addDoc, serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import TravelStatsAndVisited from '../components/TravelStatsAndVisited'; 
import { formatDate } from '../lib/dateUtils';
import { 
  MapPin, Link as LinkIcon, Calendar, Loader2, 
  UserCheck, UserPlus, X, MessageCircle, Share2, Grid, Image as ImageIcon, User, Clock,
  Droplet, Plane, Languages, Wallet, Globe, Trophy, CheckCircle2, Camera,
  ShieldCheck // ✅ নতুন আইকন ইমপোর্ট
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function Profile() {
  const { username } = useParams();
  const { user, profile: me } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');
  const [friendStatus, setFriendStatus] = useState('none');

  const [modalType, setModalType] = useState(null);
  const [modalUsers, setModalUsers] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);

  // ✅ প্রোফাইল লোড
  useEffect(() => {
    let unsubProfile;
    const loadProfile = async () => {
      try {
        const usersQ = query(collection(db, 'users'), where('username', '==', username));
        let uid = username;
        let snap = await getDoc(doc(db, 'users', uid));

        if (!snap.exists()) {
          const usersSnap = await getDocs(usersQ);
          if (!usersSnap.empty) {
            uid = usersSnap.docs[0].id;
            snap = usersSnap.docs[0];
          }
        }

        if (snap.exists()) {
          unsubProfile = onSnapshot(doc(db, 'users', snap.id), (s) => {
            if (s.exists()) {
              setProfile({ ...s.data(), id: s.id, uid: s.id });
            }
            setLoading(false);
          });
        } else {
          setLoading(false);
        }
      } catch (error) {
        console.error(error);
        setLoading(false);
      }
    };
    loadProfile();
    return () => unsubProfile?.();
  }, [username]);

  // ✅ পোস্ট লোড
  useEffect(() => {
    if (!profile?.uid) return;
    const q = query(collection(db, 'posts'), where('authorId', '==', profile.uid), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, [profile?.uid]);

  // ✅ ফ্রেন্ড স্ট্যাটাস চেক
  useEffect(() => {
    if (!user || !profile || user.uid === profile.uid) return;

    const checkFriendStatus = async () => {
      if (me?.friends?.includes(profile.uid)) {
        setFriendStatus('friends');
        return;
      }
      const q = query(
        collection(db, 'friendRequests'),
        where('senderId', '==', user.uid),
        where('receiverId', '==', profile.uid),
        where('status', '==', 'pending')
      );
      const snap = await getDocs(q);
      setFriendStatus(!snap.empty ? 'pending' : 'none');
    };
    checkFriendStatus();
  }, [user, profile, me]);

  const openModal = async (type) => {
    setModalType(type);
    setModalLoading(true);
    const ids = type === 'followers' ? (profile.followers || []) : (profile.following || []);
    
    if (ids.length === 0) {
      setModalUsers([]);
      setModalLoading(false);
      return;
    }

    try {
      const chunks = [];
      for (let i = 0; i < ids.length; i += 10) chunks.push(ids.slice(i, i + 10));
      const fetched = [];
      for (const chunk of chunks) {
        const q = query(collection(db, 'users'), where('__name__', 'in', chunk));
        const snap = await getDocs(q);
        snap.forEach(d => fetched.push({ id: d.id, ...d.data() }));
      }
      setModalUsers(fetched);
    } catch (err) { console.error(err); }
    finally { setModalLoading(false); }
  };

  const handleShareProfile = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('প্রোফাইল লিংক কপি হয়েছে!');
  };

  const sendFriendRequest = async () => {
    if (!user) return toast.error('লগইন করুন');
    setFriendStatus('pending');
    try {
      await addDoc(collection(db, 'friendRequests'), {
        senderId: user.uid,
        senderName: me.name,
        senderAvatar: me.avatar,
        receiverId: profile.uid,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'notifications'), {
        receiverId: profile.uid,
        senderId: user.uid,
        senderName: me.name,
        senderAvatar: me.avatar,
        type: 'friend_request',
        requestSenderId: user.uid,
        text: 'আপনাকে ফ্রেন্ড রিকোয়েস্ট পাঠিয়েছেন',
        read: false,
        createdAt: serverTimestamp(),
      });
      toast.success('ফ্রেন্ড রিকোয়েস্ট পাঠানো হয়েছে!');
    } catch (error) {
      setFriendStatus('none');
      toast.error('রিকোয়েস্ট পাঠাতে সমস্যা হয়েছে');
    }
  };

  // ✅ নতুন ভেরিফিকেশন রিকোয়েস্ট ফাংশন
  const requestVerification = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', profile.id), {
        verificationStatus: 'pending'
      });
      toast.success('ভেরিফিকেশন রিকোয়েস্ট অ্যাডমিনের কাছে পাঠানো হয়েছে!');
    } catch (error) {
      toast.error('রিকোয়েস্ট পাঠাতে সমস্যা হয়েছে!');
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={32} /></div>;
  if (!profile) return <div className="p-10 text-center text-brand-charcoal dark:text-white">ইউজার পাওয়া যায়নি</div>;

  const isMe = user?.uid === profile.uid || user?.email === profile.email;
  
  const profilePhotos = posts.filter(p => p.media && p.media.length > 0).flatMap(p => p.media);
  const visitedDistricts = Array.isArray(profile?.visitedDistricts) ? profile.visitedDistricts : [];
  const progressPercent = Math.round((visitedDistricts.length / 64) * 100);

  return (
    <div className="max-w-3xl mx-auto p-4 pt-20 pb-24 space-y-4">
      
      {/* ✅ Main Profile Card */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden shadow-sm">
        
        {/* Cover Photo */}
        <div className="h-40 md:h-56 w-full relative bg-gradient-to-br from-brand-navy to-brand-green">
          <img 
            src={profile.cover || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800'} 
            className="w-full h-full object-cover opacity-90" 
            alt="cover"
            key={`cover-${profile.cover || 'default'}`}
            onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800'; }}
          />
        </div>
        
        <div className="px-5 pb-5 -mt-16 relative">
          <div className="flex flex-wrap items-end justify-between gap-3">
            
            {/* Avatar */}
            <div className="relative group">
              <img 
                src={profile.avatar || `https://ui-avatars.com/api/?name=${profile.name}&size=128&background=2E7D32&color=fff`} 
                className="w-28 h-28 rounded-full border-4 border-white dark:border-gray-900 object-cover shadow-lg" 
                alt="avatar"
                key={`avatar-${profile.avatar || 'default'}`}
                onError={(e) => { e.target.src = `https://ui-avatars.com/api/?name=${profile.name}&background=2E7D32&color=fff`; }}
              />
              {isMe && (
                <div 
                  onClick={() => navigate('/profile/edit')}
                  className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer border-4 border-white dark:border-gray-900"
                >
                  <Camera className="text-white" size={32} />
                </div>
              )}
              {profile.verified && (
                <div className="absolute bottom-1 right-1 bg-white dark:bg-gray-900 rounded-full p-1">
                  <CheckCircle2 size={20} className="text-brand-blue fill-brand-blue" />
                </div>
              )}
            </div>
            
            {/* Actions */}
            <div className="flex gap-2 mb-2 flex-wrap">
              {isMe ? (
                <>
                  <button onClick={handleShareProfile} className="bg-white/80 backdrop-blur-sm border border-gray-300 text-gray-700 hover:bg-gray-100 p-2.5 rounded-xl transition shadow-sm" title="Share Profile">
                    <Share2 size={18} />
                  </button>

                  {/* ✅ Verification Button Logic */}
                  {!profile.verified && profile.verificationStatus !== 'pending' && (
                    <button onClick={requestVerification} className="bg-blue-600 text-white text-sm py-2.5 px-4 rounded-xl font-semibold hover:bg-blue-700 transition shadow-sm flex items-center gap-1.5">
                      <ShieldCheck size={16} /> Get Verified
                    </button>
                  )}
                  {profile.verificationStatus === 'pending' && (
                    <button disabled className="bg-gray-200 text-gray-500 text-sm py-2.5 px-4 rounded-xl font-semibold border border-gray-300 flex items-center gap-1.5 cursor-not-allowed">
                      <Clock size={16} /> Pending
                    </button>
                  )}

                  <Link to="/profile/edit" className="bg-brand-green text-white text-sm py-2.5 px-5 rounded-xl font-semibold hover:bg-green-800 transition shadow-sm">
                    এডিট প্রোফাইল
                  </Link>
                </>
              ) : (
                <>
                  <button onClick={handleShareProfile} className="bg-white/80 backdrop-blur-sm border border-gray-300 text-gray-700 hover:bg-gray-100 p-2.5 rounded-xl transition shadow-sm" title="Share Profile">
                    <Share2 size={18} />
                  </button>
                  {friendStatus === 'friends' ? (
                    <button className="bg-green-100 text-green-700 text-sm py-2.5 px-4 rounded-xl flex items-center gap-1.5 border border-green-300 font-semibold">
                      <UserCheck size={16} /> Friends
                    </button>
                  ) : friendStatus === 'pending' ? (
                    <button disabled className="bg-gray-100 text-gray-500 text-sm py-2.5 px-4 rounded-xl flex items-center gap-1.5 border border-gray-300 font-semibold">
                      <Clock size={16} /> Request Sent
                    </button>
                  ) : (
                    <button onClick={sendFriendRequest} className="bg-brand-green text-white text-sm py-2.5 px-4 rounded-xl flex items-center gap-1.5 shadow-sm hover:bg-green-800 transition font-semibold">
                      <UserPlus size={16} /> Add Friend
                    </button>
                  )}
                  <button onClick={() => navigate(`/messages/${profile.uid}`)} className="bg-white/80 backdrop-blur-sm border border-gray-300 text-gray-700 hover:bg-gray-100 text-sm py-2.5 px-4 flex items-center gap-1.5 transition shadow-sm rounded-xl font-semibold">
                    <MessageCircle size={14} /> Message
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-3">
            <h1 className="text-2xl font-bold flex items-center gap-1.5 text-brand-charcoal dark:text-white">
              {profile.name} 
              {profile.verified && <span className="text-brand-blue text-base">✔</span>}
            </h1>
            <p className="text-sm text-brand-stone">@{profile.username || 'user'}</p>
            {profile.bio && <p className="text-sm mt-3 leading-relaxed text-brand-charcoal dark:text-gray-300">{profile.bio}</p>}

            {/* Travel Info Badges */}
            <div className="flex flex-wrap gap-2 mt-3">
              {profile.bloodGroup && <span className="text-xs bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1"><Droplet size={12}/> {profile.bloodGroup}</span>}
              {profile.travelStyle && <span className="text-xs bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1"><Plane size={12}/> {profile.travelStyle}</span>}
              {profile.languages && <span className="text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1"><Languages size={12}/> {profile.languages}</span>}
              {profile.currency && <span className="text-xs bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1"><Wallet size={12}/> {profile.currency}</span>}
            </div>

            {/* Social Links */}
            {(profile.socialFb || profile.socialInsta || profile.socialYt) && (
              <div className="flex gap-2 mt-3">
                {profile.socialFb && <a href={profile.socialFb.startsWith('http') ? profile.socialFb : `https://${profile.socialFb}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 bg-blue-50 dark:bg-blue-900/20 p-2 rounded-full hover:bg-blue-100 transition" title="Facebook"><Globe size={16}/></a>}
                {profile.socialInsta && <a href={profile.socialInsta.startsWith('http') ? profile.socialInsta : `https://${profile.socialInsta}`} target="_blank" rel="noopener noreferrer" className="text-pink-600 bg-pink-50 dark:bg-pink-900/20 p-2 rounded-full hover:bg-pink-100 transition" title="Instagram"><Globe size={16}/></a>}
                {profile.socialYt && <a href={profile.socialYt.startsWith('http') ? profile.socialYt : `https://${profile.socialYt}`} target="_blank" rel="noopener noreferrer" className="text-red-600 bg-red-50 dark:bg-red-900/20 p-2 rounded-full hover:bg-red-100 transition" title="YouTube"><Globe size={16}/></a>}
              </div>
            )}

            <div className="flex flex-wrap gap-4 mt-3 text-xs text-brand-stone">
              {profile.location && <span className="flex items-center gap-1"><MapPin size={12} /> {profile.location}</span>}
              {profile.website && <a href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-brand-green hover:underline"><LinkIcon size={12} /> {profile.website}</a>}
              <span className="flex items-center gap-1"><Calendar size={12} /> যোগ দিয়েছেন {formatDate(profile.createdAt, 'MMM yyyy')}</span>
            </div>

            {/* Stats */}
            <div className="flex gap-6 mt-5 pt-5 border-t border-gray-100 dark:border-gray-800">
              <div className="text-center"><p className="font-bold text-lg text-brand-charcoal dark:text-white">{posts.length}</p><p className="text-xs text-brand-stone">Posts</p></div>
              <button onClick={() => openModal('followers')} className="text-center hover:text-brand-green transition">
                <p className="font-bold text-lg text-brand-charcoal dark:text-white">{profile.followersCount || 0}</p><p className="text-xs text-brand-stone">Followers</p>
              </button>
              <button onClick={() => openModal('following')} className="text-center hover:text-brand-green transition">
                <p className="font-bold text-lg text-brand-charcoal dark:text-white">{profile.followingCount || 0}</p><p className="text-xs text-brand-stone">Following</p>
              </button>
              <div className="text-center"><p className="font-bold text-lg text-brand-charcoal dark:text-white">{profile.tripCount || 0}</p><p className="text-xs text-brand-stone">Trips</p></div>
            </div>

            {/* 64 District Travel Progress Bar */}
            <div className="mt-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-3 border border-green-100 dark:border-green-800/30">
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-xs font-bold text-brand-green flex items-center gap-1">
                  <Trophy size={14} className="text-yellow-500"/> Bangladesh Explored
                </span>
                <span className="text-xs font-bold text-brand-green">{progressPercent}%</span>
              </div>
              <div className="h-2 bg-white dark:bg-gray-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-brand-green to-emerald-500 rounded-full transition-all duration-1000" style={{ width: `${progressPercent}%` }}></div>
              </div>
              <p className="text-[10px] text-brand-stone mt-1.5 text-right font-medium">
                {visitedDistricts.length} / 64 Districts Visited {visitedDistricts.length === 64 ? '🎉' : ''}
              </p>
            </div>

          </div>
        </div>
      </div>

      {/* ✅ Travel Stats & Visited Places */}
      <TravelStatsAndVisited userProfile={profile} />

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="flex border-b border-gray-200 dark:border-gray-800">
          <button onClick={() => setActiveTab('posts')} className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition ${activeTab === 'posts' ? 'text-brand-green border-b-2 border-brand-green bg-brand-green/5' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}><Grid size={16} /> Posts</button>
          <button onClick={() => setActiveTab('photos')} className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition ${activeTab === 'photos' ? 'text-brand-green border-b-2 border-brand-green bg-brand-green/5' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}><ImageIcon size={16} /> Photos</button>
          <button onClick={() => setActiveTab('about')} className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition ${activeTab === 'about' ? 'text-brand-green border-b-2 border-brand-green bg-brand-green/5' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}><User size={16} /> About</button>
        </div>

        <div className="p-4">
          {activeTab === 'posts' && (
            <div className="space-y-4">
              {posts.length > 0 ? posts.map((post) => <PostCard key={post.id} post={post} />) : (
                <div className="text-center text-brand-stone py-10">
                  <Grid size={40} className="mx-auto text-gray-300 mb-3"/>
                  <p>এখনো কোনো পোস্ট নেই</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'photos' && (
            <div>
              {profilePhotos.length > 0 ? (
                <div className="grid grid-cols-3 gap-1 md:gap-2">
                  {profilePhotos.map((img, idx) => (
                    <div key={idx} className="aspect-square bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden cursor-pointer hover:opacity-90 transition">
                      <img src={img} className="w-full h-full object-cover" alt={`Photo ${idx}`} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-brand-stone py-10">
                  <ImageIcon size={40} className="mx-auto text-gray-300 mb-3"/>
                  <p>কোনো ছবি নেই</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'about' && (
            <div className="space-y-5 text-sm text-brand-charcoal dark:text-gray-300">
              {profile.bio && (
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-white mb-2 text-base">Bio</h3>
                  <p className="leading-relaxed">{profile.bio}</p>
                </div>
              )}
              {(profile.bloodGroup || profile.travelStyle || profile.languages || profile.currency) && (
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-white mb-2 text-base">Travel Info</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {profile.bloodGroup && <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl"><p className="text-xs text-brand-stone mb-1 flex items-center gap-1"><Droplet size={12}/> Blood Group</p><p className="font-semibold text-brand-charcoal dark:text-white">{profile.bloodGroup}</p></div>}
                    {profile.travelStyle && <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl"><p className="text-xs text-brand-stone mb-1 flex items-center gap-1"><Plane size={12}/> Travel Style</p><p className="font-semibold text-brand-charcoal dark:text-white">{profile.travelStyle}</p></div>}
                    {profile.languages && <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl"><p className="text-xs text-brand-stone mb-1 flex items-center gap-1"><Languages size={12}/> Languages</p><p className="font-semibold text-brand-charcoal dark:text-white">{profile.languages}</p></div>}
                    {profile.currency && <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl"><p className="text-xs text-brand-stone mb-1 flex items-center gap-1"><Wallet size={12}/> Currency</p><p className="font-semibold text-brand-charcoal dark:text-white">{profile.currency}</p></div>}
                  </div>
                </div>
              )}
              {profile.interests?.length > 0 && (
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-white mb-2 text-base">Interests</h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.interests.map(i => <span key={i} className="text-xs bg-brand-green/10 text-brand-green px-3 py-1.5 rounded-full font-semibold">{i}</span>)}
                  </div>
                </div>
              )}
              <div>
                <h3 className="font-bold text-gray-800 dark:text-white mb-2 text-base">Contact & Info</h3>
                <ul className="space-y-2">
                  {profile.location && <li className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl"><MapPin size={16} className="text-brand-green"/> {profile.location}</li>}
                  {profile.website && <li className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl"><LinkIcon size={16} className="text-brand-blue"/> <a href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`} target="_blank" rel="noopener noreferrer" className="text-brand-green hover:underline truncate">{profile.website}</a></li>}
                  <li className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl"><Calendar size={16} className="text-brand-orange"/> যোগ দিয়েছেন {formatDate(profile.createdAt, 'MMMM yyyy')}</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Followers/Following Modal */}
      {modalType && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setModalType(null)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm overflow-hidden shadow-xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center p-4 border-b dark:border-gray-800">
              <h3 className="font-bold capitalize text-brand-charcoal dark:text-white">{modalType} ({modalUsers.length})</h3>
              <button onClick={() => setModalType(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full"><X size={18} /></button>
            </div>
            <div className="p-2 overflow-y-auto flex-1">
              {modalLoading ? (
                <div className="flex justify-center py-6"><Loader2 className="animate-spin text-brand-green" /></div>
              ) : modalUsers.length > 0 ? (
                modalUsers.map(u => (
                  <Link to={`/profile/${u.username || u.id}`} key={u.id} onClick={() => setModalType(null)} className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition">
                    <img src={u.avatar || `https://ui-avatars.com/api/?name=${u.name}`} className="w-10 h-10 rounded-full object-cover" />
                    <div>
                      <p className="font-semibold text-sm text-brand-charcoal dark:text-white">{u.name}</p>
                      <p className="text-xs text-brand-stone">@{u.username}</p>
                    </div>
                  </Link>
                ))
              ) : <p className="text-center text-sm text-brand-stone py-6">কোনো ইউজার নেই</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}