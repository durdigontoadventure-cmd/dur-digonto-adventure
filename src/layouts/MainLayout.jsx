import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  Home, Compass, Video, MessageCircle, Map, MapPin, Building2, 
  Calendar, BookOpen, Trophy, Cloud, Menu, X, Bell, Sun, Moon,
  LogOut, User, Settings, Heart, Hotel, Users, History, Sparkles, Camera
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';

export default function MainLayout() {
  const { user, profile, logout } = useAuth();
  // ✅ ThemeContext অনুযায়ী Fallback রাখা হলো
  const { theme, toggleTheme, dark, toggle } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const isDark = theme ? theme === 'dark' : dark;
  const handleToggleTheme = toggleTheme || toggle;

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('লগআউট সফল হয়েছে');
      navigate('/login');
    } catch (error) {
      toast.error('লগআউট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ ইউজার সাইডবার মেনু আইটেম (নতুন ৪টি যোগ করা হয়েছে)
  const menuItems = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Explore', path: '/explore', icon: Compass },
    { name: 'Reels', path: '/reels', icon: Video },
    { name: 'Messages', path: '/messages', icon: MessageCircle },
    { name: 'Groups', path: '/groups', icon: Users },
    { name: 'Friend Requests', path: '/friend-requests', icon: Users },
    { name: 'Tracking Map', path: '/tracking', icon: Map },
    { name: 'Tracking History', path: '/tracking/history', icon: History }, // ✅ নতুন
    { name: 'Travel Journal', path: '/journal', icon: BookOpen },           // ✅ নতুন
    { name: 'Places', path: '/places', icon: MapPin },
    { name: 'Hotels', path: '/hotels', icon: Building2 },
    { name: 'Destinations', path: '/destinations', icon: MapPin },
    { name: 'Events', path: '/events', icon: Calendar },
    { name: 'Blog', path: '/blog', icon: BookOpen },
    { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
    { name: 'Weather', path: '/weather', icon: Cloud },
    { name: 'Saved', path: '/saved', icon: Heart },
    { name: 'Photo Challenge', path: '/challenge', icon: Camera },          // ✅ নতুন
    { name: 'Special Features', path: '/special', icon: Sparkles },         // ✅ নতুন
  ];

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy">
      
      {/* Top Navbar */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          
          {/* Left: Menu + Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
            >
              <Menu size={24} />
            </button>
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo.svg" alt="Logo" className="w-8 h-8" />
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-brand-charcoal dark:text-white leading-none">DDA</h1>
                <p className="text-[10px] text-brand-green font-semibold">Dur Digonto</p>
              </div>
            </Link>
          </div>

          {/* Center: Search */}
          <div className="flex-1 max-w-md mx-4 hidden md:block">
            <div className="relative">
              <input
                type="text"
                placeholder="Search places, hashtags..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
              />
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleTheme}
              className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <Link
              to="/notifications"
              className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg relative"
            >
              <Bell size={20} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            </Link>
            <Link to={`/profile/${profile?.username || user?.uid}`} className="flex items-center gap-2">
              <img
                src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name || 'User'}&background=16a34a&color=fff`}
                alt=""
                className="w-9 h-9 rounded-full object-cover border-2 border-brand-green"
              />
            </Link>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside className={`
        fixed top-16 left-0 bottom-0 z-30 w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 overflow-y-auto transition-transform duration-300
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <nav className="p-4 space-y-1">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                onClick={() => setIsSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition ${
                  isActive
                    ? 'bg-brand-green text-white font-semibold shadow-md'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <item.icon size={20} /> {item.name}
              </Link>
            );
          })}

          {/* User Actions */}
          <div className="pt-4 mt-4 border-t border-gray-200 dark:border-gray-800 space-y-1">
            <Link
              to="/settings"
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            >
              <Settings size={20} /> Settings
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-3 w-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition font-medium"
            >
              <LogOut size={20} /> Logout
            </button>
          </div>
        </nav>
      </aside>

      {/* Overlay for mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="lg:ml-64 pt-16 min-h-screen">
        <Outlet />
      </main>
    </div>
  );
}