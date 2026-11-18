import { Link } from 'react-router-dom';
import { TrendingUp, MapPin, Users, Compass } from 'lucide-react';

export default function RightSidebar() {
  const trending = ['Sajek', 'Bandarban', 'Trekking', 'Camping', 'Sundarban', 'Ratargul'];
  const places = ['সাজেক ভ্যালি', 'বান্দরবান', 'সুন্দরবন', 'জাফলং', 'সেন্ট মার্টিন'];

  return (
    <div className="space-y-4 sticky top-20">
      {/* Trending */}
      <div className="card p-4">
        <h3 className="font-bold flex items-center gap-2 mb-3 text-sm">
          <TrendingUp size={16} className="text-dda-orange" /> ট্রেন্ডিং
        </h3>
        <div className="flex flex-wrap gap-2">
          {trending.map((tag) => (
            <Link
              key={tag}
              to={`/explore?q=${tag}`}
              className="text-xs bg-gray-100 dark:bg-gray-800 px-3 py-1.5 rounded-full hover:bg-dda-green hover:text-white transition"
            >
              #{tag}
            </Link>
          ))}
        </div>
      </div>

      {/* Popular Places */}
      <div className="card p-4">
        <h3 className="font-bold flex items-center gap-2 mb-3 text-sm">
          <MapPin size={16} className="text-dda-green" /> জনপ্রিয় স্থান
        </h3>
        <ul className="space-y-2.5 text-sm">
          {places.map((p) => (
            <li key={p}>
              <Link
                to="/destinations"
                className="hover:text-dda-green transition flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-dda-green"></span>
                {p}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          to="/destinations"
          className="text-xs text-dda-green font-semibold mt-3 inline-flex items-center gap-1"
        >
          সব দেখুন <Compass size={12} />
        </Link>
      </div>

      {/* Community */}
      <div className="card p-4">
        <h3 className="font-bold flex items-center gap-2 mb-3 text-sm">
          <Users size={16} className="text-blue-500" /> কমিউনিটি
        </h3>
        <p className="text-xs text-gray-500">
          আরও ট্রাভেলার খুঁজে দেখুন{' '}
          <Link to="/explore" className="text-dda-green font-semibold">
            Explore
          </Link>{' '}
          থেকে।
        </p>
      </div>

      <p className="text-xs text-gray-400 px-2 text-center">
        © {new Date().getFullYear()} Dur Digonto Adventure
      </p>
    </div>
  );
}