import { useState, useEffect } from 'react';
import { 
  Calendar, Users, Phone, CheckCircle2, XCircle, 
  Loader2, Search, Eye, CreditCard, Wallet, TrendingUp
} from 'lucide-react';
import { 
  collection, query, orderBy, onSnapshot, 
  doc, updateDoc, deleteDoc, arrayRemove 
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import toast from 'react-hot-toast';

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'events'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setEvents(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!selectedEvent) return;
    setLoadingParticipants(true);
    
    const partRef = collection(db, 'events', selectedEvent.id, 'participants');
    const unsub = onSnapshot(partRef, (snap) => {
      setParticipants(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoadingParticipants(false);
    });
    
    return () => unsub();
  }, [selectedEvent]);

  // ✅ অ্যাডমিন কনফার্ম করলে status: 'confirmed'
  const handleConfirm = async (participantId) => {
    try {
      await updateDoc(doc(db, 'events', selectedEvent.id, 'participants', participantId), {
        status: 'confirmed'
      });
      toast.success('Participant Confirmed! Now they can pay.');
    } catch (error) {
      toast.error('Failed to confirm');
    }
  };

  // ✅ অ্যাডমিন ম্যানুয়ালি পেমেন্ট ভেরিফাই করলে
  const handleVerifyPayment = async (participantId, paidAmount) => {
    if (!window.confirm('Are you sure you want to verify this payment?')) return;
    try {
      await updateDoc(doc(db, 'events', selectedEvent.id, 'participants', participantId), {
        paymentVerified: true
      });
      toast.success(`Payment of ৳${paidAmount} verified!`);
    } catch (error) {
      toast.error('Failed to verify');
    }
  };

  const handleReject = async (participantId, userId) => {
    if (!window.confirm('Are you sure you want to reject this participant?')) return;
    try {
      await deleteDoc(doc(db, 'events', selectedEvent.id, 'participants', participantId));
      await updateDoc(doc(db, 'events', selectedEvent.id), {
        going: arrayRemove(userId)
      });
      toast.success('Participant Rejected');
    } catch (error) {
      toast.error('Failed to reject');
    }
  };

  const filteredEvents = events.filter(ev => 
    ev.title?.toLowerCase().includes(search.toLowerCase())
  );

  // ✅ পেমেন্ট সামারি
  const paymentSummary = {
    totalExpected: participants.reduce((sum, p) => sum + (p.totalAmount || 0), 0),
    totalCollected: participants.reduce((sum, p) => sum + (p.paidAmount || 0), 0),
    totalDue: participants.reduce((sum, p) => sum + ((p.totalAmount || 0) - (p.paidAmount || 0)), 0),
    confirmedCount: participants.filter(p => p.status === 'confirmed').length,
    fullyPaid: participants.filter(p => p.paymentStatus === 'fully_paid').length,
    advancePaid: participants.filter(p => p.paymentStatus === 'advance_paid').length,
    unpaid: participants.filter(p => p.paymentStatus === 'unpaid').length,
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={40} /></div>;

  return (
    <div className="p-6 max-w-7xl mx-auto min-h-screen">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <Calendar className="text-brand-green" /> Manage Events & Payments
          </h1>
          <p className="text-gray-500 mt-1 text-sm">ইভেন্টের পার্টিসিপ্যান্ট, পেমেন্ট ও সিট ম্যানেজ করুন।</p>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-green outline-none text-sm dark:text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEvents.map(event => (
          <div key={event.id} className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col">
            <div className="relative h-40">
              <img src={event.coverImage || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb'} alt={event.title} className="w-full h-full object-cover" />
              <div className="absolute top-2 left-2 bg-brand-green text-white text-[10px] font-bold px-2 py-1 rounded-md uppercase">
                {event.status || 'Upcoming'}
              </div>
              <div className="absolute top-2 right-2 bg-yellow-500 text-white text-[10px] font-bold px-2 py-1 rounded-md">
                ৳ {event.price || 0}
              </div>
            </div>
            <div className="p-4 flex-1 flex flex-col">
              <h3 className="font-bold text-lg text-gray-800 dark:text-white line-clamp-1">{event.title}</h3>
              <p className="text-sm text-gray-500 flex items-center gap-1 mt-1 mb-3">
                <Calendar size={14}/> {event.startDate} | {event.district}
              </p>
              
              <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100 dark:border-gray-700">
                <div className="text-sm">
                  <span className="font-bold text-brand-green">{event.going?.length || 0}</span> / {event.capacity || '∞'} Joined
                </div>
                <button 
                  onClick={() => setSelectedEvent(event)}
                  className="bg-brand-green/10 text-brand-green px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1 hover:bg-brand-green/20 transition"
                >
                  <Eye size={16} /> View
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Participants Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            
            <div className="flex justify-between items-center p-4 border-b dark:border-gray-800 bg-gradient-to-r from-brand-green to-green-700 text-white">
              <div>
                <h2 className="text-lg font-bold">Participants & Payments</h2>
                <p className="text-sm opacity-90">{selectedEvent.title}</p>
              </div>
              <button onClick={() => setSelectedEvent(null)} className="p-2 hover:bg-white/20 rounded-full transition"><XCircle size={20}/></button>
            </div>

            {/* ✅ Payment Summary Cards */}
            <div className="p-4 border-b dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-white dark:bg-gray-900 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-1 text-[10px] text-gray-500 uppercase font-bold mb-1"><TrendingUp size={12}/> Expected</div>
                  <p className="text-lg font-extrabold text-gray-800 dark:text-white">৳ {paymentSummary.totalExpected}</p>
                </div>
                <div className="bg-white dark:bg-gray-900 p-3 rounded-xl border border-green-200 dark:border-green-800">
                  <div className="flex items-center gap-1 text-[10px] text-green-600 uppercase font-bold mb-1"><Wallet size={12}/> Collected</div>
                  <p className="text-lg font-extrabold text-green-600">৳ {paymentSummary.totalCollected}</p>
                </div>
                <div className="bg-white dark:bg-gray-900 p-3 rounded-xl border border-red-200 dark:border-red-800">
                  <div className="flex items-center gap-1 text-[10px] text-red-500 uppercase font-bold mb-1"><XCircle size={12}/> Due</div>
                  <p className="text-lg font-extrabold text-red-500">৳ {paymentSummary.totalDue}</p>
                </div>
                <div className="bg-white dark:bg-gray-900 p-3 rounded-xl border border-blue-200 dark:border-blue-800">
                  <div className="flex items-center gap-1 text-[10px] text-blue-500 uppercase font-bold mb-1"><Users size={12}/> Confirmed</div>
                  <p className="text-lg font-extrabold text-blue-500">{paymentSummary.confirmedCount}</p>
                </div>
              </div>
            </div>

            {/* Participant List */}
            <div className="p-4 overflow-y-auto flex-1">
              {loadingParticipants ? (
                <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-green" size={30} /></div>
              ) : participants.length === 0 ? (
                <p className="text-center text-gray-500 py-10">No participants yet.</p>
              ) : (
                <div className="space-y-3">
                  {participants.map(p => {
                    const due = (p.totalAmount || 0) - (p.paidAmount || 0);
                    return (
                      <div key={p.id} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
                        <div className="flex flex-col md:flex-row items-start justify-between gap-3">
                          
                          {/* User Info */}
                          <div className="flex items-center gap-3 flex-1">
                            <img src={p.avatar || `https://ui-avatars.com/api/?name=${p.name}`} alt="" className="w-12 h-12 rounded-full object-cover" />
                            <div>
                              <p className="font-bold text-gray-800 dark:text-white text-sm">{p.name}</p>
                              <p className="text-xs text-gray-500 flex items-center gap-1"><Phone size={12}/> {p.phone}</p>
                              <div className="flex gap-1 mt-1">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${p.status === 'confirmed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                  {p.status === 'confirmed' ? 'Confirmed' : 'Pending'}
                                </span>
                                {p.paymentStatus === 'fully_paid' && <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-700">Fully Paid</span>}
                                {p.paymentStatus === 'advance_paid' && <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-700">Advance Paid</span>}
                                {p.paymentStatus === 'unpaid' && p.status === 'confirmed' && <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-100 text-red-700">Payment Due</span>}
                              </div>
                            </div>
                          </div>

                          {/* Payment Info */}
                          <div className="flex-1 w-full md:w-auto">
                            <div className="grid grid-cols-3 gap-2 text-xs">
                              <div className="bg-white dark:bg-gray-900 p-2 rounded-lg text-center">
                                <p className="text-[10px] text-gray-500">Total</p>
                                <p className="font-bold">৳{p.totalAmount || 0}</p>
                              </div>
                              <div className="bg-white dark:bg-gray-900 p-2 rounded-lg text-center">
                                <p className="text-[10px] text-gray-500">Paid</p>
                                <p className="font-bold text-green-600">৳{p.paidAmount || 0}</p>
                              </div>
                              <div className="bg-white dark:bg-gray-900 p-2 rounded-lg text-center">
                                <p className="text-[10px] text-gray-500">Due</p>
                                <p className="font-bold text-red-500">৳{due}</p>
                              </div>
                            </div>
                            {p.transactionId && (
                              <div className="mt-2 text-[10px] text-gray-500 flex items-center gap-1">
                                <CreditCard size={10}/> {p.paymentMethod}: <span className="font-mono font-bold">{p.transactionId}</span>
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="flex gap-2">
                            {p.status !== 'confirmed' && (
                              <button 
                                onClick={() => handleConfirm(p.id)}
                                className="bg-green-500 text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-green-600 transition"
                                title="Confirm User (Enable Payment)"
                              >
                                ✓ Confirm
                              </button>
                            )}
                            {p.status === 'confirmed' && p.paymentStatus === 'unpaid' && (
                              <span className="text-xs text-gray-500 italic">Waiting for payment...</span>
                            )}
                            <button 
                              onClick={() => handleReject(p.id, p.userId)}
                              className="bg-red-100 text-red-500 p-2 rounded-lg hover:bg-red-200 transition"
                              title="Reject"
                            >
                              <XCircle size={16} />
                            </button>
                          </div>

                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-4 border-t dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 flex flex-wrap justify-between text-sm gap-2">
              <span className="font-bold text-gray-700 dark:text-gray-300">Total: {participants.length}</span>
              <span className="font-bold text-blue-600">Fully Paid: {paymentSummary.fullyPaid}</span>
              <span className="font-bold text-purple-600">Advance: {paymentSummary.advancePaid}</span>
              <span className="font-bold text-red-600">Unpaid: {paymentSummary.unpaid}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}