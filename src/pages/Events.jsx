import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Calendar, MapPin, Clock, Users, Plus, 
  CheckCircle2, Heart, Loader2, Search 
} from 'lucide-react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Events() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // all, going, interested

  useEffect(() => {
    const q = query(collection(db, 'events'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setEvents(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleAction = async (e, eventId, action) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return toast.error('Please login to join!');

    const eventRef = doc(db, 'events', eventId);
    const event = events.find(ev => ev.id === eventId);
    
    const isGoing = event.going?.includes(user.uid);
    const isInterested = event.interested?.includes(user.uid);

    try {
      if (action === 'going') {
        if (isGoing) {
          await updateDoc(eventRef, { going: arrayRemove(user.uid) });
          toast.success('Left the event');
        } else {
          await updateDoc(eventRef, { 
            going: arrayUnion(user.uid),
            interested: arrayRemove(user.uid) // Interested থাকলে সরিয়ে দেবে
          });
          toast.success('You are going! 🎉');
        }
      } else if (action === 'interested') {
        if (isInterested) {
          await updateDoc(eventRef, { interested: arrayRemove(user.uid) });
        } else {
          await updateDoc(eventRef, { interested: arrayUnion(user.uid) });
          toast.success('Marked as Interested ❤️');
        }
      }
    } catch (error) {
      toast.error('Action failed');
    }
  };

  const filteredEvents = events.filter(ev => {
    const matchSearch = ev.title?.toLowerCase().includes(search.toLowerCase()) || 
                        ev.location?.toLowerCase().includes(search.toLowerCase());
    
    if (activeTab === 'going') return matchSearch && ev.going?.includes(user?.uid);
    if (activeTab === 'interested') return matchSearch && ev.interested?.includes(user?.uid);
    return matchSearch;
  });

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-24 px-4 font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <Calendar className="text-brand-green" size={32} /> Upcoming Events
            </h1>
            <p className="text-gray-500 mt-1">Join tours, camping, and meetups with fellow travelers.</p>
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search events..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-green text-gray-800 dark:text-white"
              />
            </div>
            <button onClick={() => navigate('/events/create')} className="bg-brand-green text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-green-800 transition shadow-md">
              <Plus size={18} /> Create
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide">
          {[
            { id: 'all', label: 'All Events' },
            { id: 'going', label: 'Going' },
            { id: 'interested', label: 'Interested' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${
                activeTab === tab.id 
                ? 'bg-brand-green text-white shadow-md' 
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Events Grid */}
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={40} /></div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
            <Calendar size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">No Events Found</h3>
            <p className="text-gray-500 mb-6">Be the first to organize an event!</p>
            <button onClick={() => navigate('/events/create')} className="bg-brand-green text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-800 transition">
              Create Event
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map(event => {
              const isGoing = event.going?.includes(user?.uid);
              const isInterested = event.interested?.includes(user?.uid);
              const spotsLeft = event.capacity ? event.capacity - (event.going?.length || 0) : null;

              return (
                <Link to={`/events/${event.id}`} key={event.id} className="block group">
                  <div className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col h-full group-hover:shadow-md transition">
                    <div className="relative h-48 bg-gray-200">
                      <img src={event.coverImage || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb'} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                      <div className="absolute top-3 left-3 bg-brand-green text-white px-2 py-1 rounded-lg text-xs font-bold uppercase tracking-wide">
                        {event.type || 'Tour'}
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="text-xl font-bold text-gray-800 dark:text-white line-clamp-1 mb-2 group-hover:text-brand-green transition">{event.title}</h3>
                      
                      <div className="space-y-2 mb-4 text-sm text-gray-600 dark:text-gray-400">
                        <p className="flex items-center gap-2"><Calendar size={14} className="text-brand-green"/> {event.date} {event.time && `at ${event.time}`}</p>
                        <p className="flex items-center gap-2"><MapPin size={14} className="text-brand-green"/> {event.location}</p>
                        {spotsLeft !== null && <p className="flex items-center gap-2"><Users size={14} className="text-brand-green"/> {spotsLeft} spots left</p>}
                      </div>

                      <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <img src={event.organizerAvatar || `https://ui-avatars.com/api/?name=${event.organizerName}`} className="w-6 h-6 rounded-full" alt="" />
                          <span>{event.organizerName}</span>
                        </div>
                        
                        <div className="flex gap-2">
                          <button 
                            onClick={(e) => handleAction(e, event.id, 'interested')} 
                            className={`p-2 rounded-lg border transition ${isInterested ? 'bg-red-50 border-red-200 text-red-500' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                            title="Interested"
                          >
                            <Heart size={18} className={isInterested ? 'fill-red-500' : ''} />
                          </button>
                          <button 
                            onClick={(e) => handleAction(e, event.id, 'going')} 
                            className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-1.5 transition ${isGoing ? 'bg-green-100 text-green-700' : 'bg-brand-green text-white hover:bg-green-800'}`}
                          >
                            {isGoing ? <><CheckCircle2 size={16}/> Going</> : 'Join'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}