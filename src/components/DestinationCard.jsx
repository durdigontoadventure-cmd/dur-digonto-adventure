import { Link } from 'react-router-dom';
import { MapPin, Star, Heart, TrendingUp } from 'lucide-react';

export default function DestinationCard({ place, isSaved, onToggleSave }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden group hover:shadow-md transition-shadow">
      <Link to={`/destinations/${place.id}`} className="block">
        <div className="aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800 relative">
          <img
            src={place.cover || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800'}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            alt={place.name}
            loading="lazy"
          />
          
          {/* Top Badges */}
          <div className="absolute top-2 left-2 right-2 flex justify-between items-start">
            {place.isTrending ? (
              <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1 shadow-sm">
                <TrendingUp size={10} /> Trending
              </span>
            ) : <span></span>}
            
            <button 
              onClick={(e) => { e.preventDefault(); onToggleSave(place.id); }}
              className={`p-1.5 rounded-full backdrop-blur-md transition ${isSaved ? 'bg-red-500 text-white' : 'bg-black/40 text-white hover:bg-black/60'}`}
            >
              <Heart size={14} className={isSaved ? 'fill-white' : ''} />
            </button>
          </div>

          {/* Rating Badge */}
          <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-md flex items-center gap-1 backdrop-blur">
            <Star size={10} className="fill-yellow-400 text-yellow-400" /> {place.rating || '4.5'}
          </div>
        </div>
        
        <div className="p-4">
          <h3 className="font-bold text-lg truncate text-brand-charcoal dark:text-white">{place.name}</h3>
          <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
            <MapPin size={12} className="text-brand-green" /> {place.division} বিভাগ
          </p>
          <p className="text-xs text-gray-400 mt-2 line-clamp-2 leading-relaxed">{place.desc}</p>
        </div>
      </Link>
    </div>
  );
}