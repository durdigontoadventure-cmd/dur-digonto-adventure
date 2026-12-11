import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { 
  Home, Users, Hotel, Calendar, FileText, Settings, 
  LogOut, ShieldCheck, MapPin, Menu, X, Globe, UserCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function AdminLayout() {
  const { logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('লগআউট সফল হয়েছে');
      navigate('/admin-login');
    } catch (error) {
      toast.error('লগআউট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ সাইডবার মেনু আইটেম
  const menuItems = [
    { name: 'Dashboard', path: '/admin', icon: Home },
    { name: 'Users', path: '/admin/users', icon: Users },
    { name: 'Destinations', path: '/admin/destinations', icon: MapPin },
    { name: 'Hotels', path: '/admin/hotels', icon: Hotel },
    { name: 'Events', path: '/admin/events', icon: Calendar },
    { name: 'Blogs', path: '/admin/blogs', icon: FileText },
    { name: 'Reports', path: '/admin/reports', icon: Globe },
    { name: 'Settings', path: '/admin/settings', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden">
      
      {/* ✅ মোবাইল সাইডবার ওভারলে */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      {/* ✅ সাইডবার */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 w-64 bg-brand-navy text-white flex flex-col transition-transform duration-300
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* লোগো সেকশন */}
        <div className="p-6 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <ShieldCheck size={28} className="text-brand-green" />
            <div>
              <h1 className="font-bold text-lg leading-tight">DDA ADMIN</h1>
              <p className="text-[10px] tracking-widest text-brand-green">CONTROL PANEL</p>
            </div>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        {/* মেনু আইটেম */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <p className="text-xs font-semibold text-gray-400 mb-2 px-4 uppercase tracking-wider">Main Menu</p>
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
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <item.icon size={20} /> {item.name}
              </Link>
            );
          })}

          {/* ✅ ইউজার এরিয়া - Switch to User View */}
          <div className="pt-4 mt-4 border-t border-white/10">
            <p className="text-xs font-semibold text-gray-400 mb-2 px-4 uppercase tracking-wider">User Area</p>
            <Link
              to="/"
              onClick={() => setIsSidebarOpen(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-300 hover:bg-white/10 hover:text-white transition"
            >
              <UserCircle size={20} /> Switch to User View
            </Link>
          </div>
        </nav>

        {/* লগআউট বাটন */}
        <div className="p-4 border-t border-white/10">
          <button 
            onClick={handleLogout} 
            className="flex items-center gap-3 px-4 py-3 w-full text-red-400 hover:bg-red-500/10 rounded-xl transition font-medium"
          >
            <LogOut size={20} /> Logout
          </button>
        </div>
      </aside>

      {/* ✅ মেইন কন্টেন্ট এরিয়া */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* মোবাইল হেডার */}
        <header className="lg:hidden bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 p-4 flex items-center justify-between">
          <button onClick={() => setIsSidebarOpen(true)} className="text-gray-600 dark:text-gray-300">
            <Menu size={24} />
          </button>
          <span className="font-bold text-gray-800 dark:text-white">Admin Panel</span>
          <div className="w-6"></div> {/* স্পেসারের জন্য */}
        </header>

        {/* পেজ কন্টেন্ট */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}