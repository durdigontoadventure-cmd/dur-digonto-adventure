import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { verifyPasswordResetCode, confirmPasswordReset } from 'firebase/auth';
import { auth } from '../firebase/config';
import { Lock, Loader2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [isValidCode, setIsValidCode] = useState(false);

  useEffect(() => {
    // URL থেকে oobCode বের করা
    const params = new URLSearchParams(window.location.search);
    const oobCode = params.get('oobCode');

    if (!oobCode) {
      toast.error('ভুল বা মেয়াদোত্তীর্ণ লিংক');
      setVerifying(false);
      return;
    }

    // কোডটি ভ্যালিড কিনা চেক করা
    verifyPasswordResetCode(auth, oobCode)
      .then(() => {
        setIsValidCode(true);
        setVerifying(false);
      })
      .catch(() => {
        toast.error('লিংকটি মেয়াদোত্তীর্ণ বা আগেই ব্যবহৃত হয়েছে');
        setIsValidCode(false);
        setVerifying(false);
      });
  }, []);

  const handleReset = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) return toast.error('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে');

    const params = new URLSearchParams(window.location.search);
    const oobCode = params.get('oobCode');

    setLoading(true);
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
      toast.success('পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে! 🎉');
      navigate('/login');
    } catch (error) {
      toast.error('পাসওয়ার্ড পরিবর্তন করতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  if (verifying) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-brand-green" size={40} /></div>;

  if (!isValidCode) return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl shadow-xl text-center max-w-md w-full">
        <h2 className="text-xl font-bold text-red-500 mb-2">লিংকটি সঠিক নয়</h2>
        <p className="text-gray-500 text-sm mb-6">লিংকটি হয় মেয়াদোত্তীর্ণ হয়েছে, অথবা আগেই ব্যবহার করা হয়েছে। অনুগ্রহ করে আবার নতুন লিংকের জন্য অনুরোধ করুন।</p>
        <button onClick={() => navigate('/login')} className="bg-brand-green text-white w-full py-3 rounded-xl font-bold">লগইনে ফিরে যান</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-brand-green/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="text-brand-green" size={28} />
          </div>
          <h2 className="text-2xl font-bold text-brand-charcoal dark:text-white">নতুন পাসওয়ার্ড সেট করুন</h2>
        </div>

        <form onSubmit={handleReset} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-brand-stone uppercase">নতুন পাসওয়ার্ড</label>
            <div className="relative mt-1.5">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষর"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 outline-none focus:ring-2 focus:ring-brand-green/50"
                required
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-green text-white font-bold py-3.5 rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : <><CheckCircle2 size={20}/> পাসওয়ার্ড পরিবর্তন করুন</>}
          </button>
        </form>
      </div>
    </div>
  );
}