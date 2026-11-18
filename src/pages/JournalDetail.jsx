import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { 
  ArrowLeft, MapPin, Calendar, Navigation, Loader2, Printer, 
  Share2, Compass, Bus, Utensils, Bed, Ticket, Wallet, Star
} from 'lucide-react';
import { formatDate } from '../lib/dateUtils';
import toast from 'react-hot-toast';

export default function JournalDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [journal, setJournal] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJournal = async () => {
      const snap = await getDoc(doc(db, 'journals', id));
      if (snap.exists()) setJournal({ id: snap.id, ...snap.data() });
      setLoading(false);
    };
    fetchJournal();
  }, [id]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={32} /></div>;
  if (!journal) return <div className="p-10 text-center">জার্নাল খুঁজে পাওয়া যায়নি</div>;

  const expenses = [
    { label: 'যাতায়াত', value: Number(journal.transportCost) || 0, icon: Bus, color: 'bg-blue-500' },
    { label: 'হোটেল', value: Number(journal.hotelCost) || 0, icon: Bed, color: 'bg-purple-500' },
    { label: 'খাবার', value: Number(journal.foodCost) || 0, icon: Utensils, color: 'bg-orange-500' },
    { label: 'টিকিট', value: Number(journal.ticketCost) || 0, icon: Ticket, color: 'bg-green-500' },
    { label: 'অন্যান্য', value: Number(journal.otherCost) || 0, icon: Wallet, color: 'bg-gray-500' },
  ];

  const totalCost = expenses.reduce((sum, item) => sum + item.value, 0);

  const openMap = () => {
    const dest = journal.routeTo || journal.place;
    const origin = journal.routeFrom;
    const url = "https://www.google.com/maps/dir/" + (origin ? encodeURIComponent(origin) + "/" : "") + encodeURIComponent(dest);
    window.open(url, "_blank");
  };

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: journal.title, text: journal.story, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url);
      toast.success('লিংক কপি হয়েছে!');
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-6 pb-24 pt-20">
      <div className="flex justify-between items-center">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-brand-stone hover:text-brand-green">
          <ArrowLeft size={16} /> ফিরে যান
        </button>
        <div className="flex gap-2">
          <button onClick={handleShare} className="btn-outline p-2 rounded-lg"><Share2 size={16} /></button>
          <button onClick={() => window.print()} className="btn-outline p-2 rounded-lg"><Printer size={16} /></button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-sm border dark:border-gray-800">
        {journal.cover && (
          <div className="relative">
            <img src={journal.cover} className="w-full h-64 md:h-80 object-cover" alt="Cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <h1 className="text-3xl font-bold mb-1">{journal.title}</h1>
              <div className="flex gap-4 text-sm opacity-90">
                <span className="flex items-center gap-1"><MapPin size={14} /> {journal.place}</span>
                <span className="flex items-center gap-1"><Calendar size={14} /> {formatDate(journal.startDate)}</span>
              </div>
            </div>
          </div>
        )}
        
        <div className="p-6">
          {/* Story */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-brand-charcoal dark:text-white mb-3 flex items-center gap-2">
              <Compass className="text-brand-green" size={20} /> ভ্রমণের গল্প
            </h2>
            <p className="text-gray-600 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">{journal.story}</p>
          </div>

          {journal.highlights && (
            <div className="mb-8 bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-xl border border-yellow-100 dark:border-yellow-800/30">
              <h2 className="text-lg font-bold text-yellow-700 dark:text-yellow-500 mb-2 flex items-center gap-2">
                <Star size={18} className="fill-yellow-500" /> সেরা মুহূর্ত
              </h2>
              <p className="text-gray-700 dark:text-gray-300">{journal.highlights}</p>
            </div>
          )}

          {/* ✅ Route & Map */}
          <div className="mb-8 p-5 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border dark:border-gray-800">
            <h2 className="text-lg font-bold text-brand-charcoal dark:text-white mb-4 flex items-center gap-2">
              <Navigation className="text-brand-blue" size={20} /> Route & Travel
            </h2>
            <div className="flex items-center justify-between mb-4">
              <div className="text-center flex-1">
                <p className="text-xs text-gray-500">শুরু</p>
                <p className="font-bold text-brand-charcoal dark:text-white">{journal.routeFrom || 'N/A'}</p>
              </div>
              <div className="flex-1 flex justify-center">
                <div className="w-full h-0.5 bg-gray-300 dark:bg-gray-600 relative">
                  <div className="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 bg-white dark:bg-gray-900 p-1 rounded-full border-2 border-gray-300 dark:border-gray-600">
                    <Bus size={12} className="text-gray-500" />
                  </div>
                </div>
              </div>
              <div className="text-center flex-1">
                <p className="text-xs text-gray-500">গন্তব্য</p>
                <p className="font-bold text-brand-charcoal dark:text-white">{journal.routeTo || journal.place}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 dark:text-gray-300 mb-4">
              <p>পরিবহন: <span className="font-semibold">{journal.transport}</span></p>
              <p>দূরত্ব: <span className="font-semibold">{journal.distance || 0} কিমি</span></p>
            </div>
            <button onClick={openMap} className="btn-outline w-full flex items-center justify-center gap-2 text-sm">
              <Navigation size={14} /> Google Maps-এ দেখো
            </button>
          </div>

          {/* ✅ Expense Breakdown (Progress Bars) */}
          <div className="mb-8">
            <div className="flex justify-between items-end mb-4">
              <h2 className="text-lg font-bold text-brand-charcoal dark:text-white flex items-center gap-2">
                <Wallet className="text-brand-green" size={20} /> খরচের হিসাব
              </h2>
              <p className="text-xl font-extrabold text-brand-green">৳ {totalCost}</p>
            </div>
            <div className="space-y-3">
              {expenses.map((exp, i) => {
                if (exp.value === 0) return null;
                const percentage = totalCost > 0 ? (exp.value / totalCost) * 100 : 0;
                return (
                  <div key={i}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="flex items-center gap-1 text-gray-600 dark:text-gray-300"><exp.icon size={12}/> {exp.label}</span>
                      <span className="font-semibold">৳ {exp.value}</span>
                    </div>
                    <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div className={`h-full ${exp.color} rounded-full`} style={{ width: `${percentage}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ✅ Visual Timeline (Day-by-Day) */}
          {journal.days?.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-bold text-brand-charcoal dark:text-white mb-6 flex items-center gap-2">
                <Calendar className="text-brand-orange" size={20} /> Day-by-Day Diary
              </h2>
              <div className="relative border-l-2 border-brand-green/30 ml-3 space-y-8">
                {journal.days.map((day, i) => (
                  <div key={i} className="relative pl-6">
                    <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-brand-green border-4 border-white dark:border-gray-900"></div>
                    <p className="font-bold text-sm text-brand-green mb-1">Day {i + 1}</p>
                    <p className="text-xs text-gray-500 mb-2">{day.date ? formatDate(day.date) : ''}</p>
                    <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                      {day.story}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Gallery */}
          {journal.gallery?.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-bold text-brand-charcoal dark:text-white mb-3">📸 Travel Memories</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {journal.gallery.map((src, i) => (
                  <img key={i} src={src} className="w-full h-32 md:h-40 object-cover rounded-xl" alt="" />
                ))}
              </div>
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
}