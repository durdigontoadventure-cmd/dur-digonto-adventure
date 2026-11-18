importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

// ✅ নতুন API Key সহ Firebase Config
firebase.initializeApp({
  apiKey: "AIzaSyBDFypJyUFDeCutQ740YmiGB56iLn5dHFI", // ✅ আপনার নতুন API Key
  authDomain: "dur-digonto-adventure-10755.firebaseapp.com",
  projectId: "dur-digonto-adventure-10755",
  storageBucket: "dur-digonto-adventure-10755.firebasestorage.app",
  messagingSenderId: "229433266700",
  appId: "1:229433266700:web:36b0f781fc8759d0c25429",
});

const messaging = firebase.messaging();

// ✅ ব্যাকগ্রাউন্ডে নোটিফিকেশন হ্যান্ডল করা
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  const notificationTitle = payload.notification?.title || 'Dur Digonto Adventure';
  const notificationOptions = {
    body: payload.notification?.body || 'আপনার জন্য নতুন আপডেট এসেছে!',
    icon: '/icons/pwa-192x192.png', // অ্যাপের লোগো
    badge: '/icons/pwa-192x192.png',
    data: payload.data || {},
    vibrate: [200, 100, 200], // ভাইব্রেশন প্যাটার্ন
    tag: 'dda-notification', // একই ধরনের নোটিফিকেশন গ্রুপ করে রাখবে
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// ✅ নোটিফিকেশনে ক্লিক করলে অ্যাপ ওপেন হবে এবং নির্দিষ্ট পেজে যাবে
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  // নোটিফিকেশনে যদি কোনো url দেওয়া থাকে (যেমন: data.url) তবে সেখানে যাবে, না হলে হোমে যাবে
  const urlToOpen = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // যদি অ্যাপ আগে থেকেই ওপেন থাকে, তবে সেটা ফোকাস করবে
      for (const client of clientList) {
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      // যদি অ্যাপ ওপেন না থাকে, তবে নতুন উইন্ডোতে ওপেন করবে
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});