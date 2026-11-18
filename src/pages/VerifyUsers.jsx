import { useState, useEffect } from 'react';
import { 
  ShieldCheck, Search, User, Check, X, 
  MapPin, Mail, Calendar, Loader2, ShieldAlert
} from 'lucide-react';
import { 
  collection, query, where, onSnapshot, 
  doc, updateDoc, getDocs 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import toast from 'react-hot-toast';
import { formatDate } from '../lib/dateUtils';

export default function VerifyUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' or 'verified'

  useEffect(() => {
    setLoading(true);
    let q;

    if (activeTab === 'pending') {
      // যাদের verificationStatus 'pending' আছে
      q = query(collection(db, 'users'), where('verificationStatus', '==', 'pending'));
    } else {
      // যাদের আগে থেকেই verified: true আছে
      q = query(collection(db, 'users'), where('verified', '==', true));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const userData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsers(userData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching users:", error);
      // যদি ইনডেক্স এরর আসে, ফায়ারবেস কনসোলে লিংক দেবে, ক্লিক করে ইনডেক্স তৈরি করবেন
      toast.error("ডেটা লোড করতে সমস্যা হয়েছে। কনসোল চেক করুন।");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [activeTab]);

  // ✅ ভেরিফাই করার ফাংশন
  const handleVerify = async (userId, userName) => {
    if (!window.confirm(`আপনি কি "${userName}" কে ভেরিফাই করতে চান?`)) return;
    
    try {
      await updateDoc(doc(db, 'users', userId), {
        verified: true,
        verificationStatus: 'approved',
        verifiedAt: new Date().toISOString()
      });
      toast.success(`${userName} সফলভাবে ভেরিফাই হয়েছে! (Blue Tick)`);
    } catch (error) {
      console.error(error);
      toast.error('ভেরিফাই করতে সমস্যা হয়েছে!');
    }
  };

  // ✅ রিজেক্ট করার ফাংশন
  const handleReject = async (userId, userName) => {
    if (!window.confirm(`আপনি কি "${userName}" এর ভেরিফিকেশন রিকোয়েস্ট রিজেক্ট করতে চান?`)) return;
    
    try {
      await updateDoc(doc(db, 'users', userId), {
        verificationStatus: 'rejected'
      });
      toast.success(`${userName} এর রিকোয়েস্ট রিজেক্ট করা হয়েছে।`);
    } catch (error) {
      console.error(error);
      toast.error('রিজেক্ট করতে সমস্যা হয়েছে!');
    }
  };

  const filteredUsers = users.filter(user => 
    user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <ShieldCheck className="text-brand-blue" /> User Verification
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Verify users to give them a blue tick on their profile.</p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none text-sm dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
            activeTab === 'pending' ? 'border-brand-green text-brand-green' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Pending Requests
        </button>
        <button
          onClick={() => setActiveTab('verified')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
            activeTab === 'verified' ? 'border-brand-green text-brand-green' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Verified Users
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={40} /></div>
      ) : filteredUsers.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
          <ShieldAlert size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">No Users Found</h3>
          <p className="text-gray-500">There are no {activeTab} users at the moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredUsers.map(user => (
            <div key={user.id} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-5 flex flex-col relative overflow-hidden">
              
              {/* Verified Badge */}
              {user.verified && (
                <div className="absolute top-0 right-0 bg-blue-500 text-white p-2 rounded-bl-xl shadow-sm z-10">
                  <ShieldCheck size={20} />
                </div>
              )}

              <div className="flex items-center gap-4 mb-4">
                <img 
                  src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}&background=random`} 
                  alt={user.name} 
                  className="w-16 h-16 rounded-full object-cover border-2 border-gray-100 dark:border-gray-700"
                />
                <div>
                  <h3 className="font-bold text-lg text-gray-800 dark:text-white flex items-center gap-1">
                    {user.name}
                    {user.verified && <ShieldCheck size={16} className="text-blue-500" />}
                  </h3>
                  <p className="text-sm text-gray-500">@{user.username || 'user'}</p>
                </div>
              </div>

              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-6 flex-1">
                <p className="flex items-center gap-2"><Mail size={14} className="text-gray-400" /> {user.email}</p>
                {user.location && <p className="flex items-center gap-2"><MapPin size={14} className="text-gray-400" /> {user.location}</p>}
                <p className="flex items-center gap-2"><Calendar size={14} className="text-gray-400" /> Joined {formatDate(user.createdAt, 'MMM yyyy')}</p>
              </div>

              {/* Actions */}
              {activeTab === 'pending' ? (
                <div className="flex gap-2 mt-auto pt-4 border-t border-gray-100 dark:border-gray-700">
                  <button 
                    onClick={() => handleVerify(user.id, user.name)} 
                    className="flex-1 bg-blue-600 text-white py-2 rounded-xl text-sm font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-1"
                  >
                    <Check size={16} /> Verify
                  </button>
                  <button 
                    onClick={() => handleReject(user.id, user.name)} 
                    className="px-4 bg-red-100 text-red-600 py-2 rounded-xl text-sm font-semibold hover:bg-red-200 transition flex items-center justify-center"
                    title="Reject Request"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-700">
                  <button 
                    onClick={() => handleReject(user.id, user.name)} // চাইলে আনভেরিফাই করা যাবে
                    className="w-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 py-2 rounded-xl text-sm font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition flex items-center justify-center gap-1"
                  >
                    <ShieldAlert size={16} /> Remove Verification
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}