import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import {
  doc, onSnapshot, collection, query, where, getDocs, addDoc, serverTimestamp
} from 'firebase/firestore';
import toast from 'react-hot-toast';
import {
  Sparkles, Trophy, Flame, Camera, Calculator, Wallet, CheckCircle2,
  Gift, MapPin, BookOpen, Users, Target, Star, TrendingUp,
  ChevronRight, Lock, Award, Route, Clock, Loader2, Crown, Heart,
  Compass, Calendar, Hotel, AlertTriangle, Construction, Droplets,
  Car, X, PlusCircle
} from 'lucide-react';

// ✅ লেভেল হিসাব (প্রতি ৫০০ XP = ১ লেভেল)
const XP_PER_LEVEL = 500;

// ✅ ব্যাজ তালিকা
const BADGES = [
  { id: 'explorer', name: 'Explorer', icon: '🥉', threshold: 10, type: 'districts', desc: '১০টি জেলা ভিজিট করুন' },
  { id: 'adventurer', name: 'Adventurer', icon: '🥈', threshold: 25, type: 'districts', desc: '২৫টি জেলা ভিজিট করুন' },
  { id: 'voyager', name: 'Voyager', icon: '🥇', threshold: 40, type: 'districts', desc: '৪০টি জেলা ভিজিট করুন' },
  { id: 'legend', name: 'Legend', icon: '🏆', threshold: 64, type: 'districts', desc: '৬৪টি জেলা ভিজিট করুন' },
  { id: 'streak7', name: '7-Day Streak', icon: '🔥', threshold: 7, type: 'streak', desc: '৭ দিন একটানা অ্যাক্টিভ থাকুন' },
  { id: 'streak30', name: '30-Day Streak', icon: '⚡', threshold: 30, type: 'streak', desc: '৩০ দিন একটানা অ্যাক্টিভ থাকুন' },
  { id: 'trips5', name: 'Trip Starter', icon: '🚀', threshold: 5, type: 'trips', desc: '৫টি ট্রিপ সম্পন্ন করুন' },
  { id: 'trips20', name: 'Trip Master', icon: '✈️', threshold: 20, type: 'trips', desc: '২০টি ট্রিপ সম্পন্ন করুন' },
];

