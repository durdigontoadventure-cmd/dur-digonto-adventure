import { Link } from 'react-router-dom';
import { Calendar, MapPin, Wallet, Star } from 'lucide-react';
import { formatDate } from '../lib/dateUtils';

export default function JournalCard({ journal }) {
  const totalExpense = (Number(journal.transportCost) || 0) + 
                       (Number(journal.hotelCost) || 0) + 
                       (Number(journal.foodCost) || 0) + 
                       (Number(journal.ticketCost) || 0) + 
                       (Number(journal.otherCost) || 0);

  return (
    <Link to={`/journal/${journal.id}`} className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 hover:-translate-y-1 transition duration-300 block">
      {/* Cover Image */}
      <div className="h-48 relative bg-gray-100 dark:bg-gray-800 overflow-hidden">
        <img
          src={journal.cover || 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800'}
          className="w-full h-full object-cover hover:scale-105 transition duration-500"
          alt={journal.title}
        />
        <div className="absolute top-3 right-3 bg-black/60 backdrop-blur text-white text-xs px-2.5 py-1.5 rounded-full flex items-center gap-1 font-semibold">
          <Wallet size={12} /> ৳{totalExpense}
        </div>
        {journal.rating && (
          <div className="absolute bottom-3 left-3 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-1 rounded-md flex items-center gap-1">
            <Star size={12} className="fill-yellow-900" /> {journal.rating}.0
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-bold text-lg text-brand-charcoal dark:text-white truncate mb-2">{journal.title}</h3>
        
        <div className="space-y-1.5 text-xs text-gray-500">
          {journal.place && (
            <p className="flex items-center gap-1.5 truncate">
              <MapPin size={14} className="text-brand-green" /> {journal.place}
            </p>
          )}
          <p className="flex items-center gap-1.5">
            <Calendar size={14} className="text-brand-orange" />
            {formatDate(journal.startDate)} {journal.endDate ? `- ${formatDate(journal.endDate)}` : ''}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t dark:border-gray-800 flex justify-between items-center text-xs">
          <span className="text-gray-500">{journal.days?.length || 0} দিনের ডায়েরি</span>
          <span className="text-brand-green font-bold hover:underline">বিস্তারিত দেখুন →</span>
        </div>
      </div>
    </Link>
  );
}