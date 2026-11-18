import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Wallet, Calendar, MapPin, Users, 
  Bus, Hotel, Utensils, CheckCircle2, TrendingUp,
  Loader2, Trash2 
} from 'lucide-react';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import toast from 'react-hot-toast';

export default function BudgetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [budget, setBudget] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBudget = async () => {
      try {
        const docRef = doc(db, 'tripBudgets', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setBudget({ id: docSnap.id, ...docSnap.data() });
        } else {
          toast.error('Budget not found!');
          navigate('/trip-cost/budgets');
        }
      } catch (error) {
        console.error(error);
        toast.error('Failed to load budget details');
      } finally {
        setLoading(false);
      }
    };
    fetchBudget();
    window.scrollTo(0, 0);
  }, [id, navigate]);

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this budget?')) return;
    try {
      await deleteDoc(doc(db, 'tripBudgets', id));
      toast.success('Budget deleted successfully!');
      navigate('/trip-cost/budgets');
    } catch (error) {
      toast.error('Failed to delete budget');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-[#f7f8f7] dark:bg-brand-navy">
        <Loader2 className="animate-spin text-brand-green" size={40} />
      </div>
    );
  }

  if (!budget) return null;

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-24 px-4 font-sans">
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* Top Bar */}
        <div className="flex justify-between items-center">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-green transition">
            <ArrowLeft size={16} /> ফিরে যান
          </button>
          <button onClick={handleDelete} className="flex items-center gap-2 text-sm text-red-500 bg-red-50 dark:bg-red-900/20 px-4 py-2 rounded-lg hover:bg-red-100 transition font-semibold">
            <Trash2 size={16} /> Delete
          </button>
        </div>

        {/* Header Card */}
        <div className="bg-gradient-to-br from-brand-green to-green-800 p-6 md:p-8 rounded-3xl shadow-lg text-white relative overflow-hidden">
          <div className="absolute -right-4 -top-4 opacity-10">
            <TrendingUp size={150} />
          </div>
          <div className="relative z-10">
            <h1 className="text-3xl md:text-4xl font-extrabold mb-2">{budget.tripName}</h1>
            <p className="flex items-center gap-2 text-green-100 mb-6"><MapPin size={18}/> {budget.destination}</p>
            
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="bg-white/20 px-4 py-2 rounded-xl backdrop-blur-sm flex items-center gap-2">
                <Calendar size={16} /> {budget.startDate} to {budget.endDate}
              </div>
              <div className="bg-white/20 px-4 py-2 rounded-xl backdrop-blur-sm flex items-center gap-2">
                <Users size={16} /> {budget.people} People
              </div>
              <div className="bg-white/20 px-4 py-2 rounded-xl backdrop-blur-sm flex items-center gap-2">
                <Calendar size={16} /> {budget.days} Days
              </div>
            </div>
          </div>
        </div>

        {/* Cost Breakdown */}
        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6 border-b pb-3 dark:border-gray-700">
            খরচের বিস্তারিত বিবরণ
          </h2>

          <div className="space-y-4">
            {/* Transport */}
            <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><Bus size={20}/></div>
                <span className="font-semibold text-gray-700 dark:text-gray-300">যাতায়াত খরচ</span>
              </div>
              <span className="font-bold text-lg text-gray-800 dark:text-white">৳ {budget.transportCost?.toLocaleString('en-IN')}</span>
            </div>

            {/* Hotel */}
            <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 text-purple-600 rounded-lg"><Hotel size={20}/></div>
                <div>
                  <span className="font-semibold text-gray-700 dark:text-gray-300 block">হোটেল খরচ</span>
                  <span className="text-xs text-gray-500">{budget.days} দিনের জন্য</span>
                </div>
              </div>
              <span className="font-bold text-lg text-gray-800 dark:text-white">৳ {budget.hotelCost?.toLocaleString('en-IN')}</span>
            </div>

            {/* Food */}
            <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 text-orange-600 rounded-lg"><Utensils size={20}/></div>
                <div>
                  <span className="font-semibold text-gray-700 dark:text-gray-300 block">খাবার খরচ</span>
                  <span className="text-xs text-gray-500">{budget.days} দিন × {budget.people} জন</span>
                </div>
              </div>
              <span className="font-bold text-lg text-gray-800 dark:text-white">৳ {budget.foodCost?.toLocaleString('en-IN')}</span>
            </div>

            {/* Activities */}
            <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-pink-100 text-pink-600 rounded-lg"><CheckCircle2 size={20}/></div>
                <span className="font-semibold text-gray-700 dark:text-gray-300">টিকিট, গাইড ও অ্যাক্টিভিটি</span>
              </div>
              <span className="font-bold text-lg text-gray-800 dark:text-white">৳ {budget.activitiesCost?.toLocaleString('en-IN')}</span>
            </div>

            {/* Others */}
            <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-200 text-gray-700 rounded-lg"><Wallet size={20}/></div>
                <span className="font-semibold text-gray-700 dark:text-gray-300">অন্যান্য ও জরুরি খরচ</span>
              </div>
              <span className="font-bold text-lg text-gray-800 dark:text-white">৳ {budget.othersCost?.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Final Total */}
        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-center md:text-left">
            <p className="text-sm text-gray-500 font-semibold mb-1">আনুমানিক মোট খরচ</p>
            <h2 className="text-4xl font-extrabold text-brand-green">৳ {budget.totalCost?.toLocaleString('en-IN')}</h2>
          </div>
          <div className="bg-brand-green/10 px-6 py-4 rounded-2xl text-center md:text-right w-full md:w-auto">
            <p className="text-sm text-brand-green font-semibold mb-1">জনপ্রতি খরচ</p>
            <h3 className="text-2xl font-bold text-brand-green">৳ {Math.round(budget.perPersonCost)?.toLocaleString('en-IN')}</h3>
          </div>
        </div>

      </div>
    </div>
  );
}