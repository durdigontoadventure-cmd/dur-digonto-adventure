import { forwardRef } from 'react';
import { MapPin, CheckCircle2, Trophy, Compass } from 'lucide-react';
import { bangladeshData } from '../data/bangladeshData';

const TravelMapPoster = forwardRef(({ profile, visitedDistricts = [], bgColor = '#f7f3e8', bgImage = '' }, ref) => {
  const totalDistricts = 64;
  const visitedCount = visitedDistricts.length;
  const progressPercent = ((visitedCount / totalDistricts) * 100).toFixed(2);
  const remainingCount = totalDistricts - visitedCount;

  const allDistricts = bangladeshData.flatMap(d => d.districts);

  return (
    <div 
      ref={ref} 
      className="relative overflow-hidden"
      style={{ 
        width: '800px', 
        height: '1130px', 
        padding: '40px',
        backgroundColor: bgColor,
        backgroundImage: bgImage ? `url(${bgImage})` : 'none',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* ✅ ডেকোরেটিভ এলিমেন্ট - উপরে বাম কোণে */}
      <div className="absolute top-0 left-0 w-40 h-40 bg-[#0f3b1f]/5 rounded-br-full"></div>
      <div className="absolute top-0 right-0 w-32 h-32 bg-[#a37a29]/10 rounded-bl-full"></div>
      <div className="absolute bottom-20 left-0 w-24 h-24 bg-[#0f3b1f]/5 rounded-tr-full"></div>

      {/* টপ হেডার */}
      <div className="relative z-10 flex justify-between items-start">
        <div className="relative">
          <div className="w-32 h-32 rounded-2xl overflow-hidden border-4 border-[#0f3b1f] shadow-2xl rotate-[-3deg]">
            <img 
              src={profile?.avatar || 'https://ui-avatars.com/api/?name=User'} 
              crossOrigin="anonymous"
              className="w-full h-full object-cover" 
              alt="Profile" 
            />
          </div>
          {/* ✅ ব্যাজ */}
          <div className="absolute -bottom-3 -right-3 bg-[#a37a29] text-white p-2 rounded-full shadow-lg">
            <Trophy size={20} />
          </div>
        </div>
        
        <div className="text-center flex-1 mt-4">
          <p className="text-xs tracking-[0.4em] font-bold text-gray-600 uppercase mb-2">Travel • Explore • Discover</p>
          <h1 className="text-5xl font-serif font-bold italic text-[#0f3b1f] drop-shadow-sm">{profile?.name || 'Traveler'}</h1>
          <div className="mt-3 inline-block bg-gradient-to-r from-[#0f3b1f] to-[#1a5c33] text-[#f7f3e8] px-6 py-2 rounded-lg shadow-md">
            <h2 className="text-xl font-bold">এর বাংলাদেশ ভ্রমণ ম্যানচিত্র</h2>
          </div>
          <p className="text-sm mt-3 font-semibold text-gray-700">৬৪ জেলার মাঝে এখন পর্যন্ত ঘোরা জেলা</p>
        </div>

        <div className="text-right text-lg font-serif italic mt-8 w-32 text-[#0f3b1f]">
          দেশটা অনেক বড়,<br/>ভ্রমণটা এখনো<br/>বাকি... 🚀
        </div>
      </div>

      {/* ✅ ডিভাইডার লাইন */}
      <div className="relative z-10 flex items-center gap-3 my-6">
        <div className="flex-1 h-[2px] bg-gradient-to-r from-transparent via-[#a37a29] to-transparent"></div>
        <Compass size={20} className="text-[#a37a29]" />
        <div className="flex-1 h-[2px] bg-gradient-to-r from-transparent via-[#a37a29] to-transparent"></div>
      </div>

      {/* মেইন কন্টেন্ট এরিয়া */}
      <div className="relative z-10 flex justify-between mt-4">
        
        {/* বাম দিক: জেলার লিস্ট */}
        <div className="bg-gradient-to-br from-[#0f3b1f] to-[#1a5c33] text-white p-6 rounded-2xl w-[320px] shadow-2xl border-4 border-[#a37a29] relative overflow-hidden">
          {/* ✅ কোণার ডেকোরেশন */}
          <div className="absolute -top-10 -right-10 w-20 h-20 bg-white/5 rounded-full"></div>
          
          <div className="flex items-center gap-2 mb-4 border-b border-white/30 pb-3">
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
                  <CheckCircle2 size={14} className="text-green-400 fill-green-400" />
                </div>
              );
            })}
          </div>
        </div>

        {/* ডান দিক: স্কোর কার্ড */}
        <div className="w-[320px] flex flex-col gap-6 mt-4">
          <div className="bg-white rounded-2xl p-6 shadow-2xl border-2 border-[#a37a29]/30 text-center relative overflow-hidden">
            {/* ✅ কোণার ডেকোরেশন */}
            <div className="absolute -top-8 -right-8 w-16 h-16 bg-[#0f3b1f]/5 rounded-full"></div>
            
            <p className="text-md font-bold text-gray-700 mb-3">তোমার বর্তমান Travel Score</p>
            
            {/* প্রোগ্রেস বার */}
            <div className="w-36 h-36 mx-auto rounded-full border-[8px] border-[#0f3b1f] flex flex-col items-center justify-center relative shadow-inner">
              <div className="absolute inset-0 rounded-full border-[8px] border-[#a37a29] border-r-transparent border-b-transparent transform rotate-45"></div>
              <span className="text-3xl font-extrabold text-[#0f3b1f]">{progressPercent}%</span>
              <span className="text-md font-bold mt-1 text-gray-600">{visitedCount} / {totalDistricts}</span>
            </div>

            <div className="mt-6 space-y-2 text-sm font-bold">
              <div className="flex justify-between items-center bg-gray-100 p-3 rounded-lg">
                <span className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#0f3b1f]"></div> ঘোরা জেলা</span>
                <span className="text-[#0f3b1f]">{visitedCount}</span>
              </div>
              <div className="flex justify-between items-center bg-gray-100 p-3 rounded-lg">
                <span className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-gray-400"></div> বাকি জেলা</span>
                <span className="text-gray-600">{remainingCount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ফুটার / কোট */}
      <div className="absolute bottom-24 left-10 z-10 text-2xl font-serif italic text-[#0f3b1f]">
        "আরও অনেক পথ বাকি,<br/>চলতে হবে..." <br/>
        <span className="text-md not-italic font-bold mt-1 block">- {profile?.name || 'Traveler'}</span>
      </div>

      {/* নিচের ছবির কলাজ */}
      <div className="absolute bottom-20 right-10 z-10 flex gap-3">
        <img 
          src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=200" 
          crossOrigin="anonymous"
          className="w-24 h-24 object-cover border-4 border-white shadow-xl rotate-[-5deg]" 
          alt="" 
        />
        <img 
          src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=200" 
          crossOrigin="anonymous"
          className="w-24 h-24 object-cover border-4 border-white shadow-xl rotate-[5deg]" 
          alt="" 
        />
        <img 
          src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=200" 
          crossOrigin="anonymous"
          className="w-24 h-24 object-cover border-4 border-white shadow-xl rotate-[-3deg]" 
          alt="" 
        />
      </div>

      {/* ফুটার লোগো */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-[#0f3b1f] to-[#1a5c33] text-white p-4 flex justify-between items-center z-10">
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