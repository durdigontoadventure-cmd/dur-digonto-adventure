import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, orderBy, limit, onSnapshot, getDocs, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { Trophy, Medal, Award, Star, Loader2, TrendingUp, MapPin, ArrowUp, AlertCircle, RefreshCw, Search } from 'lucide-react';
import { badges } from '../data/badges';
import toast from 'react-hot-toast';

// ✅ কম্পিটিশন র্যাঙ্কিং (Tie Handle করার জন্য)
const calculateRanks = (sortedUsers, filterBy) => {
  const rankedUsers = [];
  let currentRank = 1;
  let prevScore = null;

  sortedUsers.forEach((user, index) => {
    const score = user[filterBy] || 0;
    if (prevScore !== null && score < prevScore) {
      currentRank = index + 1;
    }
    rankedUsers.push({ ...user, rank: currentRank });
    prevScore = score;
  });

  return rankedUsers;
};

export default function Leaderboard() {
  const { user, profile } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterBy, setFilterBy] = useState('totalKm');
  const [search, setSearch] = useState('');
  
  // ✅ নিজের প্রকৃত র‍্যাঙ্ক (Top 30-এর বাইরে হলেও)
  const [myActualRank, setMyActualRank] = useState(null);

  // ✅ ডাটা লোড এবং র‍্যাঙ্কিং
  useEffect(() => {
    setLoading(true);
    setError(null);

    const q = query(collection(db, 'users'), orderBy(filterBy, 'desc'), limit(30));
    
    const unsub = onSnapshot(q, (snap) => {
      const fetchedUsers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const ranked = calculateRanks(fetchedUsers, filterBy);
      setUsers(ranked);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching leaderboard:", err);
      setError("লিডারবোর্ড লোড করতে সমস্যা হয়েছে।");
      setLoading(false);
    });
    
    return unsub;
  }, [filterBy]);

  // ✅ নিজের প্রকৃত র‍্যাঙ্ক বের করা (Top 30-এ না থাকলে)
  useEffect(() => {
    const fetchMyRank = async () => {
      if (!user || !profile || users.some(u => u.id === user.uid)) return;
      
      try {
        const myScore = profile[filterBy] || 0;
        // যারা আমার চেয়ে বেশি স্কোর করেছে তাদের সংখ্যা
        const q = query(collection(db, 'users'), where(filterBy, '>', myScore));
        const snap = await getDocs(q);
        setMyActualRank(snap.size + 1);
      } catch (err) {
        console.error("Error fetching my rank:", err);
      }
    };
    fetchMyRank();
  }, [user, profile, users, filterBy]);

  // ✅ ফিল্টার এবং সার্চ
  const filteredUsers = users.filter(u => 
    u.name?.toLowerCase().includes(search.toLowerCase()) || 
    u.username?.toLowerCase().includes(search.toLowerCase())
  );

  const topThree = filteredUsers.slice(0, 3);
  const restOfUsers = filteredUsers.slice(3);
  
  const myRankInList = users.findIndex(u => u.id === user?.uid) + 1;
  const myRank = myRankInList > 0 ? myRankInList : myActualRank;

  // ✅ Next Rank প্রোগ্রেস (ডাইনামিক)
  let nextRankInfo = null;
  if (myRankInList > 1) {
    const myData = users[myRankInList - 1];
    const nextUser = users[myRankInList - 2];
    if (myData && nextUser) {
      const myScore = myData[filterBy] || 0;
      const nextScore = nextUser[filterBy] || 0;
      const diff = nextScore - myScore;
      
      if (diff > 0) {
        // প্রোগ্রেস = (বর্তমান স্কোর / পরবর্তী র‍্যাঙ্কের স্কোর) * ১০০
        const progressPercent = Math.min(Math.round((myScore / nextScore) * 100), 100);
        nextRankInfo = {
          name: nextUser.name,
          diff: filterBy === 'totalKm' ? `${Math.round(diff)} km` : `${diff} trips`,
          rank: myRankInList - 1,
          progress: progressPercent
        };
      }
    }
  }

  // ✅ Badge Count Validation
  const unlockedBadgeIds = new Set(profile?.badges || []);
  const validUnlockedBadges = badges.filter(b => unlockedBadgeIds.has(b.id));
  const unlockedBadgesCount = validUnlockedBadges.length;

  // ✅ Avatar Fallback
  const getAvatar = (avatar, name) => {
    if (avatar) return avatar;
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'Traveler')}&background=16a34a&color=fff`;
  };

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6 pb-20 pt-24 font-sans min-h-screen bg-[#f7f8f7] dark:bg-brand-navy">
      
      {/* Header */}
      <div className="text-center">
        <div className="w-20 h-20 bg-yellow-100 dark:bg-yellow-900/30 rounded-full mx-auto flex items-center justify-center shadow-inner">
          <Trophy className="text-yellow-500" size={40} />
        </div>
        <h1 className="text-3xl font-extrabold mt-4 text-gray-800 dark:text-white">Leaderboard</h1>
        <p className="text-sm text-gray-500 mt-1">সেরা ট্রাভেলারদের তালিকা</p>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row justify-center gap-3">
        <div className="bg-gray-100 dark:bg-gray-800 p-1.5 rounded-xl flex gap-1 shadow-sm border border-gray-200 dark:border-gray-700">
          <button 
            onClick={() => setFilterBy('totalKm')} 
            className={`px-5 py-2 rounded-lg text-sm font-bold transition flex items-center gap-1.5 ${filterBy === 'totalKm' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
          >
            <MapPin size={16} /> সর্বোচ্চ কিমি
          </button>
          <button 
            onClick={() => setFilterBy('tripCount')} 
            className={`px-5 py-2 rounded-lg text-sm font-bold transition flex items-center gap-1.5 ${filterBy === 'tripCount' ? 'bg-white dark:bg-gray-700 shadow-sm text-brand-green' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
          >
            <TrendingUp size={16} /> সর্বোচ্চ ট্রিপ
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input 
            type="text" 
            placeholder="ট্রাভেলার খুঁজুন..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green/40 w-full sm:w-64"
          />
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="card p-6 text-center bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-2xl">
          <AlertCircle size={32} className="text-red-500 mx-auto mb-2" />
          <p className="text-red-600 dark:text-red-400 text-sm mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="btn-primary flex items-center gap-2 mx-auto px-4 py-2 text-sm">
            <RefreshCw size={16} /> আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={40} /></div>
      ) : (
        <>
          {/* Top 3 Podium */}
          {topThree.length > 0 && !search && (
            <div className="flex items-end justify-center gap-2 sm:gap-4 mt-8 mb-10 h-64">
              
              {/* 2nd Place */}
              {topThree[1] && (
                <Link to={`/profile/${topThree[1].username || topThree[1].id}`} className="flex flex-col items-center w-24 sm:w-28 group">
                  <div className="relative mb-2">
                    <img src={getAvatar(topThree[1].avatar, topThree[1].name)} className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-4 border-gray-300 group-hover:scale-105 transition shadow-md" alt="" />
                    <div className="absolute -bottom-3 bg-gray-300 text-gray-800 font-bold text-xs px-2 py-0.5 rounded-full shadow border-2 border-white dark:border-gray-900">#2</div>
                  </div>
                  <p className="font-bold text-sm text-gray-800 dark:text-white truncate w-full text-center">{topThree[1].name}</p>
                  <p className="text-xs text-gray-500 font-semibold">{filterBy === 'totalKm' ? `${Math.round(topThree[1].totalKm || 0)} km` : `${topThree[1].tripCount || 0} trips`}</p>
                  <div className="w-full h-24 bg-gray-200 dark:bg-gray-700 rounded-t-xl mt-2 flex items-center justify-center">
                    <Medal className="text-gray-400 opacity-50" size={24} />
                  </div>
                </Link>
              )}

              {/* 1st Place */}
              {topThree[0] && (
                <Link to={`/profile/${topThree[0].username || topThree[0].id}`} className="flex flex-col items-center w-28 sm:w-32 group">
                  <div className="relative mb-2">
                    <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-yellow-500 animate-bounce">
                      <Trophy size={24} className="drop-shadow-md" />
                    </div>
                    <img src={getAvatar(topThree[0].avatar, topThree[0].name)} className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-4 border-yellow-400 group-hover:scale-105 transition shadow-xl" alt="" />
                    <div className="absolute -bottom-3 bg-yellow-400 text-yellow-900 font-bold text-xs px-2 py-0.5 rounded-full shadow border-2 border-white dark:border-gray-900">#1</div>
                  </div>
                  <p className="font-bold text-sm text-gray-800 dark:text-white truncate w-full text-center">{topThree[0].name}</p>
                  <p className="text-xs text-yellow-600 dark:text-yellow-400 font-bold">{filterBy === 'totalKm' ? `${Math.round(topThree[0].totalKm || 0)} km` : `${topThree[0].tripCount || 0} trips`}</p>
                  <div className="w-full h-32 bg-yellow-100 dark:bg-yellow-900/30 rounded-t-xl mt-2 flex items-center justify-center border-t-4 border-yellow-400 shadow-inner">
                    <Trophy className="text-yellow-500 opacity-60" size={32} />
                  </div>
                </Link>
              )}

              {/* 3rd Place */}
              {topThree[2] && (
                <Link to={`/profile/${topThree[2].username || topThree[2].id}`} className="flex flex-col items-center w-24 sm:w-28 group">
                  <div className="relative mb-2">
                    <img src={getAvatar(topThree[2].avatar, topThree[2].name)} className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-4 border-orange-400 group-hover:scale-105 transition shadow-md" alt="" />
                    <div className="absolute -bottom-3 bg-orange-400 text-white font-bold text-xs px-2 py-0.5 rounded-full shadow border-2 border-white dark:border-gray-900">#3</div>
                  </div>
                  <p className="font-bold text-sm text-gray-800 dark:text-white truncate w-full text-center">{topThree[2].name}</p>
                  <p className="text-xs text-gray-500 font-semibold">{filterBy === 'totalKm' ? `${Math.round(topThree[2].totalKm || 0)} km` : `${topThree[2].tripCount || 0} trips`}</p>
                  <div className="w-full h-20 bg-orange-100 dark:bg-orange-900/30 rounded-t-xl mt-2 flex items-center justify-center border-t-4 border-orange-400">
                    <Award className="text-orange-500 opacity-50" size={24} />
                  </div>
                </Link>
              )}
            </div>
          )}

          {/* My Rank & Progress */}
          {user && myRank && !search && (
            <div className="bg-brand-green/10 border border-brand-green/30 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="bg-brand-green text-white w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl shadow-md">
                  #{myRank}
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">আপনার বর্তমান অবস্থান</p>
                  <p className="font-bold text-lg text-gray-800 dark:text-white">{profile?.name}</p>
                </div>
              </div>
              
              {nextRankInfo && (
                <div className="flex-1 sm:max-w-xs w-full">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-gray-500 flex items-center gap-1 font-semibold"><ArrowUp size={14} className="text-brand-green"/> Next Rank: #{nextRankInfo.rank}</span>
                    <span className="font-bold text-brand-green">{nextRankInfo.diff} বাকি</span>
                  </div>
                  <div className="h-2.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div className="h-full bg-brand-green rounded-full transition-all duration-500" style={{ width: `${nextRankInfo.progress}%` }}></div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Rest of the List */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden divide-y divide-gray-100 dark:divide-gray-800">
            {restOfUsers.length > 0 ? (
              restOfUsers.map((u) => {
                const isMe = u.id === user?.uid;
                return (
                  <Link 
                    to={`/profile/${u.username || u.id}`} 
                    key={u.id} 
                    className={`p-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition ${isMe ? 'bg-green-50/50 dark:bg-green-900/10' : ''}`}
                  >
                    <div className="w-6 flex justify-center text-gray-500 font-bold text-sm">{u.rank}</div>
                    <img src={getAvatar(u.avatar, u.name)} className="w-10 h-10 rounded-full object-cover border border-gray-200 dark:border-gray-700" alt="" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-gray-800 dark:text-white truncate flex items-center gap-2">
                        {u.name} {isMe && <span className="text-[10px] bg-brand-green text-white px-1.5 py-0.5 rounded">You</span>}
                      </p>
                      <p className="text-xs text-gray-500">@{u.username || 'user'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-brand-green text-sm">
                        {filterBy === 'totalKm' ? `${Math.round(u.totalKm || 0)} km` : `${u.tripCount || 0} trips`}
                      </p>
                    </div>
                  </Link>
                );
              })
            ) : (
              <div className="p-10 text-center text-gray-500">No other explorers found.</div>
            )}
          </div>
        </>
      )}

      {/* Badges Section */}
      <div className="mt-10 bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
        <div className="flex justify-between items-center mb-4 border-b pb-3 dark:border-gray-800">
          <h2 className="font-bold text-lg text-gray-800 dark:text-white">Achievements</h2>
          <span className="text-xs font-semibold text-brand-green bg-brand-green/10 px-3 py-1 rounded-full">
            আনলক করা হয়েছে {unlockedBadgesCount} / {badges.length}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {badges.map(b => {
            const isUnlocked = unlockedBadgeIds.has(b.id);
            return (
              <div key={b.id} className={`p-4 rounded-xl text-center transition border ${isUnlocked ? 'bg-white dark:bg-gray-800 border-yellow-200 dark:border-yellow-900/30 shadow-sm' : 'bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 opacity-60 grayscale'}`}>
                <div className="text-4xl mb-2">{b.icon}</div>
                <p className="text-xs font-bold text-gray-800 dark:text-white truncate">{b.name}</p>
                <p className="text-[10px] text-gray-500 mt-1 line-clamp-2">{b.desc}</p>
                <div className={`mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${isUnlocked ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                  {isUnlocked ? 'Unlocked' : 'Locked'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}