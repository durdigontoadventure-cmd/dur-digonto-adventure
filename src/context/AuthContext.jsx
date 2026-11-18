import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { onForegroundMessage, requestNotificationPermission } from '../lib/notificationService';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setProfile(null);
        setLoading(false);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(doc(db, 'users', user.uid), async (snap) => {
      setProfile(snap.exists() ? { id: snap.id, ...snap.data() } : null);
      setLoading(false);
      
      if (snap.exists()) {
        // ✅ ইউজার অথেনটিকেটেড কিনা নিশ্চিত করুন
        await user.getIdToken();
        requestNotificationPermission(user.uid);
      }
    });
    return unsub;
  }, [user]);

  // ফোরগ্রাউন্ড নোটিফিকেশন হ্যান্ডলার
  useEffect(() => {
    if (!user) return;
    onForegroundMessage((payload) => {
      toast.success(payload.notification?.title + ': ' + payload.notification?.body, {
        duration: 5000,
        icon: '🔔',
      });
    });
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, profile, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};