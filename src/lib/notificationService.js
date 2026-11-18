import { getToken, onMessage } from 'firebase/messaging';
import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db, messaging } from '../firebase/config';
import { getAuth } from 'firebase/auth';

export const requestNotificationPermission = async (userId) => {
  if (!messaging) {
    console.warn("⚠️ Messaging is not supported in this browser.");
    return null;
  }

  try {
    // ১. ব্রাউজার পারমিশন
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn("⚠️ Notification permission denied.");
      return null;
    }

    // ২. ইউজার ও টোকেন চেক
    const auth = getAuth();
    if (!auth.currentUser) {
      console.error("❌ No authenticated user for FCM.");
      return null;
    }

    // ৩. টোকেন রিফ্রেশ (এখানেই মূল সমস্যা হয় যদি API Key রেস্ট্রিক্টেড থাকে)
    try {
      await auth.currentUser.getIdToken(true);
    } catch (tokenError) {
      console.error("❌ Token refresh failed. Check API Key restrictions in Google Cloud Console.", tokenError);
      return null;
    }
    
    // ৪. সার্ভিস ওয়ার্কার রেজিস্ট্রেশন এবং অ্যাক্টিভ হওয়া পর্যন্ত অপেক্ষা
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/'
    });
    
    // ✅ সার্ভিস ওয়ার্কার অ্যাক্টিভ হওয়া পর্যন্ত অপেক্ষা করা (খুবই জরুরি)
    await navigator.serviceWorker.ready;

    // ৫. VAPID Key চেক
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
      console.error("❌ VAPID Key missing in .env file.");
      return null;
    }

    // ৬. FCM টোকেন জেনারেট
    const token = await getToken(messaging, {
      vapidKey: vapidKey,
      serviceWorkerRegistration: registration,
    });

    if (token && userId) {
      await updateDoc(doc(db, 'users', userId), {
        fcmTokens: arrayUnion(token),
      });
      console.log("✅ FCM Token successfully saved to Firestore!");
      return token;
    }
  } catch (error) {
    console.error("❌ Error getting FCM token:", error);
    // UI-তে বারবার এরর পপআপ এড়াতে চাইলে এখানে toast.error কমেন্ট করে দিতে পারেন
    // toast.error("নোটিফিকেশন চালু করা যায়নি।");
    return null;
  }
};

export const onForegroundMessage = (callback) => {
  if (!messaging) return;
  onMessage(messaging, (payload) => {
    console.log("Foreground message received:", payload);
    callback(payload);
  });
};