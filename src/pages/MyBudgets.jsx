import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Wallet, Calendar, MapPin, Users, 
  Trash2, Plus, Loader2, Calculator 
} from 'lucide-react';
import { 
  collection, query, where, onSnapshot, 
  doc, deleteDoc 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function MyBudgets() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'tripBudgets'),
      where('uid', '==', user.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      data.sort((a, b) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return timeB - timeA;
      });

      setBudgets(data);
      setLoading(false);
    }, (error) => {
      console.error(error);
      toast.error('Failed to load budgets.');
      setLoading(false);
    });

    return () => unsub();
  }, [user]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}" budget?`)) return;
    try {
      await deleteDoc(doc(db, 'tripBudgets', id));
      toast.success('Budget deleted successfully!');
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

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-24 px-4 font-sans">
      <div className="max-w-4xl mx-auto">
        
        {/* ✅ Back Button যোগ করা হলো */}
        <button 
          onClick={() => navigate(-1)} 
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-green transition mb-4"
        >
          <ArrowLeft size={16} /> ফিরে যান
        </button>

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <Wallet className="text-brand-green" size={32} /> My Travel Budgets
            </h1>
            <p className="text-gray-500 mt-1">আপনার সেভ করা সব ট্রিপের হিসাব এক জায়গায়</p>
          </div>
          
          <Link to="/trip-cost" className="bg-brand-green text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-green-800 transition shadow-md">
            <Plus size={18} /> New Budget
          </Link>
        </div>

        {/* Content */}
        {budgets.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
            <Calculator size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">No Budgets Found</h3>
            <p className="text-gray-500 mb-6">You haven't saved any trip budgets yet.</p>
            <button onClick={() => navigate('/trip-cost')} className="bg-brand-green text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-800 transition">
              Calculate Your First Trip
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {budgets.map(budget => (
              <Link 
                to={`/trip-cost/budgets/${budget.id}`} 
                key={budget.id} 
                className="block relative group"
              >
                <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden flex flex-col h-full hover:shadow-md transition-shadow">
                  
                  {/* Delete Button */}
                  <button 
                    onClick={(e) => { 
                      e.preventDefault(); 
                      e.stopPropagation(); 
                      handleDelete(budget.id, budget.tripName); 
                    }}
                    className="absolute top-4 right-4 p-2 bg-red-50 text-red-500 rounded-full opacity-0 group-hover:opacity-100 transition shadow-sm hover:bg-red-100 z-10"
                    title="Delete Budget"
                  >
                    <Trash2 size={16} />
                  </button>

                  <div className="p-5 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-brand-green/5 to-transparent">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-1 line-clamp-1">{budget.tripName}</h3>
                    <p className="text-sm text-gray-500 flex items-center gap-1"><MapPin size={14}/> {budget.destination}</p>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="grid grid-cols-2 gap-4 mb-4 text-sm text-gray-600 dark:text-gray-400">
                      <p className="flex items-center gap-2"><Calendar size={14} className="text-brand-green"/> {budget.days} Days</p>
                      <p className="flex items-center gap-2"><Users size={14} className="text-brand-green"/> {budget.people} People</p>
                    </div>

                    <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-800 flex items-end justify-between">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Total Cost</p>
                        <p className="text-2xl font-extrabold text-gray-800 dark:text-white">৳ {budget.totalCost?.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500 mb-1">Per Person</p>
                        <p className="text-lg font-bold text-brand-green">৳ {Math.round(budget.perPersonCost)?.toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}