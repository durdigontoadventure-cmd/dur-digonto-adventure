import { NavLink, useLocation } from 'react-router-dom';
import { Home, Search, Map, Briefcase, User, Bookmark } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function BottomNav() {
  const { user, profile } = useAuth();
  const location = useLocation();

  const items = [
    { to: '/',          icon: Home,      label: 'Home' },
    { to: '/explore',   icon: Search,    label: 'Explore' },
    { to: '/tracking',  icon: Map,       label: 'Trips', center: true }, // ✅ মাঝখানে বড় বাটন
    { to: '/saved',     icon: Bookmark,  label: 'Saved', auth: true },   // ✅ Saved যোগ করা হয়েছে
    { to: '/journal',   icon: Briefcase, label: 'Bookings', auth: true },
    {
      to: user ? `/profile/${profile?.username || user.uid}` : '/login',
      icon: User,
      label: 'Profile',
    },
  ];

  // ✅ লগইন না থাকলে auth-প্রয়োজনীয় আইটেম ফিল্টার করে দেবে
  const visibleItems = items.filter((item) => !item.auth || user);

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 flex justify-around items-center py-2 z-40 pb-safe">
      {visibleItems.map((item, i) => {
        const Icon = item.icon;
        const isActive = item.to && location.pathname === item.to;

        if (item.center) {
          return (
            <NavLink key={i} to={item.to} className="relative -top-4">
              <div className="w-14 h-14 bg-brand-green rounded-full flex items-center justify-center shadow-lg border-4 border-white">
                <Icon size={24} className="text-white" />
              </div>
              <span className="text-[10px] font-bold text-brand-green text-center block mt-1">{item.label}</span>
            </NavLink>
          );
        }

        return (
          <NavLink key={i} to={item.to} className="flex flex-col items-center p-2">
            <Icon size={22} className={isActive ? 'text-brand-green' : 'text-gray-400'} />
            <span className={`text-[10px] mt-1 font-medium ${isActive ? 'text-brand-green' : 'text-gray-500'}`}>
              {item.label}
            </span>
          </NavLink>
        );
      })}
    </nav>
  );
}