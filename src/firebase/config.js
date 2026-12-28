import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getMessaging, isSupported } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  // ✅ RTDB ব্যবহার না করলে খালি রাখুন — SDK অকার্যকর firebaseio.com ডোমেইন তৈরি করবে না
  databaseURL: "",
};

const app = initializeApp(firebaseConfig);

// Auth ও Google Provider
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// ✅ Firestore — দীর্ঘ পোলিং বাধ্যতামূলকভাবে চালু (QUIC/gRPC এরর এড়াতে)
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  experimentalAutoDetectLongPolling: false,
  useFetchStreams: false,
});

// ✅ Storage — ছবি আপলোডের জন্য (PhotoChallenge ইত্যাদি)
export const storage = getStorage(app);

// Messaging (ব্রাউজার সাপোর্ট করলে)
let messaging = null;

if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        messaging = getMessaging(app);
      }
    })
    .catch((err) => {
      console.warn('Messaging not supported:', err);
    });
}

export { messaging };
export default app;