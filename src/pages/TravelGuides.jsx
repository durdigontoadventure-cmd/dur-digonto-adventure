import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, BookOpen } from 'lucide-react';
import { districtsData } from '../data/districts';

export default function TravelGuides() {
  const [search, setSearch] = useState('');

  const filteredGuides = districtsData.filter(
    (d) => d.name.includes(search) || d.division.includes(search)
  );

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-6 pb-20">
      <div className="text-center space-y-2 py-4">
        <div className="w-16 h-16 bg-brand-green/10 rounded-full mx-auto flex items-center justify-center mb-2">
          <BookOpen className="text-brand-green" size={32} />
        </div>
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">Travel Guides</h1>
        <p className="text-sm text-brand-stone max-w-md mx-auto">
          ঘোরার আগে জেনে নিন যাতায়াত, খাবার, বাজেট এবং নিরাপত্তার সম্পূর্ণ তথ্য।
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-md mx-auto">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-stone" size={18} />
        <input
          type="text"
          placeholder="জেলা বা বিভাগ খুঁজুন..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-green/40 text-sm shadow-sm"
        />
      </div>

      {/* Guides Grid */}
      {filteredGuides.length > 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGuides.map((place) => (
            <Link 
              key={place.id} 
              to={`/destinations/${place.id}`} 
              className="card p-5 hover:shadow-md transition group border border-transparent hover:border-brand-green/30"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-brand-green/10 text-brand-green text-[10px] font-bold px-2 py-1 rounded">
                  {place.division} বিভাগ
                </span>
              </div>
              <h3 className="text-lg font-bold text-brand-charcoal dark:text-white group-hover:text-brand-green transition">
                {place.name} ট্রাভেল গাইড
              </h3>
              <p className="text-xs text-brand-stone flex items-center gap-1 mt-1">
                <MapPin size={12} /> সেরা সময়: {place.bestTime}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 line-clamp-2">
                {place.desc}
              </p>
              
              <div className="mt-4 pt-3 border-t border-brand-cloud dark:border-gray-800 flex justify-between items-center text-xs">
                <span className="text-brand-stone">গাইডটি দেখুন</span>
                <span className="text-brand-green font-bold text-lg">→</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card p-10 text-center text-brand-stone">
          কোনো গাইড খুঁজে পাওয়া যায়নি।
        </div>
      )}
    </div>
  );
}