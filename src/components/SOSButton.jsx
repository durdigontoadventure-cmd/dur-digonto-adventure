import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { getCurrentPosition } from '../lib/geoUtils';
import toast from 'react-hot-toast';

export default function SOSButton() {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const handleOpen = () => {
    if (!user) return toast.error('আগে লগইন করুন');
    setOpen(true);
  };

  const sendSOS = async () => {
    setSending(true);
    try {
      const pos = await getCurrentPosition();
      const { latitude, longitude, accuracy } = pos.coords;

      await addDoc(collection(db, 'sosAlerts'), {
        userId: user.uid,
        name: profile?.name || 'Unknown',
        phone: profile?.phone || '',
        lat: latitude,
        lng: longitude,
        accuracy,
        status: 'active',
        timestamp: serverTimestamp(),
      });

      const mapsLink = `https://maps.google.com/?q=${latitude},${longitude}`;
      
      // ✅ Emergency Contacts মেসেজে যুক্ত করা
      const contacts = profile?.emergencyContacts || [];
      const contactsText = contacts.length > 0 
        ? `\n\nEmergency Contacts:\n${contacts.map(c => `${c.name}: ${c.phone}`).join('\n')}` 
        : '';

      const msg = `🆘 SOS from ${profile?.name || 'DDA user'}\n\nLocation: ${mapsLink}\n\nMy Phone: ${profile?.phone || 'N/A'}${contactsText}`;
      
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');

      toast.success('SOS পাঠানো হয়েছে! WhatsApp খুলছে...');
      setOpen(false);
    } catch (e) {
      toast.error('লোকেশন পাওয়া যায়নি: ' + e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        onClick={handleOpen}
        className="fixed bottom-24 right-4 z-30 bg-red-600/90 hover:bg-red-700 text-white w-12 h-12 rounded-full shadow-lg flex items-center justify-center animate-pulse"
        title="Emergency SOS"
      >
        <AlertTriangle size={18} />
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-sm w-full text-center space-y-4">
            <div className="flex justify-between items-start">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full mx-auto flex items-center justify-center">
                <AlertTriangle className="text-red-600" size={32} />
              </div>
              <button onClick={() => setOpen(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
                <X size={18} />
              </button>
            </div>

            <div>
              <h3 className="font-bold text-lg text-brand-charcoal dark:text-white">SOS Emergency?</h3>
              <p className="text-sm text-brand-stone mt-2">
                আপনার বর্তমান লোকেশন ও সেভ করা জরুরি নম্বরসহ একটি মেসেজ WhatsApp-এ পাঠানো হবে।
              </p>
            </div>

            <div className="flex gap-2">
              <button onClick={() => setOpen(false)} className="flex-1 btn-outline">বাতিল</button>
              <button onClick={sendSOS} disabled={sending} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-xl font-semibold disabled:opacity-50">
                {sending ? 'পাঠানো হচ্ছে...' : 'SOS পাঠান'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}