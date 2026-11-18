import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Calendar, MapPin, Clock, Users, 
  Ticket, CheckCircle2, Heart, Loader2, ShieldCheck,
  Bus, Hotel, Utensils, Map, XCircle, Star, PhoneCall, X,
  Wallet, CreditCard, Send
} from 'lucide-react';
import { 
  doc, getDoc, updateDoc, arrayUnion, arrayRemove, 
  collection, addDoc, onSnapshot, serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const getFacilityIcon = (facility) => {
  if (facility.includes('Transport')) return <Bus size={16} />;
  if (facility.includes('Accommodation')) return <Hotel size={16} />;
  if (facility.includes('Food')) return <Utensils size={16} />;
  if (facility.includes('Guide')) return <Map size={16} />;
  if (facility.includes('Safety') || facility.includes('First Aid')) return <ShieldCheck size={16} />;
  return <CheckCircle2 size={16} />;
};

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  
  const [event, setEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Join Modal
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [joinForm, setJoinForm] = useState({ name: '', phone: '' });
  const [submitting, setSubmitting] = useState(false);

  // ✅ Payment Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentType, setPaymentType] = useState('advance'); // advance | full
  const [paymentMethod, setPaymentMethod] = useState('bKash');
  const [transactionId, setTransactionId] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const docRef = doc(db, 'events', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setEvent({ id: docSnap.id, ...docSnap.data() });
        } else {
          toast.error('Event not found!');
          navigate('/events');
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();

    const partRef = collection(db, 'events', id, 'participants');
    const unsubPart = onSnapshot(partRef, (snap) => {
      setParticipants(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    window.scrollTo(0, 0);
    return () => unsubPart();
  }, [id, navigate]);

  const handleOpenJoinModal = () => {
    if (!user) return toast.error('Please login first!');
    if (event.status === 'Completed' || event.status === 'Cancelled') {
      return toast.error(`This event is ${event.status}`);
    }
    const isGoing = participants.some(p => p.userId === user.uid);
    if (isGoing) return toast.error('You have already joined this event!');

    setJoinForm({ name: profile?.name || '', phone: '' });
    setIsJoinModalOpen(true);
  };

  // ✅ Join Submit (পেমেন্টের তথ্যসহ)
  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    if (!joinForm.name || !joinForm.phone) return toast.error('Name and Phone are required!');

    setSubmitting(true);
    try {
      const eventFee = Number(event.price) || 0;
      const advanceAmount = Math.ceil(eventFee * 0.3); // ৩০% অ্যাডভান্স

      await addDoc(collection(db, 'events', id, 'participants'), {
        userId: user.uid,
        name: joinForm.name,
        phone: joinForm.phone,
        avatar: profile?.avatar || '',
        username: profile?.username || '',
        status: 'pending',
        // ✅ পেমেন্ট ফিল্ড
        totalAmount: eventFee,
        advanceAmount: advanceAmount,
        paidAmount: 0,
        paymentStatus: 'unpaid', // unpaid | advance_paid | fully_paid
        paymentMethod: '',
        transactionId: '',
        paidAt: null,
        joinedAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'events', id), {
        going: arrayUnion(user.uid)
      });

      toast.success('Registration submitted! Admin will call you for confirmation. 📞');
      setIsJoinModalOpen(false);
    } catch (error) {
      console.error(error);
      toast.error('Failed to submit registration.');
    } finally {
      setSubmitting(false);
    }
  };

  // ✅ Payment Submit
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!transactionId.trim()) return toast.error('Transaction ID is required!');
    
    const myData = participants.find(p => p.userId === user.uid);
    if (!myData) return;

    setProcessingPayment(true);
    try {
      const amountToPay = paymentType === 'advance' ? myData.advanceAmount : myData.totalAmount;
      const newStatus = paymentType === 'advance' ? 'advance_paid' : 'fully_paid';

      // ১. পার্টিসিপ্যান্ট ডকুমেন্ট আপডেট
      await updateDoc(doc(db, 'events', id, 'participants', myData.id), {
        paymentStatus: newStatus,
        paidAmount: amountToPay,
        paymentMethod: paymentMethod,
        transactionId: transactionId.trim(),
        paidAt: serverTimestamp()
        // ✅ paymentVerified ফিল্ডটি সরিয়ে দেওয়া হলো
      });

      // ২. পেমেন্ট লগ তৈরি (অ্যাডমিন রিপোর্টের জন্য)
      await addDoc(collection(db, 'payments'), {
        eventId: id,
        eventTitle: event.title,
        participantId: myData.id,
        userId: user.uid,
        userName: myData.name,
        phone: myData.phone,
        amount: amountToPay,
        type: paymentType,
        method: paymentMethod,
        transactionId: transactionId.trim(),
        status: 'pending_verification', // অ্যাডমিন ভেরিফাই করলে 'verified' হবে
        paidAt: serverTimestamp()
      });

      toast.success('Payment submitted! Admin will verify shortly. ✅');
      setIsPaymentModalOpen(false);
      setTransactionId('');
    } catch (error) {
      console.error(error);
      toast.error('Payment failed.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleInterested = async () => {
    if (!user) return toast.error('Please login first!');
    const eventRef = doc(db, 'events', id);
    const isInterested = event.interested?.includes(user.uid);
    try {
      if (isInterested) {
        await updateDoc(eventRef, { interested: arrayRemove(user.uid) });
      } else {
        await updateDoc(eventRef, { interested: arrayUnion(user.uid) });
        toast.success('Marked as Interested ❤️');
      }
    } catch (error) {
      toast.error('Action failed');
    }
  };

  if (loading) return <div className="flex justify-center items-center min-h-screen"><Loader2 className="animate-spin text-brand-green" size={40} /></div>;
  if (!event) return null;

  const isInterested = event.interested?.includes(user?.uid);
  const myParticipantData = participants.find(p => p.userId === user?.uid);
  const isJoined = !!myParticipantData;
  const spotsLeft = event.capacity ? event.capacity - participants.length : null;
  
  const activitiesList = event.activities ? event.activities.split(',').map(a => a.trim()).filter(a => a) : [];
  const includedList = event.included ? event.included.split('\n').map(i => i.trim()).filter(i => i) : [];
  const notIncludedList = event.notIncluded ? event.notIncluded.split('\n').map(i => i.trim()).filter(i => i) : [];

  const getStatusColor = (status) => {
    switch(status) {
      case 'Registration Open': return 'bg-green-500 text-white';
      case 'Fully Booked': return 'bg-red-500 text-white';
      case 'Completed': return 'bg-gray-500 text-white';
      case 'Cancelled': return 'bg-red-600 text-white';
      default: return 'bg-brand-green text-white';
    }
  };

  const getPaymentBadge = (pData) => {
    if (!pData) return null;
    if (pData.paymentStatus === 'fully_paid') return { text: '✓ Fully Paid', color: 'bg-green-100 text-green-700' };
    if (pData.paymentStatus === 'advance_paid') return { text: '✓ Advance Paid', color: 'bg-blue-100 text-blue-700' };
    return { text: 'Payment Due', color: 'bg-red-100 text-red-700' };
  };

  const paymentBadge = getPaymentBadge(myParticipantData);

  return (
    <div className="bg-[#f7f8f7] dark:bg-brand-navy min-h-screen pb-24 font-sans">
      
      {/* Cover Image */}
      <div className="relative h-[350px] md:h-[450px] w-full">
        <img src={event.coverImage || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb'} alt={event.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10"></div>
        
        <button onClick={() => navigate(-1)} className="absolute top-20 left-4 md:left-8 p-2.5 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition z-10">
          <ArrowLeft size={22} />
        </button>

        <div className="absolute bottom-8 left-4 right-4 md:left-8 md:right-8 text-white z-10 max-w-5xl mx-auto">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="bg-brand-green/90 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider">
              {event.category || event.type || 'Tour'}
            </span>
            {event.status && (
              <span className={`text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider ${getStatusColor(event.status)}`}>
                {event.status}
              </span>
            )}
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold mb-3 leading-tight">{event.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm md:text-base font-medium opacity-90">
            <p className="flex items-center gap-1.5"><Calendar size={18} /> {event.startDate} {event.endDate && `to ${event.endDate}`}</p>
            <p className="flex items-center gap-1.5"><MapPin size={18} /> {event.district}, {event.division}</p>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">About This Event</h2>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
              {event.fullDescription || event.shortDescription || event.description || 'No description provided.'}
            </p>
          </section>

          {(includedList.length > 0 || notIncludedList.length > 0) && (
            <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 grid grid-cols-1 md:grid-cols-2 gap-6">
              {includedList.length > 0 && (
                <div>
                  <h3 className="font-bold text-green-600 mb-3 flex items-center gap-2"><CheckCircle2 size={18}/> What's Included</h3>
                  <ul className="space-y-2">
                    {includedList.map((item, i) => (
                      <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2">
                        <CheckCircle2 size={14} className="text-green-500 mt-0.5 shrink-0" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {notIncludedList.length > 0 && (
                <div>
                  <h3 className="font-bold text-red-500 mb-3 flex items-center gap-2"><XCircle size={18}/> What's Not Included</h3>
                  <ul className="space-y-2">
                    {notIncludedList.map((item, i) => (
                      <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2">
                        <XCircle size={14} className="text-red-400 mt-0.5 shrink-0" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {activitiesList.length > 0 && (
            <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
              <h2 className="text-xl font-bold mb-4 border-b pb-2 dark:text-white dark:border-gray-700">Activities</h2>
              <div className="flex flex-wrap gap-2">
                {activitiesList.map((act, i) => (
                  <span key={i} className="bg-brand-green/10 text-brand-green px-4 py-2 rounded-xl text-sm font-semibold border border-brand-green/20">
                    {act}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <div className="flex justify-between items-center mb-4 border-b pb-2 dark:border-gray-700">
              <h2 className="text-xl font-bold dark:text-white">Who's Going?</h2>
              <span className="text-sm font-bold text-brand-green bg-brand-green/10 px-3 py-1 rounded-full">{participants.length} Joined</span>
            </div>
            {participants.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                 {participants.map((p) => (
                   <div key={p.id} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
                     <img className="h-9 w-9 rounded-full object-cover border border-gray-200" src={p.avatar || `https://ui-avatars.com/api/?name=${p.name}`} alt={p.name} />
                     <div className="min-w-0">
                       <p className="text-sm font-bold text-gray-800 dark:text-white truncate">{p.name}</p>
                       <p className={`text-[10px] font-bold ${p.status === 'confirmed' ? 'text-green-500' : 'text-yellow-500'}`}>
                         {p.status === 'confirmed' ? '✓ Confirmed' : 'Pending...'}
                       </p>
                     </div>
                   </div>
                 ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No one has joined yet. Be the first!</p>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 sticky top-24">
            
            <div className="mb-6 flex justify-between items-end">
              <div>
                <p className="text-sm text-gray-500 font-semibold mb-1">Registration Fee</p>
                <h3 className="text-3xl font-extrabold text-brand-green">
                  {event.price ? `৳ ${event.price}` : 'Free'}
                </h3>
              </div>
              <span className="text-xs font-bold bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-lg text-gray-600 dark:text-gray-300">{event.type || 'Tour'}</span>
            </div>

            <div className="space-y-3 mb-6 text-sm">
              <p className="flex justify-between items-center text-gray-600 dark:text-gray-400">
                <span className="flex items-center gap-2"><Calendar size={16}/> Start Date:</span>
                <strong className="text-gray-800 dark:text-white">{event.startDate}</strong>
              </p>
              <p className="flex justify-between items-center text-gray-600 dark:text-gray-400">
                <span className="flex items-center gap-2"><Users size={16}/> Capacity:</span>
                <strong className="text-gray-800 dark:text-white">{event.capacity || 'Unlimited'}</strong>
              </p>
              <p className="flex justify-between items-center text-gray-600 dark:text-gray-400">
                <span className="flex items-center gap-2"><Ticket size={16}/> Spots Left:</span>
                <strong className={spotsLeft !== null && spotsLeft <= 5 ? 'text-red-500' : 'text-green-600'}>
                  {spotsLeft !== null ? spotsLeft : 'N/A'}
                </strong>
              </p>
            </div>

            {event.facilities && event.facilities.length > 0 && (
              <div className="mb-6 pt-4 border-t border-gray-100 dark:border-gray-800">
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-3">Facilities</p>
                <div className="flex flex-wrap gap-2">
                  {event.facilities.map((fac, i) => (
                    <span key={i} className="flex items-center gap-1 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 px-2 py-1 rounded-lg text-xs font-semibold">
                      {getFacilityIcon(fac)} {fac}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3 pt-4 border-t border-gray-100 dark:border-gray-800">
              
              {isJoined ? (
                <div className="space-y-3">
                  {/* স্ট্যাটাস কার্ড */}
                  <div className={`w-full py-3 rounded-xl font-bold flex flex-col items-center justify-center gap-1 border-2 ${
                    myParticipantData?.status === 'confirmed' 
                    ? 'bg-green-50 border-green-500 text-green-700' 
                    : 'bg-yellow-50 border-yellow-400 text-yellow-700'
                  }`}>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={20} /> 
                      {myParticipantData?.status === 'confirmed' ? 'Registration Confirmed' : 'Pending Confirmation'}
                    </div>
                    {myParticipantData?.status !== 'confirmed' && (
                      <span className="text-[10px] font-normal">Admin will call you at {myParticipantData?.phone}</span>
                    )}
                  </div>

                  {/* ✅ পেমেন্ট স্ট্যাটাস (শুধু কনফার্ম হলে দেখাবে) */}
                  {myParticipantData?.status === 'confirmed' && (
                    <>
                      <div className={`w-full py-2 px-3 rounded-lg text-center text-xs font-bold ${paymentBadge.color}`}>
                        {paymentBadge.text}
                      </div>

                      {myParticipantData?.paymentStatus !== 'fully_paid' && (
                        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-xs space-y-1">
                          <div className="flex justify-between">
                            <span className="text-gray-500">Total Fee:</span>
                            <span className="font-bold">৳ {myParticipantData.totalAmount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Paid:</span>
                            <span className="font-bold text-green-600">৳ {myParticipantData.paidAmount || 0}</span>
                          </div>
                          <div className="flex justify-between border-t pt-1 dark:border-gray-700">
                            <span className="text-gray-500">Due:</span>
                            <span className="font-bold text-red-500">৳ {myParticipantData.totalAmount - (myParticipantData.paidAmount || 0)}</span>
                          </div>
                        </div>
                      )}

                      {myParticipantData?.paymentStatus !== 'fully_paid' && (
                        <button 
                          onClick={() => setIsPaymentModalOpen(true)}
                          className="w-full bg-brand-green text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-800 transition shadow-md"
                        >
                          <CreditCard size={20} /> Pay Now
                        </button>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <button 
                  onClick={handleOpenJoinModal} 
                  disabled={spotsLeft === 0 || event.status === 'Completed' || event.status === 'Cancelled'}
                  className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition shadow-md ${
                    spotsLeft === 0 || event.status === 'Completed' || event.status === 'Cancelled' ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 
                    'bg-brand-green text-white hover:bg-green-800'
                  }`}
                >
                  {spotsLeft === 0 ? 'Fully Booked' : 'Join Event (Register)'}
                </button>
              )}
              
              <button 
                onClick={handleInterested} 
                className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition border ${
                  isInterested ? 'bg-red-50 border-red-200 text-red-500' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Heart size={20} className={isInterested ? 'fill-red-500' : ''} /> 
                {isInterested ? 'Interested' : 'Mark Interested'}
              </button>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-800">
              <p className="text-xs text-gray-500 mb-2 uppercase tracking-wider font-semibold">Organized By</p>
              <Link to={`/profile/${event.organizerId}`} className="flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-800 p-2 -m-2 rounded-xl transition">
                <img src={event.organizerAvatar || `https://ui-avatars.com/api/?name=${event.organizerName}`} alt="" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
                <div>
                  <p className="font-bold text-sm text-gray-800 dark:text-white flex items-center gap-1">{event.organizerName} <ShieldCheck size={14} className="text-blue-500"/></p>
                  <p className="text-xs text-gray-500">Event Host</p>
                </div>
              </Link>
            </div>

          </div>
        </div>

      </div>

      {/* Join Modal */}
      {isJoinModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-4 border-b dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">Join Event</h2>
              <button onClick={() => setIsJoinModalOpen(false)} className="p-1.5 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleJoinSubmit} className="p-5 space-y-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 p-3 rounded-xl text-xs flex gap-2">
                <PhoneCall size={16} className="shrink-0" />
                <p>আপনার ফোন নম্বরটি দিন। পেমেন্ট কনফার্ম করার জন্য অ্যাডমিন আপনাকে কল দেবেন।</p>
              </div>
              
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Your Name *</label>
                <input type="text" value={joinForm.name} onChange={(e) => setJoinForm({...joinForm, name: e.target.value})} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" required />
              </div>
              
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Phone Number *</label>
                <input type="tel" value={joinForm.phone} onChange={(e) => setJoinForm({...joinForm, phone: e.target.value})} placeholder="01XXXXXXXXX" className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white" required />
              </div>

              <button type="submit" disabled={submitting} className="w-full bg-brand-green text-white py-3 rounded-xl font-bold hover:bg-green-800 transition disabled:opacity-50 flex justify-center items-center gap-2">
                {submitting ? <><Loader2 className="animate-spin" size={18} /> Submitting...</> : 'Submit Registration'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ✅ Payment Modal */}
      {isPaymentModalOpen && myParticipantData && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-4 border-b dark:border-gray-800 bg-gradient-to-r from-brand-green to-green-700 text-white">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2"><Wallet size={20}/> Make Payment</h2>
                <p className="text-xs opacity-90">{event.title}</p>
              </div>
              <button onClick={() => setIsPaymentModalOpen(false)} className="p-1.5 hover:bg-white/20 rounded-full transition"><X size={18} /></button>
            </div>
            
            <form onSubmit={handlePaymentSubmit} className="p-5 space-y-4">
              
              {/* Payment Type */}
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 block">Select Payment Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    type="button"
                    onClick={() => setPaymentType('advance')}
                    className={`p-3 rounded-xl border-2 text-left transition ${paymentType === 'advance' ? 'border-brand-green bg-brand-green/5' : 'border-gray-200 dark:border-gray-700'}`}
                  >
                    <p className="font-bold text-sm text-gray-800 dark:text-white">Advance</p>
                    <p className="text-xs text-brand-green font-bold mt-1">৳ {myParticipantData.advanceAmount}</p>
                    <p className="text-[10px] text-gray-500 mt-1">30% অ্যাডভান্স</p>
                  </button>
                  <button 
                    type="button"
                    onClick={() => setPaymentType('full')}
                    className={`p-3 rounded-xl border-2 text-left transition ${paymentType === 'full' ? 'border-brand-green bg-brand-green/5' : 'border-gray-200 dark:border-gray-700'}`}
                  >
                    <p className="font-bold text-sm text-gray-800 dark:text-white">Full Payment</p>
                    <p className="text-xs text-brand-green font-bold mt-1">৳ {myParticipantData.totalAmount}</p>
                    <p className="text-[10px] text-gray-500 mt-1">সম্পূর্ণ টাকা</p>
                  </button>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 block">Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {['bKash', 'Nagad', 'Rocket'].map(m => (
                    <button 
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`p-2 rounded-lg border text-xs font-bold transition ${paymentMethod === m ? 'border-brand-green bg-brand-green text-white' : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300'}`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Instructions */}
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/50 p-3 rounded-xl text-xs">
                <p className="font-bold text-yellow-800 dark:text-yellow-300 mb-1">Payment Instructions:</p>
                <p className="text-yellow-700 dark:text-yellow-400">
                  <strong>{paymentMethod}</strong> নম্বর <strong>01XXXXXXXXX</strong> এ <strong>৳ {paymentType === 'advance' ? myParticipantData.advanceAmount : myParticipantData.totalAmount}</strong> Send Money করুন। এরপর নিচে ট্রানজেকশন আইডি দিন।
                </p>
              </div>

              {/* Transaction ID */}
              <div>
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 block">Transaction ID *</label>
                <input 
                  type="text" 
                  value={transactionId} 
                  onChange={(e) => setTransactionId(e.target.value)} 
                  placeholder="e.g. 9A7B6C5D" 
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-green dark:text-white font-mono" 
                  required 
                />
              </div>

              <button type="submit" disabled={processingPayment} className="w-full bg-brand-green text-white py-3 rounded-xl font-bold hover:bg-green-800 transition disabled:opacity-50 flex justify-center items-center gap-2">
                {processingPayment ? <><Loader2 className="animate-spin" size={18} /> Processing...</> : <><Send size={18}/> Submit Payment</>}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}