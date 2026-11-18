import { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Search, Loader2, CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // ✅ সব ইউজার রিয়েল-টাইমে লোড
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, []);

  // ✅ ভেরিফাই টগল
  const toggleVerify = async (userId, currentStatus) => {
    try {
      await updateDoc(doc(db, 'users', userId), { verified: !currentStatus });
      toast.success(currentStatus ? 'ভেরিফিকেশন বাতিল করা হয়েছে' : 'ইউজার ভেরিফাই করা হয়েছে!');
    } catch (error) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // ✅ ব্যান / আনব্যান
  const toggleBan = async (userId, currentStatus) => {
    try {
      await updateDoc(doc(db, 'users', userId), { isBanned: !currentStatus });
      toast.success(currentStatus ? 'ইউজার আনব্যান করা হয়েছে' : 'ইউজার ব্যান করা হয়েছে!');
    } catch (error) {
      toast.error('সমস্যা হয়েছে');
    }
  };

  // সার্চ ফিল্টার
  const filteredUsers = users.filter(u => 
    u.name?.toLowerCase().includes(search.toLowerCase()) || 
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.username?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={40} /></div>;

  return (
    <div className="max-w-6xl mx-auto p-4 pt-20 pb-24 space-y-6">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">User Management</h1>
          <p className="text-sm text-brand-stone mt-1">মোট {users.length} জন ইউজার আছে</p>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-stone" size={18} />
          <input 
            type="text" 
            placeholder="নাম, ইমেইল বা ইউজারনেম..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-sm outline-none focus:border-brand-green shadow-sm"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
                <th className="p-4 text-xs font-bold text-brand-stone uppercase">User</th>
                <th className="p-4 text-xs font-bold text-brand-stone uppercase">Role</th>
                <th className="p-4 text-xs font-bold text-brand-stone uppercase">Status</th>
                <th className="p-4 text-xs font-bold text-brand-stone uppercase text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}`} className="w-10 h-10 rounded-full object-cover" alt="" />
                      <div>
                        <p className="font-bold text-sm text-brand-charcoal dark:text-white flex items-center gap-1">
                          {user.name}
                          {user.verified && <CheckCircle2 size={14} className="text-brand-blue" />}
                        </p>
                        <p className="text-xs text-brand-stone">{user.email || `@${user.username}`}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${user.role === 'admin' ? 'bg-purple-100 text-purple-600' : 'bg-gray-100 text-gray-600'}`}>
                      {user.role || 'user'}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${user.isBanned ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                      {user.isBanned ? 'Banned' : 'Active'}
                    </span>
                  </td>
                  <td className="p-4 flex justify-end gap-2">
                    <button 
                      onClick={() => toggleVerify(user.id, user.verified)}
                      className={`p-2 rounded-lg text-xs font-bold transition flex items-center gap-1 ${user.verified ? 'bg-gray-100 text-gray-500' : 'bg-brand-blue/10 text-brand-blue hover:bg-brand-blue/20'}`}
                      title={user.verified ? 'Remove Verification' : 'Verify User'}
                    >
                      <ShieldAlert size={16} />
                    </button>
                    <button 
                      onClick={() => toggleBan(user.id, user.isBanned)}
                      className={`p-2 rounded-lg text-xs font-bold transition flex items-center gap-1 ${user.isBanned ? 'bg-green-100 text-green-600 hover:bg-green-200' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}
                      title={user.isBanned ? 'Unban User' : 'Ban User'}
                    >
                      <XCircle size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredUsers.length === 0 && (
          <div className="text-center py-10 text-gray-500">কোনো ইউজার খুঁজে পাওয়া যায়নি।</div>
        )}
      </div>
    </div>
  );
}