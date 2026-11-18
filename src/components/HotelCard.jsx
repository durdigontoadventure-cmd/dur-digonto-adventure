import { Link } from 'react-router-dom';
import { MapPin, Star, Wifi, Car, BedDouble } from 'lucide-react';

export default function HotelCard({ hotel }) {
  return (
    <Link to={`/hotels/${hotel.id}`} className="card overflow-hidden group block">
      <div className="aspect-video relative overflow-hidden bg-gray-100">
        <img src={hotel.image} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" alt={hotel.name} />
        <div className="absolute top-3 left-3 bg-black/60 backdrop-blur text-white text-xs px-2.5 py-1 rounded-md">
          {hotel.type}
        </div>
        <div className="absolute top-3 right-3 bg-black/60 backdrop-blur text-white text-xs px-2 py-1 rounded-md flex items-center gap-1">
          <Star size={12} className="text-brand-orange fill-brand-orange" /> {hotel.rating}
        </div>
      </div>
      
      <div className="p-4">
        <h3 className="font-bold text-lg text-brand-charcoal dark:text-white truncate">{hotel.name}</h3>
        <p className="text-xs text-brand-stone flex items-center gap-1 mt-1">
          <MapPin size={12} /> {hotel.area}, {hotel.district}
        </p>

        <div className="flex gap-2 mt-3 text-xs text-brand-stone">
          <span className="flex items-center gap-1 bg-brand-cloud dark:bg-gray-800 px-2 py-1 rounded">
            <Wifi size={12} /> Wi-Fi
          </span>
          <span className="flex items-center gap-1 bg-brand-cloud dark:bg-gray-800 px-2 py-1 rounded">
            <Car size={12} /> Parking
          </span>
        </div>

        <div className="mt-4 pt-3 border-t border-brand-cloud dark:border-gray-800 flex justify-between items-end">
          <div>
            <p className="text-[10px] text-brand-stone">আনুমানিক মূল্য</p>
            <p className="font-bold text-brand-green text-lg">৳ {hotel.price} <span className="text-xs text-brand-stone font-normal">/ রাত</span></p>
          </div>
          <span className="text-xs font-semibold text-brand-green group-hover:underline">View Details →</span>
        </div>
      </div>
    </Link>
  );
}