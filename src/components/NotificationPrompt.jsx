import { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { requestNotificationPermission } from '../lib/notificationService';
import toast from 'react-hot-toast';

export default function NotificationPrompt() {
  const { user } = useAuth();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // ✅ পেজ লোড হওয়ার ৩ সেকেন্ড পর প্রম্পট দেখাবে (যাতে ইউজার একটু সময় পায়)
    const timer = setTimeout(() => {
      if (user && 'Notification' in window && Notification.permission === 'default') {
        const dismissed = localStorage.getItem('notificationPromptDismissed');
        if (!dismissed) {
          setShow(true);
        }
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [user]);

  const handleEnable = async () => {
    setLoading(true);
    
    try {
      const token = await requestNotificationPermission(user.uid);
      
      if (token) {
        toast.success('নোটিফিকেশন চালু হয়েছে! 🎉');
        setShow(false);
      } else {
        // ✅ যদি টোকেন জেনারেট না হয় (যেমন: 401 এরর বা API Key ইস্যু), তবে এরর দেখিয়ে প্রম্পট বন্ধ করে দিবে
        toast.error('নোটিফিকেশন চালু করা যায়নি। দয়া করে পরে আবার চেষ্টা করুন।');
        handleDismiss(); // ইউজারকে বারবার বিরক্ত না করতে বন্ধ করে দেওয়া হলো
      }
    } catch (error) {
      console.error("Notification error:", error);
      toast.error('সার্ভারে সমস্যা হয়েছে।');
      handleDismiss();
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = () => {
    // ✅ ইউজার ডিসমিস করলে ব্রাউজারে সেভ করে রাখবে, যাতে বারবার না আসে
    localStorage.setItem('notificationPromptDismissed', 'true');
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-24 lg:bottom-6 right-4 left-4 lg:left-auto lg:w-96 bg-white dark:bg-gray-900 shadow-xl rounded-2xl p-4 border border-brand-green/20 z-50 animate-in slide-in-from-bottom-5">
      <button onClick={handleDismiss} className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600 transition">
        <X size={16} />
      </button>
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 bg-brand-green/10 rounded-full flex items-center justify-center flex-shrink-0">
          <Bell className="text-brand-green" size={20} />
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-brand-charcoal dark:text-white text-sm">নোটিফিকেশন চালু করুন</h3>
          <p className="text-xs text-brand-stone mt-1 mb-3 leading-relaxed">
            নতুন মেসেজ, লাইক বা কমেন্টের আপডেট পেতে নোটিফিকেশন চালু করুন।
          </p>
          <button
            onClick={handleEnable}
            disabled={loading}
            className="w-full bg-brand-green text-white py-2 rounded-xl font-semibold text-sm hover:bg-green-800 transition disabled:opacity-50"
          >
            {loading ? 'চালু হচ্ছে...' : 'Enable Notifications'}
          </button>
        </div>
      </div>
    </div>
  );
}