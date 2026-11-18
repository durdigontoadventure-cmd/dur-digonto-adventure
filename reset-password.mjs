import fs from 'fs';
// ✅ নতুন মডুলার ইমপোর্ট সিস্টেম
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// ✅ সার্ভিস অ্যাকাউন্ট কী ফাইলটি পড়া হচ্ছে
const serviceAccount = JSON.parse(fs.readFileSync('./serviceAccount.json', 'utf8'));

// ✅ Firebase Admin ইনিশিয়ালাইজ (নতুন নিয়মে)
const app = initializeApp({
  credential: cert(serviceAccount)
});

// ✅ আপনার অ্যাডমিন ইমেইল
const userEmail = 'mamun33103@gmail.com'; 
// ✅ নতুন পাসওয়ার্ড (এখানে আপনার পছন্দের পাসওয়ার্ডটি দিন)
const newPassword = 'AmarNotunPassword123!'; 

console.log('⏳ পাসওয়ার্ড পরিবর্তন করা হচ্ছে...');

const auth = getAuth(app);

auth.getUserByEmail(userEmail)
  .then((userRecord) => {
    console.log('✅ ইউজার পাওয়া গেছে:', userRecord.uid);
    return auth.updateUser(userRecord.uid, {
      password: newPassword,
    });
  })
  .then((userRecord) => {
    console.log('\n======================================');
    console.log('✅ সফলভাবে পাসওয়ার্ড আপডেট হয়েছে!');
    console.log('ইমেইল:', userRecord.email);
    console.log('নতুন পাসওয়ার্ড:', newPassword);
    console.log('======================================\n');
  })
  .catch((error) => {
    console.error('❌ সমস্যা হয়েছে:', error.message);
  });