import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, Compass, Award, Image as ImageIcon } from 'lucide-react';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

export default function TravelStatsAndVisited({ userProfile }) {
  const [visitedPlaces, setVisitedPlaces] = useState([]);
  const [addedCount, setAddedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!userProfile) return;
      setLoading(true);

      try {
        // ১. ইউজার কতগুলো ডেস্টিনেশন অ্যাড করেছে তা বের করা
        const addedQuery = query(
          collection(db, 'destinations'), 
          where('authorId', '==', userProfile.uid || userProfile.id)
        );
        const addedSnap = await getDocs(addedQuery);
        setAddedCount(addedSnap.size);

        // ২. ইউজার যে জায়গাগুলো Visited হিসেবে মার্ক করেছে, সেগুলোর ডিটেইলস আনা
        const visitedIds = userProfile.visitedSpots || [];
        if (visitedIds.length > 0) {
          // ফায়ারবেসে একসাথে ১০টার বেশি আইডি দিয়ে ডেটা আনা যায় না, তাই লুপ করে আনছি
          const visitedData = [];
          for (const id of visitedIds) {
            const docRef = doc(db, 'destinations', id);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
              visitedData.push({ id: docSnap.id, ...docSnap.data() });
            }
          }
          setVisitedPlaces(visitedData);
        }
      } catch (error) {
        console.error("Error fetching travel stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [userProfile]);

  if (loading) {
    return <div className="animate-pulse flex space-x-4">লোড হচ্ছে...</div>;
  }

  return (
    <div className="space-y-8 mt-8">
      
      {/* ✅ Travel Stats Section */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
          <Award className="text-brand-green" /> Travel Identity
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl text-center">
            <p className="text-3xl font-extrabold text-brand-green">{visitedPlaces.length}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 font-medium">Places Visited</p>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl text-center">
            <p className="text-3xl font-extrabold text-blue-600">{addedCount}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 font-medium">Destinations Added</p>
          </div>
          <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-xl text-center col-span-2 md:col-span-1">
            <p className="text-3xl font-extrabold text-orange-500">{userProfile.savedSpots?.length || 0}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 font-medium">Saved Places</p>
          </div>
        </div>
      </div>

      {/* ✅ Visited Places Gallery */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
          <Compass className="text-brand-green" /> My Visited Places
        </h2>
        
        {visitedPlaces.length === 0 ? (
          <div className="text-center py-10 text-gray-500">
            <MapPin size={40} className="mx-auto text-gray-300 mb-3" />
            <p>তুমি এখনো কোনো জায়গায় Check-in করো নি!</p>
            <Link to="/places" className="mt-3 inline-block text-brand-green font-bold hover:underline">Explore Places</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {visitedPlaces.map(place => (
              <Link to={`/places/${place.id}`} key={place.id} className="group relative rounded-xl overflow-hidden aspect-square border border-gray-100 dark:border-gray-800">
                <img 
                  src={place.coverPhoto || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'} 
                  alt={place.name} 
                  className="w-full h-full object-cover group-hover:scale-110 transition duration-500" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <p className="font-bold text-sm truncate">{place.name}</p>
                  <p className="text-[10px] text-gray-300 flex items-center gap-1 mt-0.5"><MapPin size={10}/> {place.district}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}