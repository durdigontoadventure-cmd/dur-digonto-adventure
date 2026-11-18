import { NavLink, Link } from 'react-router-dom';
import {
  Home, Compass, Map, MapPin, BookOpen, Bookmark, Bell, Settings, PlusCircle, 
  Video, MessageCircle, ShieldAlert, Flag, CheckCircle2, Users, Trophy, Cloud,
  LayoutDashboard, Calculator, Camera, Sparkles, Sliders, Database // ✅ Database আইকন যোগ করা হলো
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

import PostComposer from './PostComposer'; 

const items = [
  { to: '/',              icon: Home,          label: 'Home',           end: true },
  { to: '/explore',       icon: Compass,       label: 'Explore' },
  { to: '/reels',         icon: Video,         label: 'Reels' },
  { to: '/messages',      icon: MessageCircle, label: 'Messages',       auth: true },
  { to: '/tracking',      icon: Map,           label: 'Tracking Map' },
  { to: '/places',        icon: MapPin,        label: 'Places' },
  { to: '/destinations',  icon: MapPin,        label: 'Destinations' },
  { to: '/events',        icon: Users,         label: 'Events',         auth: true },
  { to: '/blog',          icon: BookOpen,      label: 'Blog' },
  { to: '/leaderboard',   icon: Trophy,        label: 'Leaderboard' },
  { to: '/weather',       icon: Cloud,         label: 'Weather' },
  { to: '/journal',       icon: BookOpen,      label: 'Travel Journal', auth: true },
  { to: '/saved',         icon: Bookmark,      label: 'Saved',          auth: true },
  { to: '/notifications', icon: Bell,          label: 'Notifications',  auth: true },
  { to: '/splitter',      icon: Calculator,    label: 'Expense Splitter', auth: true },
  { to: '/challenge',     icon: Camera,        label: 'Photo Challenge',  auth: true },
  { to: '/special',       icon: Sparkles,      label: 'Special Features', auth: true },
];

export default function Sidebar() {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [isComposerOpen, setIsComposerOpen] = useState(false);

  useEffect(() => {
    const handler = () => setOpen((v) => !v);
    window.addEventListener('toggle-sidebar', handler);
    return () => window.removeEventListener('toggle-sidebar', handler);
  }, []);

  const handleCreatePost = () => {
    setIsComposerOpen(true);
    if (window.innerWidth < 1024) setOpen(false);
  };

  return (
    <>
      {open && (
        <div onClick={() => setOpen(false)} className="lg:hidden fixed inset-0 bg-black/50 z-30"></div>
      )}

      <aside
        className={`fixed top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-white dark:bg-brand-navy border-r border-gray-100 dark:border-gray-800 z-30 overflow-y-auto transition-transform ${
          open ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="p-4">
          {user && (
            <Link 
              to={`/profile/${profile?.username || user.uid}`}
              onClick={() => window.innerWidth < 1024 && setOpen(false)}
              className="card p-3 mb-4 flex items-center gap-3 border border-brand-cloud dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition cursor-pointer"
            >
              <img
                src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name || 'DDA'}&background=2E7D32&color=fff`}
                className="w-10 h-10 rounded-full object-cover border-2 border-brand-green"
                alt="Profile"
              />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate text-brand-charcoal dark:text-white">{profile?.name}</p>
                <p className="text-xs text-brand-stone truncate">@{profile?.username || 'user'}</p>
              </div>
            </Link>
          )}

          <button
            disabled={!user}
            onClick={handleCreatePost}
            className="w-full mb-4 flex items-center justify-center gap-2 bg-brand-orange text-white py-3 rounded-xl font-semibold disabled:opacity-50 hover:bg-yellow-600 transition shadow-sm"
          >
            <PlusCircle size={18} /> Create Post
          </button>

          <nav className="space-y-1">
            {items
              .filter((i) => !i.auth || user)
              .map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => window.innerWidth < 1024 && setOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                      isActive 
                        ? 'bg-brand-green text-white shadow-sm' 
                        : 'text-brand-charcoal dark:text-gray-300 hover:bg-brand-cloud dark:hover:bg-gray-800'
                    }`
                  }
                >
                  <item.icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
          </nav>

          {/* ✅ Admin Panel Section */}
          {profile?.role === 'admin' && (
            <div className="mt-4 pt-4 border-t border-brand-cloud dark:border-gray-800 space-y-1">
              <p className="px-3 py-1 text-xs font-bold text-brand-stone uppercase tracking-wider">Admin Panel</p>
              
              <NavLink 
                to="/admin" 
                end
                onClick={() => window.innerWidth < 1024 && setOpen(false)} 
                className={({isActive}) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${isActive ? 'bg-brand-green text-white shadow-sm' : 'text-brand-green hover:bg-brand-green/10'}`}
              >
                <LayoutDashboard size={18} /> Dashboard
              </NavLink>

              <NavLink 
                to="/admin/users" 
                onClick={() => window.innerWidth < 1024 && setOpen(false)} 
                className={({isActive}) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${isActive ? 'bg-brand-orange text-white shadow-sm' : 'text-brand-orange hover:bg-brand-orange/10'}`}
              >
                <Users size={18} /> Users
              </NavLink>
              
              <NavLink 
                to="/admin/hotels" 
                onClick={() => window.innerWidth < 1024 && setOpen(false)} 
                className={({isActive}) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${isActive ? 'bg-brand-orange text-white' : 'text-brand-orange hover:bg-brand-orange/10'}`}
              >
                <ShieldAlert size={18} /> Hotels
              </NavLink>
              
              <NavLink 
                to="/admin/blogs" 
                onClick={() => window.innerWidth < 1024 && setOpen(false)} 
                className={({isActive}) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${isActive ? 'bg-brand-orange text-white' : 'text-brand-orange hover:bg-brand-orange/10'}`}
              >
                <BookOpen size={18} /> Blogs
              </NavLink>
              
              <NavLink 
                to="/admin/reports" 
                onClick={() => window.innerWidth < 1024 && setOpen(false)} 
                className={({isActive}) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${isActive ? 'bg-brand-orange text-white' : 'text-brand-orange hover:bg-brand-orange/10'}`}
              >
                <Flag size={18} /> Reports
              </NavLink>
              
              <NavLink 
                to="/admin/verify" 
                onClick={() => window.innerWidth < 1024 && setOpen(false)} 
                className={({isActive}) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${isActive ? 'bg-brand-orange text-white' : 'text-brand-orange hover:bg-brand-orange/10'}`}
              >
                <CheckCircle2 size={18} /> Verify Users
              </NavLink>

              {/* ✅ নতুন Data Manager লিংক */}
              <NavLink 
                to="/admin/data" 
                onClick={() => window.innerWidth < 1024 && setOpen(false)} 
                className={({isActive}) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${isActive ? 'bg-brand-orange text-white' : 'text-brand-orange hover:bg-brand-orange/10'}`}
              >
                <Database size={18} /> Data Manager
              </NavLink>

              <NavLink 
                to="/admin/control" 
                onClick={() => window.innerWidth < 1024 && setOpen(false)} 
                className={({isActive}) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${isActive ? 'bg-brand-orange text-white' : 'text-brand-orange hover:bg-brand-orange/10'}`}
              >
                <Sliders size={18} /> Control Center
              </NavLink>

              <NavLink 
                to="/admin/settings" 
                onClick={() => window.innerWidth < 1024 && setOpen(false)} 
                className={({isActive}) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${isActive ? 'bg-brand-orange text-white' : 'text-brand-orange hover:bg-brand-orange/10'}`}
              >
                <Settings size={18} /> System Settings
              </NavLink>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-brand-cloud dark:border-gray-800">
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive 
                    ? 'bg-brand-green text-white shadow-sm' 
                    : 'text-brand-charcoal dark:text-gray-300 hover:bg-brand-cloud dark:hover:bg-gray-800'
                }`
              }
            >
              <Settings size={18} /> Settings
            </NavLink>
          </div>
        </div>
      </aside>

      {isComposerOpen && (
        <PostComposer onClose={() => setIsComposerOpen(false)} />
      )}
    </>
  );
}