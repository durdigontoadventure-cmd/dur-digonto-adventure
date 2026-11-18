import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Loader2, CheckCircle2, XCircle, Star, Trash2 } from 'lucide-react';
import { timeAgo } from '../../lib/dateUtils';
import toast from 'react-hot-toast';

export default function AdminBlogs() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const q = query(collection(db, 'blogs'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setBlogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, []);

  const handleUpdate = async (id, updates) => {
    await updateDoc(doc(db, 'blogs', id), updates);
    toast.success('আপডেট হয়েছে');
  };

  const handleDelete = async (id) => {
    if (!confirm('এই ব্লগ মুছে ফেলবেন?')) return;
    await deleteDoc(doc(db, 'blogs', id));
    toast.success('ডিলিট হয়েছে');
  };

  const filtered = filter === 'all' ? blogs : blogs.filter(b => b.status === filter);

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-bold">Blog Management ({blogs.length})</h1>

      <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
        {['all', 'published', 'draft', 'pending'].map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm ${filter === f ? 'bg-brand-green text-white' : 'btn-outline'}`}>
            {f === 'all' ? 'সব' : f}
          </button>
        ))}
      </div>

      {loading ? <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-green" /></div> : (
        <div className="space-y-3">
          {filtered.map(b => (
            <div key={b.id} className="card p-4">
              <div className="flex gap-3">
                <img src={b.coverImage} className="w-20 h-20 rounded-lg object-cover" alt="" />
                <div className="flex-1">
                  <h3 className="font-bold text-sm text-brand-charcoal dark:text-white">{b.title}</h3>
                  <p className="text-xs text-brand-stone mt-1">{b.authorName} • {timeAgo(b.createdAt)}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`text-[10px] px-2 py-0.5 rounded ${b.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {b.status}
                    </span>
                    {b.featured && <span className="text-[10px] bg-brand-orange text-white px-2 py-0.5 rounded">⭐ Featured</span>}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  {b.status !== 'published' && (
                    <button onClick={() => handleUpdate(b.id, { status: 'published' })} className="p-1.5 bg-green-100 text-green-600 rounded">
                      <CheckCircle2 size={14} />
                    </button>
                  )}
                  <button onClick={() => handleUpdate(b.id, { featured: !b.featured })} className="p-1.5 bg-yellow-100 text-yellow-600 rounded">
                    <Star size={14} className={b.featured ? 'fill-yellow-600' : ''} />
                  </button>
                  <button onClick={() => handleDelete(b.id)} className="p-1.5 bg-red-100 text-red-600 rounded">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}