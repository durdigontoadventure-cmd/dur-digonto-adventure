import { getToken, onMessage } from 'firebase/messaging';
import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db, messaging } from '../firebase/config';
import { getAuth } from 'firebase/auth';

// ১. নোটিফিকেশন পারমিশন রিকোয়েস্ট এবং টোকেন সেভ করার ফাংশন
export const requestNotificationPermission = async (userId) => {
  if (!messaging) {
    console.warn("⚠️ Messaging is not supported in this browser.");
    return null;
  }

  try {
    // ব্রাউজার পারমিশন চেক
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn("⚠️ Notification permission denied.");
      return null;
    }

    // ইউজার লগইন আছে কিনা চেক
    const auth = getAuth();
    if (!auth.currentUser) {
      console.error("❌ No authenticated user for FCM.");
      return null;
    }

    // টোকেন রিফ্রেশ (API Key রেস্ট্রিকশন থাকলে এরর দেবে)
    try {
      await auth.currentUser.getIdToken(true);
    } catch (tokenError) {
      console.error("❌ Token refresh failed. Check API Key restrictions.", tokenError);
      return null;
    }
    
    // সার্ভিস ওয়ার্কার রেজিস্ট্রেশন
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/'
    });
    
    // সার্ভিস ওয়ার্কার অ্যাক্টিভ হওয়া পর্যন্ত অপেক্ষা
    await navigator.serviceWorker.ready;

    // VAPID Key চেক
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
      console.error("❌ VAPID Key missing in .env file.");
      return null;
    }

    // FCM টোকেন জেনারেট
    const token = await getToken(messaging, {
      vapidKey: vapidKey,
      serviceWorkerRegistration: registration,
    });

    if (token && userId) {
      // Firestore-এ টোকেন সেভ
      await updateDoc(doc(db, 'users', userId), {
        fcmTokens: arrayUnion(token),
      });
      console.log("✅ FCM Token successfully saved to Firestore!");
      return token;
    }
  } catch (error) {
    console.error("❌ Error getting FCM token:", error);
    return null;
  }
};

// ২. ফোরগ্রাউন্ড মেসেজ হ্যান্ডলার (এটি export করা জরুরি)
export const onForegroundMessage = (callback) => {
  if (!messaging) {
    console.warn("⚠️ Messaging is not supported.");
    return;
  }
  // onMessage রিটার্ন করে একটি unsubscribe ফাংশন
  return onMessage(messaging, (payload) => {
    console.log("Foreground message received:", payload);
    callback(payload);
  });
};