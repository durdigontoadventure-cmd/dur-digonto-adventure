import { NavLink, Link } from 'react-router-dom';
import { 
  LayoutDashboard, Users, Hotel, FileText, AlertTriangle, 
  ShieldCheck, MapPin, Database, Settings, LogOut, 
  Compass, Mountain, Map, Calendar, Trophy, PenTool, 
  CloudSun, BookOpen, Heart, MessageSquare, Video, 
  Navigation, Wallet, Camera, Sparkles
} from 'lucide-react';
import { auth } from '../firebase/config'; // Firebase auth ইমপোর্ট
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function AdminSidebar({ isOpen, toggleSidebar }) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success('Logged out successfully');
      navigate('/login');
    } catch (error) {
      toast.error('Failed to log out');
    }
  };

  // ✅ মেনু লিংক তৈরি করার জন্য উন্নত কাস্টম কম্পোনেন্ট
  const SidebarLink = ({ to, icon: Icon, label, end = false }) => (
    <NavLink
      to={to}
      end={end}
      onClick={() => { if(window.innerWidth < 1024) toggleSidebar(); }}
      className={({ isActive }) =>
        `flex items-center justify-between px-3 py-2.5 rounded-lg transition-all duration-200 group border-l-4 ${
          isActive 
            ? 'bg-green-600/10 border-green-500 text-green-400 font-semibold' 
            : 'border-transparent text-gray-400 hover:bg-gray-800 hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <div className="flex items-center gap-3">
            <Icon size={18} className={`${isActive ? 'text-green-400' : 'text-gray-400 group-hover:text-white'} transition-colors`} />
            <span className="text-sm">{label}</span>
          </div>
          {/* অ্যাক্টিভ থাকলে ডানদিকে একটি ছোট তীর (Arrow) দেখাবে */}
          {isActive && (
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)]"></div>
          )}
        </>
      )}
    </NavLink>
  );

  return (
    <>
      {/* মোবাইলের জন্য ওভারলে */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={toggleSidebar}
        ></div>
      )}

      {/* সাইডবার কন্টেইনার */}
      <aside className={`
        fixed top-0 left-0 z-50 h-screen w-64 bg-[#0B1527] text-white flex flex-col transition-transform duration-300 ease-in-out shadow-2xl
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        border-r border-gray-800
      `}>
        
        {/* Brand / Logo Area */}
        <div className="h-16 flex items-center px-6 border-b border-gray-800 bg-[#0B1527]">
          <Link to="/admin" className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-green-500 to-green-700 p-2 rounded-lg shadow-lg">
              <Compass size={20} className="text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight tracking-wide text-white">DDA ADMIN</h1>
              <p className="text-[10px] text-green-400 font-medium tracking-wider">CONTROL PANEL</p>
            </div>
          </Link>
        </div>

        {/* Scrollable Menu Area */}
        <div className="flex-1 overflow-y-auto py-5 px-3 space-y-6 custom-scrollbar">
          
          {/* Main App Links */}
          <div>
            <p className="px-4 text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-3">Main Menu</p>
            <div className="space-y-1">
              <SidebarLink to="/" icon={MapPin} label="Home" end />
              <SidebarLink to="/explore" icon={Compass} label="Explore" />
              <SidebarLink to="/reels" icon={Video} label="Reels" />
              <SidebarLink to="/messages" icon={MessageSquare} label="Messages" />
              <SidebarLink to="/tracking" icon={Navigation} label="Tracking Map" />
              <SidebarLink to="/places" icon={Mountain} label="Places" />
              <SidebarLink to="/destinations" icon={Map} label="Destinations" />
              <SidebarLink to="/events" icon={Calendar} label="Events" />
              <SidebarLink to="/blog" icon={PenTool} label="Blog" />
              <SidebarLink to="/leaderboard" icon={Trophy} label="Leaderboard" />
              <SidebarLink to="/weather" icon={CloudSun} label="Weather" />
              <SidebarLink to="/journal" icon={BookOpen} label="Travel Journal" />
              <SidebarLink to="/saved" icon={Heart} label="Saved" />
              <SidebarLink to="/splitter" icon={Wallet} label="Expense Splitter" />
              <SidebarLink to="/challenge" icon={Camera} label="Photo Challenge" />
              <SidebarLink to="/special" icon={Sparkles} label="Special Features" />
            </div>
          </div>

          {/* Admin Panel Links */}
          <div>
            <p className="px-4 text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-3">Admin Panel</p>
            <div className="space-y-1">
              <SidebarLink to="/admin" icon={LayoutDashboard} label="Dashboard" end />
              <SidebarLink to="/admin/users" icon={Users} label="Users" />
              <SidebarLink to="/admin/hotels" icon={Hotel} label="Hotels" />
              
              {/* ✅ নতুন যোগ করা Manage Events মেনু */}
              <SidebarLink to="/admin/events" icon={Calendar} label="Manage Events" />
              
              <SidebarLink to="/admin/blogs" icon={FileText} label="Blogs" />
              <SidebarLink to="/admin/reports" icon={AlertTriangle} label="Reports" />
              <SidebarLink to="/admin/verify" icon={ShieldCheck} label="Verify Users" />
              <SidebarLink to="/admin/destinations" icon={MapPin} label="Approve Destinations" />
              <SidebarLink to="/admin/data" icon={Database} label="Data Manager" />
              <SidebarLink to="/admin/control" icon={Settings} label="Control Center" />
              <SidebarLink to="/admin/settings" icon={Settings} label="System Settings" />
            </div>
          </div>

        </div>

        {/* Bottom Actions (Logout) */}
        <div className="p-4 border-t border-gray-800 bg-[#0B1527]">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-500/10 text-red-500 hover:bg-red-600 hover:text-white rounded-xl transition-all duration-200 font-semibold text-sm border border-red-500/20 hover:border-red-600"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>

      </aside>
    </>
  );
}