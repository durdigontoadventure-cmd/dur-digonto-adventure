import { useState, useEffect } from 'react';

export const useGeoLocation = () => {
  const [position, setPosition] = useState(null);
  const [error, setError] = useState(null);
  const [accuracy, setAccuracy] = useState(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('আপনার ব্রাউজার লোকেশন সাপোর্ট করে না');
      return;
    }

    const handleSuccess = (pos) => {
      // ✅ accuracy যাই হোক, পজিশন আপডেট হবে
      setPosition({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      });
      setAccuracy(pos.coords.accuracy);
      setError(null); // ✅ পজিশন পেলে এরর ক্লিয়ার হবে
    };

    const handleError = (err) => {
      switch (err.code) {
        case err.PERMISSION_DENIED:
          setError('লোকেশন ব্যবহারের অনুমতি দেওয়া হয়নি। ব্রাউজারের সেটিংসে Allow করুন।');
          break;
        case err.POSITION_UNAVAILABLE:
          setError('লোকেশন পাওয়া যাচ্ছে না। ইন্টারনেট চেক করুন।');
          break;
        case err.TIMEOUT:
          setError('লোকেশন খুঁজতে সময় বেশি লাগছে। আবার চেষ্টা করুন।');
          break;
        default:
          setError('লোকেশন পাওয়া যায়নি');
      }
    };

    const options = {
      enableHighAccuracy: true, // ✅ উচ্চ নির্ভুলতা চেষ্টা করবে
      timeout: 15000,           // ✅ ১৫ সেকেন্ড সময় দেবে
      maximumAge: 0,            // ✅ পুরোনো ক্যাশ ব্যবহার করবে না
    };

    // ✅ প্রথমে দ্রুত লোকেশন নিন
    navigator.geolocation.getCurrentPosition(handleSuccess, handleError, options);

    // ✅ তারপর ওয়াচ পজিশন শুরু করুন (লাইভ আপডেটের জন্য)
    const watchId = navigator.geolocation.watchPosition(handleSuccess, handleError, options);

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  return { position, error, accuracy };
};