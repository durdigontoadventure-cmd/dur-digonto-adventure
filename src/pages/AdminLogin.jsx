import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
// ✅ পাথ ঠিক করা হয়েছে: '../../' এর পরিবর্তে '../'
import { loginWithEmail, logout, resetPassword } from '../firebase/auth'; 
import { doc, getDoc } from 'firebase/firestore';
// ✅ পাথ ঠিক করা হয়েছে: '../../' এর পরিবর্তে '../'
import { db } from '../firebase/config'; 
import { ShieldCheck, Mail, Lock, Loader2, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    if (loading || resetLoading) return; 
    if (!email || !password) return toast.error('ইমেইল এবং পাসওয়ার্ড দিন');
    
    setLoading(true);
    try {
      const res = await loginWithEmail(email, password);
      const userDocRef = doc(db, 'users', res.user.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (userDoc.exists()) {
        const userRole = userDoc.data().role?.trim().toLowerCase();
        
        if (userRole === 'admin') {
          toast.success('অ্যাডমিন লগইন সফল! 🛡️');
          navigate('/admin');
        } else {
          await logout();
          toast.error('দুঃখিত! আপনি অ্যাডমিন নন।');
        }
      } else {
        await logout();
        toast.error('ইউজার ডকুমেন্ট পাওয়া যায়নি।');
      }
    } catch (error) {
      console.error(error);
      switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
          toast.error('ইমেইল বা পাসওয়ার্ড ভুল হয়েছে');
          break;
        case 'auth/too-many-requests':
          toast.error('অনেকবার চেষ্টা করা হয়েছে, কিছুক্ষণ পর ট্রাই করুন।');
          break;
        default:
          toast.error('লগইন করতে সমস্যা হয়েছে');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (resetLoading || loading) return;
    if (!email) return toast.error('আগে আপনার অ্যাডমিন ইমেইলটি লিখুন');
    
    setResetLoading(true);
    try {
      await resetPassword(email);
      toast.success('পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে! 📧');
    } catch (error) {
      console.error(error);
      toast.error('রিসেট লিংক পাঠাতে সমস্যা হয়েছে।');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-800 p-8">
        
        <Link to="/login" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-brand-green mb-6 transition">
          <ArrowLeft size={16} /> সাধারণ লগইনে ফিরে যান
        </Link>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-brand-green/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="text-brand-green" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-brand-charcoal dark:text-white">Admin Portal</h2>
          <p className="text-sm text-brand-stone mt-1">শুধুমাত্র অ্যাডমিনদের জন্য সংরক্ষিত</p>
        </div>

        <form onSubmit={handleAdminLogin} className="space-y-5">
          <div>
            <label className="text-xs font-semibold text-brand-stone uppercase">অ্যাডমিন ইমেইল</label>
            <div className="relative mt-1.5">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@durdigonto.com"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 outline-none focus:ring-2 focus:ring-brand-green/50 transition text-sm text-brand-charcoal dark:text-white"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-brand-stone uppercase">পাসওয়ার্ড</label>
              <button 
                type="button" 
                onClick={handleForgotPassword}
                disabled={resetLoading || loading}
                className="text-xs text-brand-green hover:underline font-semibold disabled:opacity-50"
              >
                {resetLoading ? 'পাঠানো হচ্ছে...' : 'পাসওয়ার্ড ভুলে গেছেন?'}
              </button>
            </div>
            
            <div className="relative mt-1.5">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 outline-none focus:ring-2 focus:ring-brand-green/50 transition text-sm text-brand-charcoal dark:text-white"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || resetLoading}
            className="w-full bg-brand-green hover:bg-green-800 text-white font-bold py-3.5 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-brand-green/30 disabled:opacity-50 mt-2"
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : 'লগইন করুন'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-xs text-gray-400">
            * শুধুমাত্র অ্যাডমিন অ্যাকাউন্টের জন্য প্রযোজ্য
          </p>
        </div>
      </div>
    </div>
  );
}