// ✅ রোড অ্যালার্টের ধরন
const ALERT_TYPES = [
  { id: 'accident', label: 'দুর্ঘটনা', icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20' },
  { id: 'jam', label: 'যানজট', icon: Car, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20' },
  { id: 'flood', label: 'বন্যা/পানি', icon: Droplets, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
  { id: 'construction', label: 'নির্মাণকাজ', icon: Construction, color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
];

export default function SpecialHub() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [liveProfile, setLiveProfile] = useState(profile || {});
  const [challengeStats, setChallengeStats] = useState({ entries: 0, completed: 0 });
  const [tripsCount, setTripsCount] = useState(0);
  const [activeAlerts, setActiveAlerts] = useState([]);

  // ✅ রোড অ্যালার্ট মোডাল স্টেট
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [alertType, setAlertType] = useState('accident');
  const [alertLocation, setAlertLocation] = useState('');
  const [alertDesc, setAlertDesc] = useState('');
  const [submittingAlert, setSubmittingAlert] = useState(false);

  // ✅ প্রোফাইলের রিয়েল-টাইম ডেটা
  useEffect(() => {
    if (!user) { setLoading(false); return; }

    const unsub = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) setLiveProfile(snap.data());
      setLoading(false);
    }, (err) => {
      console.warn('Profile snapshot error:', err.message);
      setLoading(false);
    });

    return () => unsub();
  }, [user]);

  // ✅ চ্যালেঞ্জ, ট্রিপ ও রোড অ্যালার্ট লোড
  useEffect(() => {
    if (!user) return;

    const loadCounts = async () => {
      // Photo Challenge এন্ট্রি
      try {
        const q = query(collection(db, 'photoChallenges'), where('userId', '==', user.uid));
        const snap = await getDocs(q);
        const entries = snap.size;
        const completed = snap.docs.filter(d => d.data().status === 'completed').length;
        setChallengeStats({ entries, completed });
      } catch {}

      // ট্রিপ সংখ্যা
      try {
        for (const coll of ['trackingSessions', 'journeys', 'trips']) {
          const q = query(collection(db, coll), where('userId', '==', user.uid));
          const snap = await getDocs(q);
          if (snap.size > 0) { setTripsCount(snap.size); break; }
        }
      } catch {}
    };

    loadCounts();

    // ✅ রিয়েল-টাইম রোড অ্যালার্ট শোনা
    try {
      const alertsQuery = query(collection(db, 'roadAlerts'), where('status', '==', 'active'));
      const unsubAlerts = onSnapshot(alertsQuery, (snap) => {
        setActiveAlerts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      }, (err) => console.warn('Alerts load error:', err.message));

      return () => unsubAlerts();
    } catch {}
  }, [user]);

  // ✅ রোড অ্যালার্ট জমা দেওয়া
  const handleSubmitAlert = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('লগইন করুন');
    if (!alertLocation.trim()) return toast.error('রোড/स्थানের নাম লিখুন');

    setSubmittingAlert(true);
    try {
      await addDoc(collection(db, 'roadAlerts'), {
        userId: user.uid,
        userName: profile?.name || 'Traveler',
        type: alertType,
        location: alertLocation.trim(),
        description: alertDesc.trim(),
        status: 'active',
        createdAt: serverTimestamp(),
      });
      toast.success('রোড অ্যালার্ট সফলভাবে রিপোর্ট হয়েছে! 🚨');
      setShowAlertModal(false);
      setAlertType('accident');
      setAlertLocation('');
      setAlertDesc('');
    } catch (err) {
      console.error(err);
      toast.error('রিপোর্ট করতে সমস্যা হয়েছে');
    } finally {
      setSubmittingAlert(false);
    }
  };

  // ✅ পরিসংখ্যান হিসাব
  const stats = useMemo(() => {
    const visited = Array.isArray(liveProfile?.visitedDistricts) ? liveProfile.visitedDistricts : [];
    const points = liveProfile?.checkInPoints || 0;
    const streak = liveProfile?.streak || 0;
    const trips = liveProfile?.tripCount || tripsCount || 0;
    const xp = points + visited.length * 50 + trips * 100 + challengeStats.entries * 25;
    const level = Math.floor(xp / XP_PER_LEVEL) + 1;
    const xpInLevel = xp % XP_PER_LEVEL;
    const xpProgress = Math.round((xpInLevel / XP_PER_LEVEL) * 100);

    const earned = BADGES.filter(b => {
      if (b.type === 'districts') return visited.length >= b.threshold;
      if (b.type === 'streak') return streak >= b.threshold;
      if (b.type === 'trips') return trips >= b.threshold;
      return false;
    });

    return {
      visitedCount: visited.length,
      points, streak, trips, xp, level, xpInLevel, xpProgress,
      earnedBadges: earned,
      totalBadges: BADGES.length,
      challengeEntries: challengeStats.entries,
    };
  }, [liveProfile, tripsCount, challengeStats]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy flex items-center justify-center">
        <Loader2 className="animate-spin text-brand-green" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pt-20 pb-24">
      <div className="max-w-6xl mx-auto px-4">

        {/* ✅ হিরো সেকশন */}
        <div className="bg-gradient-to-br from-brand-green via-green-600 to-emerald-700 rounded-3xl p-6 md:p-8 text-white shadow-xl mb-8 relative overflow-hidden">
          <div className="absolute -right-8 -top-8 opacity-10">
            <Sparkles size={200} />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={24} className="text-yellow-300" />
              <span className="text-sm font-bold text-green-100 uppercase tracking-wider">Special Features</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold mb-2">বিশেষ ফিচারসমূহ</h1>
            <p className="text-green-100 max-w-lg mb-6">
              চ্যালেঞ্জ, রিওয়ার্ড, টুলস আর এক্সক্লুসিভ কনটেন্ট — আপনার ভ্রমণকে আরও বিশেষ করুন।
            </p>

            {/* লেভেল ও XP */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 max-w-md border border-white/20">
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <Crown size={20} className="text-yellow-300" />
                  <span className="font-bold">লেভেল {stats.level}</span>
                </div>
                <span className="text-sm font-bold text-yellow-300">{stats.xp} XP</span>
              </div>
              <div className="h-2.5 bg-black/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-yellow-400 rounded-full transition-all duration-1000"
                  style={{ width: `${stats.xpProgress}%` }}
                />
              </div>
              <p className="text-xs text-green-100 mt-1.5">
                পরবর্তী লেভেলে যেতে আরও {XP_PER_LEVEL - stats.xpInLevel} XP প্রয়োজন
              </p>
            </div>
          </div>
        </div>

        {/* ✅ দ্রুত পরিসংখ্যান */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <QuickStat icon={MapPin} label="ভিজিটেড জেলা" value={`${stats.visitedCount}/64`} color="bg-blue-500" />
          <QuickStat icon={Flame} label="চেক-ইন স্ট্রিক" value={`${stats.streak} দিন`} color="bg-orange-500" />
          <QuickStat icon={Award} label="অর্জিত ব্যাজ" value={`${stats.earnedBadges.length}/${stats.totalBadges}`} color="bg-purple-500" />
          <QuickStat icon={Trophy} label="মোট ট্রিপ" value={stats.trips} color="bg-brand-green" />
        </div>

        {/* ✅ সেকশন ১: গেমিফিকেশন ও চ্যালেঞ্জ */}
        <Section title="গেমিফিকেশন ও চ্যালেঞ্জ" icon={Target} subtitle="প্রতিদিন নতুন কিছু করুন, রিওয়ার্ড জিতুন">
          <FeatureCard
            icon={Camera}
            title="Photo Challenge"
            desc="ছবি তুলে চ্যালেঞ্জে অংশ নিন এবং XP জিতুন"
            badge={stats.challengeEntries > 0 ? `${stats.challengeEntries} এন্ট্রি` : 'নতুন'}
            color="from-pink-500 to-rose-500"
            onClick={() => navigate('/challenge')}
          />
          <FeatureCard
            icon={Flame}
            title="Daily Streak"
            desc="প্রতিদিন চেক-ইন করে স্ট্রিক ধরে রাখুন"
            badge={stats.streak > 0 ? `${stats.streak} দিন 🔥` : 'শুরু করুন'}
            color="from-orange-500 to-red-500"
            onClick={() => navigate('/')}
          />
          <FeatureCard
            icon={Calendar}
            title="Monthly Challenges"
            desc="এই মাসের চ্যালেঞ্জগুলো সম্পন্ন করুন"
            badge="চলমান"
            color="from-indigo-500 to-purple-500"
            onClick={() => navigate('/challenge')}
          />
        </Section>

        {/* ✅ নতুন সেকশন: রোড অ্যালার্ট (Road Alert) */}
        <Section title="রোড অ্যালার্ট ও নিরাপত্তা" icon={AlertTriangle} subtitle="রাস্তার অবস্থা জানুন, নিরাপদে ভ্রমণ করুন">
          {/* লাইভ অ্যালার্ট স্ট্যাটাস কার্ড */}
          <FeatureCard
            icon={AlertTriangle}
            title="Live Road Alerts"
            desc="দুর্ঘটনা, বন্যা, যানজট বা রাস্তা বন্ধের লাইভ আপডেট দেখুন"
            badge={activeAlerts.length > 0 ? `${activeAlerts.length} অ্যাক্টিভ` : 'কোনো অ্যালার্ট নেই'}
            color="from-red-500 to-rose-600"
            onClick={() => navigate('/tracking')}
          />

          {/* দ্রুত রিপোর্ট কার্ড */}
          <FeatureCard
            icon={PlusCircle}
            title="Report Road Issue"
            desc="রাস্তার সমস্যা বা বিপদের তথ্য দিয়ে অন্য ভ্রমণকারীদের সতর্ক করুন"
            badge="রিপোর্ট করুন"
            color="from-orange-500 to-amber-500"
            onClick={() => {
              if (!user) return toast.error('রিপোর্ট করতে লগইন করুন');
              setShowAlertModal(true);
            }}
          />

          {/* SOS ইমার্জেন্সি কার্ড */}
          <FeatureCard
            icon={Heart}
            title="Emergency Contacts"
            desc="বিপদের সময় জরুরি নম্বর ও কন্টাক্ট এক জায়গায়"
            badge="SOS"
            color="from-purple-500 to-indigo-500"
            onClick={() => navigate('/settings/emergency')}
          />
        </Section>

        {/* ✅ সেকশন ২: রিওয়ার্ড ও অ্যাচিভমেন্ট */}
        <Section title="রিওয়ার্ড ও অ্যাচিভমেন্ট" icon={Trophy} subtitle="আপনার অর্জনগুলো দেখুন">
          <div className="col-span-full bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800 mb-4">
            <h3 className="font-bold text-brand-charcoal dark:text-white mb-4 flex items-center gap-2">
              <Award size={18} className="text-purple-500" /> ব্যাজ সংগ্রহ
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {BADGES.map((badge) => {
                const isEarned = stats.earnedBadges.some(b => b.id === badge.id);
                return (
                  <div
                    key={badge.id}
                    className={`relative rounded-xl p-3 border transition ${
                      isEarned
                        ? 'bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border-yellow-300 dark:border-yellow-700'
                        : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 opacity-60'
                    }`}
                  >
                    {!isEarned && <Lock size={14} className="absolute top-2 right-2 text-gray-400" />}
                    <div className="text-3xl mb-1">{badge.icon}</div>
                    <p className="font-bold text-sm text-brand-charcoal dark:text-white">{badge.name}</p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 leading-tight">{badge.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <FeatureCard
            icon={TrendingUp}
            title="Leaderboard"
            desc="শীর্ষ এক্সপ্লোরারদের সাথে তুলনা করুন"
            badge="View All"
            color="from-yellow-500 to-amber-500"
            onClick={() => navigate('/leaderboard')}
          />
          <FeatureCard
            icon={Heart}
            title="Saved Items"
            desc="আপনার সেভ করা সবকিছু এক জায়গায়"
            badge={`${stats.visitedCount} জেলা`}
            color="from-red-500 to-pink-500"
            onClick={() => navigate('/saved')}
          />
          <FeatureCard
            icon={Route}
            title="Travel Stats"
            desc="আপনার ভ্রমণের ইতিহাস ও পরিসংখ্যান"
            badge={`${stats.trips} ট্রিপ`}
            color="from-teal-500 to-cyan-500"
            onClick={() => navigate('/tracking/history')}
          />
        </Section>

        {/* ✅ সেকশন ৩: ট্রাভেল টুলস */}
        <Section title="ট্রাভেল টুলস" icon={Calculator} subtitle="ভ্রমণ পরিকল্পনা সহজ করুন">
          <FeatureCard
            icon={Calculator}
            title="Expense Splitter"
            desc="বন্ধুদের সাথে খরচ ভাগ করুন সহজে"
            badge="ফ্রি"
            color="from-blue-500 to-indigo-500"
            onClick={() => navigate('/splitter')}
          />
          <FeatureCard
            icon={Wallet}
            title="Trip Cost Planner"
            desc="আপনার ভ্রমণের বাজেট হিসাব করুন"
            badge="প্ল্যানার"
            color="from-emerald-500 to-green-600"
            onClick={() => navigate('/trip-cost')}
          />
          <FeatureCard
            icon={CheckCircle2}
            title="Packing Checklist"
            desc="ভ্রমণের আগে কী কী লাগবে দেখে নিন"
            badge="প্রস্তুতি"
            color="from-violet-500 to-purple-500"
            onClick={() => navigate('/journal')}
          />
        </Section>

        {/* ✅ সেকশন ৪: এক্সক্লুসিভ কনটেন্ট */}
        <Section title="এক্সক্লুসিভ কনটেন্ট" icon={Gift} subtitle="শুধু আপনার জন্য বিশেষ কিছু">
          <FeatureCard
            icon={Gift}
            title="Special Offers"
            desc="হোটেল ও ট্যুরে বিশেষ ছাড়"
            badge="২০% ছাড়"
            color="from-orange-500 to-red-500"
            onClick={() => navigate('/hotels')}
          />
          <FeatureCard
            icon={Compass}
            title="Hidden Gems"
            desc="কম পরিচিত কিন্তু সুন্দর স্থানগুলো আবিষ্কার করুন"
            badge="নতুন"
            color="from-green-500 to-emerald-600"
            onClick={() => navigate('/places')}
          />
          <FeatureCard
            icon={BookOpen}
            title="Local Stories"
            desc="স্থানীয় কিংবদন্তি ও ইতিহাসের গল্প পড়ুন"
            badge="পড়ুন"
            color="from-amber-500 to-yellow-500"
            onClick={() => navigate('/blog')}
          />
        </Section>

        {/* ✅ সেকশন ৫: সোশ্যাল ও কমিউনিটি */}
        <Section title="সোশ্যাল ও কমিউনিটি" icon={Users} subtitle="অন্য ভ্রমণকারীদের সাথে যুক্ত হন">
          <FeatureCard
            icon={Users}
            title="Travel Buddies"
            desc="একই গন্তব্যে যাওয়া ভ্রমণসঙ্গী খুঁজুন"
            badge="ম্যাচিং"
            color="from-cyan-500 to-blue-500"
            onClick={() => navigate('/groups')}
          />
          <FeatureCard
            icon={Star}
            title="Group Challenges"
            desc="গ্রুপ মিলে চ্যালেঞ্জ সম্পন্ন করুন"
            badge="টিম"
            color="from-fuchsia-500 to-pink-500"
            onClick={() => navigate('/groups')}
          />
          <FeatureCard
            icon={Hotel}
            title="Events & Meetups"
            desc="আসন্ন ভ্রমণ ইভেন্টে যোগ দিন"
            badge="ইভেন্ট"
            color="from-rose-500 to-red-500"
            onClick={() => navigate('/events')}
          />
        </Section>

      </div>

      {/* ✅ রোড অ্যালার্ট রিপোর্ট মোডাল */}
      {showAlertModal && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden my-8">
            <div className="flex justify-between items-center p-5 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-lg font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
                <AlertTriangle size={20} className="text-red-500" /> রোড অ্যালার্ট রিপোর্ট
              </h2>
              <button onClick={() => setShowAlertModal(false)} className="text-gray-400 hover:text-red-500">
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmitAlert} className="p-5 space-y-4">
              {/* অ্যালার্টের ধরন */}
              <div>
                <label className="text-xs font-bold text-gray-500 mb-2 block">সমস্যার ধরন</label>
                <div className="grid grid-cols-2 gap-2">
                  {ALERT_TYPES.map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setAlertType(type.id)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-bold transition ${
                        alertType === type.id
                          ? 'border-brand-green bg-brand-green/10 text-brand-green'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      <type.icon size={16} className={type.color} /> {type.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* লোকেশন */}
              <div>
                <label className="text-xs font-bold text-gray-500 mb-1 block">রোড / স্থানের নাম *</label>
                <input
                  value={alertLocation}
                  onChange={(e) => setAlertLocation(e.target.value)}
                  placeholder="যেমন: ঢাকা-চট্টগ্রাম হাইওয়ে, সীতাকুণ্ড..."
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm outline-none focus:border-brand-green dark:text-white"
                />
              </div>

              {/* বিবরণ */}
              <div>
                <label className="text-xs font-bold text-gray-500 mb-1 block">বিস্তারিত (ঐচ্ছিক)</label>
                <textarea
                  value={alertDesc}
                  onChange={(e) => setAlertDesc(e.target.value)}
                  placeholder="কী ঘটেছে বিস্তারিত লিখুন..."
                  rows={3}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm outline-none focus:border-brand-green dark:text-white resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingAlert}
                className="w-full bg-red-500 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-600 transition disabled:opacity-50"
              >
                {submittingAlert ? (
                  <>
                    <Loader2 className="animate-spin" size={18} /> রিপোর্ট হচ্ছে...
                  </>
                ) : (
                  <>
                    <AlertTriangle size={18} /> অ্যালার্ট জমা দিন
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

/* ================== ছোট কম্পোনেন্ট ================== */

function QuickStat({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800">
      <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}>
        <Icon size={20} className="text-white" />
      </div>
      <p className="text-2xl font-extrabold text-brand-charcoal dark:text-white leading-none">{value}</p>
      <p className="text-xs text-brand-stone mt-1">{label}</p>
    </div>
  );
}

function Section({ title, icon: Icon, subtitle, children }) {
  return (
    <div className="mb-10">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-brand-green/10 text-brand-green flex items-center justify-center">
          <Icon size={20} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal dark:text-white">{title}</h2>
          {subtitle && <p className="text-xs text-brand-stone">{subtitle}</p>}
        </div>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {children}
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc, badge, color, onClick }) {
  return (
    <button
      onClick={onClick}
      className="group relative bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800 text-left hover:shadow-lg hover:-translate-y-1 hover:border-brand-green/40 transition-all overflow-hidden"
    >
      <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full bg-gradient-to-br ${color} opacity-10 group-hover:opacity-20 transition`} />
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shadow-md`}>
            <Icon size={24} className="text-white" />
          </div>
          {badge && (
            <span className="text-[10px] font-bold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full">
              {badge}
            </span>
          )}
        </div>
        <h3 className="font-bold text-brand-charcoal dark:text-white mb-1">{title}</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{desc}</p>
        <div className="flex items-center gap-1 mt-3 text-brand-green text-xs font-bold">
          খুলুন <ChevronRight size={14} className="group-hover:translate-x-1 transition" />
        </div>
      </div>
    </button>
  );
}