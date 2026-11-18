import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Flag, Loader2, Trash2 } from 'lucide-react';
import { timeAgo } from '../../lib/dateUtils';
import toast from 'react-hot-toast';

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setReports(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, []);

  const handleResolve = async (id) => {
    if (!confirm('রিপোর্টটি রিজলভ করবেন?')) return;
    await deleteDoc(doc(db, 'reports', id));
    toast.success('রিপোর্ট রিজলভ হয়েছে');
  };

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-bold">রিপোর্ট ম্যানেজমেন্ট ({reports.length})</h1>
      {loading ? <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-green" /></div> : (
        <div className="space-y-3">
          {reports.map(r => (
            <div key={r.id} className="card p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-brand-charcoal dark:text-white">{r.targetName}</p>
                  <p className="text-xs text-brand-stone mt-1">{r.targetType} • {timeAgo(r.createdAt)}</p>
                  <p className="text-sm mt-2 text-red-500">{r.reason}</p>
                </div>
                <button onClick={() => handleResolve(r.id)} className="p-2 bg-green-100 text-green-600 rounded-lg">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}