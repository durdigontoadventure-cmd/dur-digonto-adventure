import { Link, useNavigate } from 'react-router-dom';
import { Search, Menu, Moon, Sun, LogOut, Bell, Heart } from 'lucide-react';
import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { logout } from '../firebase/auth';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { user, profile } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch unread notifications count
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'notifications'),
      where('receiverId', '==', user.uid),
      where('read', '==', false)
    );
    
    const unsub = onSnapshot(q, (snap) => {
      setUnreadCount(snap.size);
    }, (err) => console.error('Badge error:', err));

    return unsub;
  }, [user]);

  const handleLogout = async () => {
    await logout();
    toast.success('লগআউট সফল');
    navigate('/login');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) navigate(`/explore?q=${search.trim()}`);
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
    window.dispatchEvent(new CustomEvent('toggle-sidebar'));
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-white/95 dark:bg-brand-navy/95 backdrop-blur border-b border-gray-100 dark:border-gray-800">
      <div className="flex items-center justify-between px-4 h-16">
        {/* Left: Menu + Logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg text-brand-charcoal dark:text-white"
          >
            <Menu size={20} />
          </button>
          <Link to="/" className="flex items-center gap-2">
            <img src="/logo.svg" alt="DDA" className="w-9 h-9" />
            <div className="hidden sm:block">
              <p className="font-extrabold text-brand-green leading-none">DDA</p>
              <p className="text-[10px] text-brand-stone leading-none">Dur Digonto</p>
            </div>
          </Link>
        </div>

        {/* Center: Search */}
        <form
          onSubmit={handleSearch}
          className="hidden md:flex flex-1 max-w-md mx-6"
        >
          <div className="relative w-full">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-stone"
              size={16}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search places, hashtags..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-brand-cloud dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-green/40 text-sm text-brand-charcoal dark:text-white"
            />
          </div>
        </form>

        {/* Right: Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={toggle}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg text-brand-charcoal dark:text-white"
            title="Theme"
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {user ? (
            <>
              {/* ✅ Notification Bell with Wiggle Animation */}
              <Link
                to="/notifications"
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg relative hover-wiggle text-brand-charcoal dark:text-white"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-brand-orange text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              <div className="relative">
                <button onClick={() => setMenuOpen(!menuOpen)}>
                  <img
                    src={
                      profile?.avatar ||
                      `https://ui-avatars.com/api/?name=${profile?.name || 'DDA'}&background=2E7D32&color=fff`
                    }
                    className="w-9 h-9 rounded-full object-cover border-2 border-brand-green"
                    alt="avatar"
                  />
                </button>

                {menuOpen && (
                  <>
                    <div
                      onClick={() => setMenuOpen(false)}
                      className="fixed inset-0 z-10"
                    ></div>
                    <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-900 rounded-xl shadow-lg border dark:border-gray-800 overflow-hidden z-20">
                      <div className="px-4 py-3 border-b dark:border-gray-800">
                        <p className="font-semibold text-sm truncate text-brand-charcoal dark:text-white">{profile?.name}</p>
                        <p className="text-xs text-brand-stone truncate">
                          @{profile?.username || 'user'}
                        </p>
                      </div>
                      <Link
                        to={`/profile/${profile?.username || user.uid}`}
                        className="block px-4 py-2.5 hover:bg-brand-cloud dark:hover:bg-gray-800 text-sm text-brand-charcoal dark:text-white"
                        onClick={() => setMenuOpen(false)}
                      >
                        👤 প্রোফাইল
                      </Link>
                      <Link
                        to="/profile/edit"
                        className="block px-4 py-2.5 hover:bg-brand-cloud dark:hover:bg-gray-800 text-sm text-brand-charcoal dark:text-white"
                        onClick={() => setMenuOpen(false)}
                      >
                        ✏️ এডিট প্রোফাইল
                      </Link>
                      {/* ✅ Saved মেনু আইটেম */}
                      <Link
                        to="/saved"
                        className="flex items-center gap-2 px-4 py-2.5 hover:bg-brand-cloud dark:hover:bg-gray-800 text-sm text-brand-charcoal dark:text-white"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Heart size={14} className="text-red-500" /> সেভ করা
                      </Link>
                      <Link
                        to="/settings"
                        className="block px-4 py-2.5 hover:bg-brand-cloud dark:hover:bg-gray-800 text-sm text-brand-charcoal dark:text-white"
                        onClick={() => setMenuOpen(false)}
                      >
                        ⚙️ সেটিংস
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2.5 hover:bg-red-50 dark:hover:bg-red-900/20 text-sm text-red-500 flex items-center gap-2"
                      >
                        <LogOut size={14} /> লগআউট
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <Link to="/login" className="btn-primary text-sm py-2 px-4">
              লগইন
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}