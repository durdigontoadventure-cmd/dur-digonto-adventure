import { useState } from 'react';
import { 
  Wallet, LayoutTemplate, ToggleLeft, BarChart3, LifeBuoy, 
  Users, CheckCircle2, XCircle, Search, ArrowUpRight, ArrowDownRight,
  Plus, Trash2, Send, Shield, UserCheck
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function ControlCenter() {
  const [activeTab, setActiveTab] = useState('finance');

  // 💰 ১. Finance Data
  const [bookings, setBookings] = useState([
    { id: 'B-102', user: 'Mamun', item: 'Cox\'s Bazar Hotel', amount: 4500, status: 'Confirmed' },
    { id: 'B-103', user: 'Jamal', item: 'Sajek Tour Package', amount: 8000, status: 'Pending' },
  ]);

  // 🗂️ ২. Dynamic Content State
  const [banners, setBanners] = useState([
    { id: 1, title: 'Winter Season Offer', active: true },
    { id: 2, title: 'Sundarban Trekking', active: false },
  ]);
  const [newBanner, setNewBanner] = useState('');

  // ⚙️ ৩. Feature Flags State
  const [features, setFeatures] = useState({
    reels: true,
    messages: true,
    leaderboard: true,
    tripSplitter: false,
  });

  // 📊 ৪. Analytics Data
  const analyticsData = {
    revenue: { value: '৳ ১২,৪৫০', trend: '+১২%' },
    users: { value: '১,২৪৫', trend: '+৮%' },
    topSearches: ['Sajek', 'Cox\'s Bazar', 'Bandarban', 'Sundarban'],
  };

  // 🎧 ৫. Support Desk State
  const [tickets, setTickets] = useState([
    { id: 1, user: 'Rahim', subject: 'Payment failed but money deducted', status: 'Open' },
    { id: 2, user: 'Nusrat', subject: 'How to cancel booking?', status: 'Open' },
  ]);

  // 🛡️ ৬. Role Management State
  const [users, setUsers] = useState([
    { id: '0B0y...', name: 'Mamun (You)', role: 'admin' },
    { id: 'MlcC...', name: 'Jamal', role: 'user' },
    { id: 'rN70...', name: 'Nusrat', role: 'moderator' },
  ]);

  // Handlers
  const handleAddBanner = (e) => {
    e.preventDefault();
    if (!newBanner) return;
    setBanners([...banners, { id: Date.now(), title: newBanner, active: true }]);
    setNewBanner('');
    toast.success('Banner Added!');
  };

  const toggleFeature = (key) => {
    setFeatures({ ...features, [key]: !features[key] });
    toast.success(`${key} feature toggled!`);
  };

  const updateRole = (id, newRole) => {
    setUsers(users.map(u => u.id === id ? { ...u, role: newRole } : u));
    toast.success('User role updated!');
  };

  const resolveTicket = (id) => {
    setTickets(tickets.filter(t => t.id !== id));
    toast.success('Ticket Resolved!');
  };

  const tabs = [
    { id: 'finance', label: 'Finance & Bookings', icon: Wallet },
    { id: 'content', label: 'Dynamic Content', icon: LayoutTemplate },
    { id: 'flags', label: 'Feature Flags', icon: ToggleLeft },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'support', label: 'Support Desk', icon: LifeBuoy },
    { id: 'roles', label: 'Role Management', icon: Shield },
  ];

  return (
    <div className="max-w-6xl mx-auto p-4 pt-20 pb-24 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">Admin Control Center</h1>
        <p className="text-sm text-brand-stone mt-1">অ্যাপের সব অ্যাডভান্স ফিচার এক জায়গা থেকে কন্ট্রোল করুন</p>
      </div>

      {/* Tabs Navigation */}
      <div className="flex overflow-x-auto hide-scrollbar gap-2 border-b border-gray-200 dark:border-gray-800 pb-2">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition ${
              activeTab === tab.id 
                ? 'bg-brand-green text-white shadow-sm' 
                : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
          >
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm min-h-[50vh]">
        
        {/* 📌 ১. Finance & Bookings */}
        {activeTab === 'finance' && (
          <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-200 dark:border-green-800">
                <p className="text-xs text-green-600 dark:text-green-400 font-bold uppercase">Total Revenue</p>
                <h3 className="text-3xl font-bold text-brand-charcoal dark:text-white mt-1">৳ ১২,৪৫০</h3>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800">
                <p className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase">Active Bookings</p>
                <h3 className="text-3xl font-bold text-brand-charcoal dark:text-white mt-1">৮ টি</h3>
              </div>
            </div>
            <h2 className="text-lg font-bold text-brand-charcoal dark:text-white">Recent Bookings</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800 text-xs text-gray-500 uppercase">
                    <th className="py-3 px-2">Booking ID</th>
                    <th className="py-3 px-2">User</th>
                    <th className="py-3 px-2">Item</th>
                    <th className="py-3 px-2">Amount</th>
                    <th className="py-3 px-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map(b => (
                    <tr key={b.id} className="border-b border-gray-50 dark:border-gray-800 text-sm">
                      <td className="py-3 px-2 font-mono">{b.id}</td>
                      <td className="py-3 px-2 font-semibold">{b.user}</td>
                      <td className="py-3 px-2">{b.item}</td>
                      <td className="py-3 px-2">৳{b.amount}</td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${b.status === 'Confirmed' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>{b.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 📌 ২. Dynamic Content */}
        {activeTab === 'content' && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-lg font-bold text-brand-charcoal dark:text-white">Home Banners</h2>
            <form onSubmit={handleAddBanner} className="flex gap-2 max-w-md">
              <input type="text" placeholder="New banner title..." value={newBanner} onChange={e => setNewBanner(e.target.value)} className="input flex-1" />
              <button type="submit" className="bg-brand-green text-white px-4 rounded-xl font-bold"><Plus size={18}/></button>
            </form>
            <div className="space-y-3 mt-4">
              {banners.map(banner => (
                <div key={banner.id} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <p className="font-semibold text-sm text-brand-charcoal dark:text-white">{banner.title}</p>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold ${banner.active ? 'text-green-500' : 'text-gray-400'}`}>{banner.active ? 'Active' : 'Inactive'}</span>
                    <button onClick={() => setBanners(banners.filter(b => b.id !== banner.id))} className="text-red-500 hover:bg-red-50 p-2 rounded-lg"><Trash2 size={16}/></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 📌 ৩. Feature Flags */}
        {activeTab === 'flags' && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-lg font-bold text-brand-charcoal dark:text-white">Toggle App Features</h2>
            <div className="space-y-3 max-w-lg">
              {Object.keys(features).map(feature => (
                <div key={feature} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div>
                    <h3 className="font-bold text-sm capitalize text-brand-charcoal dark:text-white">{feature}</h3>
                    <p className="text-xs text-gray-500">Turn ON/OFF this feature for all users.</p>
                  </div>
                  <button 
                    onClick={() => toggleFeature(feature)}
                    className={`w-12 h-6 rounded-full transition relative ${features[feature] ? 'bg-brand-green' : 'bg-gray-300 dark:bg-gray-600'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition ${features[feature] ? 'left-6.5' : 'left-0.5'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 📌 ৪. Analytics */}
        {activeTab === 'analytics' && (
          <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 border border-gray-100 dark:border-gray-800 rounded-xl">
                <p className="text-xs text-gray-500 font-bold uppercase">Total Users</p>
                <h3 className="text-3xl font-bold text-brand-charcoal dark:text-white mt-1">{analyticsData.users.value}</h3>
                <p className="text-xs text-green-500 flex items-center gap-1 mt-2"><ArrowUpRight size={14}/> {analyticsData.users.trend} this week</p>
              </div>
              <div className="p-4 border border-gray-100 dark:border-gray-800 rounded-xl">
                <p className="text-xs text-gray-500 font-bold uppercase">Monthly Revenue</p>
                <h3 className="text-3xl font-bold text-brand-charcoal dark:text-white mt-1">{analyticsData.revenue.value}</h3>
                <p className="text-xs text-green-500 flex items-center gap-1 mt-2"><ArrowUpRight size={14}/> {analyticsData.revenue.trend} vs last month</p>
              </div>
            </div>
            <div>
              <h3 className="font-bold text-brand-charcoal dark:text-white mb-3 flex items-center gap-2"><Search size={18}/> Top Search Trends</h3>
              <div className="flex flex-wrap gap-2">
                {analyticsData.topSearches.map(s => (
                  <span key={s} className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-full text-sm font-semibold">{s}</span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 📌 ৫. Support Desk */}
        {activeTab === 'support' && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-lg font-bold text-brand-charcoal dark:text-white">Open Support Tickets</h2>
            <div className="space-y-3">
              {tickets.length === 0 ? <p className="text-sm text-gray-500">No open tickets.</p> : tickets.map(t => (
                <div key={t.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-xl flex justify-between items-center">
                  <div>
                    <p className="font-bold text-sm text-brand-charcoal dark:text-white">{t.user}</p>
                    <p className="text-xs text-gray-500 mt-1">{t.subject}</p>
                  </div>
                  <button onClick={() => resolveTicket(t.id)} className="bg-brand-green text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-green-800">Reply & Resolve</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 📌 ৬. Role Management */}
        {activeTab === 'roles' && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-lg font-bold text-brand-charcoal dark:text-white">Manage User Roles</h2>
            <div className="space-y-3">
              {users.map(u => (
                <div key={u.id} className="flex justify-between items-center p-4 border border-gray-100 dark:border-gray-800 rounded-xl">
                  <div>
                    <p className="font-bold text-sm text-brand-charcoal dark:text-white">{u.name}</p>
                    <p className="text-xs font-mono text-gray-500">{u.id}</p>
                  </div>
                  <select 
                    value={u.role} 
                    onChange={(e) => updateRole(u.id, e.target.value)}
                    className={`p-2 rounded-lg text-xs font-bold border outline-none ${
                      u.role === 'admin' ? 'bg-red-50 text-red-600 border-red-200' : 
                      u.role === 'moderator' ? 'bg-purple-50 text-purple-600 border-purple-200' : 
                      'bg-gray-50 text-gray-600 border-gray-200'
                    }`}
                  >
                    <option value="user">User</option>
                    <option value="moderator">Moderator</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}