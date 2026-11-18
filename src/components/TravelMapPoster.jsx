import { forwardRef } from 'react';
import { MapPin, CheckCircle2 } from 'lucide-react';
import { bangladeshData } from '../data/bangladeshData';

const TravelMapPoster = forwardRef(({ profile, visitedDistricts = [] }, ref) => {
  const totalDistricts = 64;
  const visitedCount = visitedDistricts.length;
  const progressPercent = ((visitedCount / totalDistricts) * 100).toFixed(2);
  const remainingCount = totalDistricts - visitedCount;

  const allDistricts = bangladeshData.flatMap(d => d.districts);

  return (
    <div 
      ref={ref} 
      className="relative bg-[#f7f3e8] text-[#0f3b1f] overflow-hidden"
      style={{ width: '800px', height: '1130px', fontFamily: 'sans-serif', padding: '40px' }}
    >
      {/* ব্যাকগ্রাউন্ড ম্যাপ (স্টাইলিশ ওয়াটারমার্ক) */}
      <div className="absolute inset-0 z-0 opacity-10 flex items-center justify-center pointer-events-none">
        <img 
          src="https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Bangladesh_location_map.svg/1024px-Bangladesh_location_map.svg.png" 
          alt="Map Background" 
          className="w-[90%] object-contain mt-32"
        />
      </div>

      {/* টপ হেডার */}
      <div className="relative z-10 flex justify-between items-start">
        <div className="w-32 h-32 rounded-2xl overflow-hidden border-4 border-[#0f3b1f] shadow-lg">
          <img src={profile?.avatar || 'https://ui-avatars.com/api/?name=User'} className="w-full h-full object-cover" alt="Profile" />
        </div>
        
        <div className="text-center flex-1 mt-4">
          <p className="text-xs tracking-[0.4em] font-bold text-gray-600 uppercase mb-2">Travel • Explore • Discover</p>
          <h1 className="text-5xl font-serif font-bold italic text-[#0f3b1f]">{profile?.name || 'Traveler'}</h1>
          <h2 className="text-xl font-bold mt-3 bg-[#0f3b1f] text-[#f7f3e8] inline-block px-4 py-1.5 rounded-lg">এর বাংলাদেশ ভ্রমণ ম্যানচিত্র</h2>
          <p className="text-sm mt-3 font-semibold">৬৪ জেলার মাঝে এখন পর্যন্ত ঘোরা জেলা</p>
        </div>

        <div className="text-right text-lg font-serif italic mt-8 w-32">
          দেশটা অনেক বড়,<br/>ভ্রমণটা এখনো<br/>বাকি... 🚀
        </div>
      </div>

      {/* মেইন কন্টেন্ট এরিয়া */}
      <div className="relative z-10 flex justify-between mt-10">
        
        {/* বাম দিক: জেলার লিস্ট */}
        <div className="bg-[#0f3b1f] text-white p-6 rounded-2xl w-[320px] shadow-2xl border-4 border-[#a37a29]">
          <div className="flex items-center gap-2 mb-4 border-b border-gray-600 pb-3">
            <MapPin size={22} className="text-yellow-400" />
            <h3 className="text-lg font-bold">ঘোরা {visitedCount}টি জেলার তালিকা</h3>
          </div>
          
          <div className="grid grid-cols-2 gap-x-2 gap-y-2.5">
            {allDistricts.map((district, idx) => {
              const isVisited = visitedDistricts.includes(district);
              if (!isVisited) return null;
              return (
                <div key={idx} className="flex items-center justify-between text-[11px] font-medium">
                  <span>{idx + 1}. {district}</span>
                  <CheckCircle2 size={14} className="text-green-500 fill-green-500" />
                </div>
              );
            })}
          </div>
        </div>

        {/* ডান দিক: স্কোর কার্ড */}
        <div className="w-[320px] flex flex-col gap-6 mt-10">
          <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-200 text-center">
            <p className="text-md font-bold text-gray-700 mb-3">তোমার বর্তমান Travel Score</p>
            
            {/* প্রোগ্রেস বার */}
            <div className="w-32 h-32 mx-auto rounded-full border-[6px] border-[#0f3b1f] flex flex-col items-center justify-center relative">
              <div className="absolute inset-0 rounded-full border-[6px] border-[#a37a29] border-r-transparent border-b-transparent transform rotate-45"></div>
              <span className="text-2xl font-extrabold">{progressPercent}%</span>
              <span className="text-md font-bold mt-1">{visitedCount} / {totalDistricts}</span>
            </div>

            <div className="mt-6 space-y-2 text-sm font-bold">
              <div className="flex justify-between items-center bg-gray-100 p-2.5 rounded-lg">
                <span className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#0f3b1f]"></div> ঘোরা জেলা</span>
                <span>{visitedCount}</span>
              </div>
              <div className="flex justify-between items-center bg-gray-100 p-2.5 rounded-lg">
                <span className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-gray-400"></div> বাকি জেলা</span>
                <span>{remainingCount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ফুটার / কোট */}
      <div className="absolute bottom-24 left-10 z-10 text-2xl font-serif italic">
        "আরও অনেক পথ বাকি,<br/>চলতে হবে..." <br/>
        <span className="text-md not-italic font-bold mt-1 block">- {profile?.name || 'Traveler'}</span>
      </div>

      {/* নিচের ছবির কলাজ */}
      <div className="absolute bottom-20 right-10 z-10 flex gap-3">
        <img src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=200" className="w-24 h-24 object-cover border-4 border-white shadow-lg rotate-[-5deg]" alt="" />
        <img src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=200" className="w-24 h-24 object-cover border-4 border-white shadow-lg rotate-[5deg]" alt="" />
        <img src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=200" className="w-24 h-24 object-cover border-4 border-white shadow-lg rotate-[-3deg]" alt="" />
      </div>

      {/* ফুটার লোগো */}
      <div className="absolute bottom-0 left-0 right-0 bg-[#0f3b1f] text-white p-4 flex justify-between items-center z-10">
        <div className="flex items-center gap-2">
          <MapPin size={24} className="text-yellow-400" />
          <div>
            <p className="text-md font-bold leading-none">Bangladesh</p>
            <p className="text-[10px] text-gray-300">Travel Map</p>
          </div>
        </div>
        <p className="text-[10px] font-semibold text-gray-300">New Places, New Stories, Same Me...</p>
      </div>
    </div>
  );
});

TravelMapPoster.displayName = 'TravelMapPoster';
export default TravelMapPoster;