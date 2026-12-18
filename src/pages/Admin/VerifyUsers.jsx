import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Check, X, Eye, Search, Trash2, ShieldCheck, Loader2,
  Clock, User, Mail, Phone, MapPin, Calendar, FileText,
  Image as ImageIcon, AlertCircle, MessageCircle, Ban,
  CheckCircle2, XCircle, ZoomIn, Download, RefreshCw, Filter
} from 'lucide-react';
import {
  collection, query, where, onSnapshot, doc, updateDoc,
  deleteDoc, serverTimestamp, getDoc
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import toast from 'react-hot-toast';

export default function VerifyUsers() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  
  // Modals
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showDocModal, setShowDocModal] = useState(false);
  const [docUrl, setDocUrl] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [processing, setProcessing] = useState(false);

  // ✅ ডেটা লোড
  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, 'verificationRequests'));
    
    const unsub = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      
      // ✅ ট্যাব অনুযায়ী ফিল্টার
      if (activeTab !== 'all') {
        data = data.filter(r => r.status === activeTab);
      }
      
      // ✅ সার্চ ফিল্টার
      if (searchTerm) {
        const s = searchTerm.toLowerCase();
        data = data.filter(r =>
          r.userName?.toLowerCase().includes(s) ||
          r.userEmail?.toLowerCase().includes(s) ||
          r.fullName?.toLowerCase().includes(s) ||
          r.documentNumber?.toLowerCase().includes(s)
        );
      }
      
      // ✅ ভেরিফিকেশন টাইপ ফিল্টার
      if (filterType !== 'all') {
        data = data.filter(r => r.verificationType === filterType);
      }
      
      // ✅ নতুন আগে
      data.sort((a, b) => {
        const dateA = a.createdAt?.toMillis?.() || 0;
        const dateB = b.createdAt?.toMillis?.() || 0;
        return dateB - dateA;
      });
      
      setRequests(data);
      setLoading(false);
    }, (err) => {
      console.error(err);
      toast.error('ডেটা লোড করতে সমস্যা হয়েছে');
      setLoading(false);
    });

    return () => unsub();
  }, [activeTab, searchTerm, filterType]);

  // ✅ অ্যাপ্রুভ
  const handleApprove = async (request) => {
    if (!window.confirm(`আপনি কি "${request.userName}"-এর ভেরিফিকেশন অ্যাপ্রুভ করতে চান?`)) return;
    
    setProcessing(true);
    try {
      // ১. Request আপডেট
      await updateDoc(doc(db, 'verificationRequests', request.id), {
        status: 'approved',
        reviewedAt: serverTimestamp(),
        adminNote: adminNote || '',
      });
      
      // ২. User ডকুমেন্ট আপডেট
      await updateDoc(doc(db, 'users', request.userId), {
        verificationStatus: 'approved',
        verificationType: request.verificationType,
        isVerified: true,
        verifiedAt: serverTimestamp(),
        verificationBadge: request.verificationType === 'bluetick' ? 'blue_tick' : request.verificationType,
      });
      
      // ৩. নোটিফিকেশন পাঠানো
      await updateDoc(doc(db, 'users', request.userId), {
        notifications: {
          ...((request.userNotifications) || {}),
        }
      }).catch(() => {});
      
      toast.success(`"${request.userName}" ভেরিফাইড হয়েছে! ✅`);
      setAdminNote('');
    } catch (err) {
      console.error(err);
      toast.error('অ্যাপ্রুভ করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ রিজেক্ট
  const handleReject = async () => {
    if (!selectedRequest || !rejectReason.trim()) {
      return toast.error('রিজেক্ট করার কারণ লিখুন');
    }
    
    setProcessing(true);
    try {
      await updateDoc(doc(db, 'verificationRequests', selectedRequest.id), {
        status: 'rejected',
        rejectionReason: rejectReason,
        reviewedAt: serverTimestamp(),
        adminNote: adminNote || '',
      });
      
      await updateDoc(doc(db, 'users', selectedRequest.userId), {
        verificationStatus: 'rejected',
      });
      
      toast.success('আবেদন বাতিল করা হয়েছে');
      setShowRejectModal(false);
      setRejectReason('');
      setAdminNote('');
      setSelectedRequest(null);
    } catch (err) {
      console.error(err);
      toast.error('রিজেক্ট করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ সাসপেন্ড
  const handleSuspend = async (request) => {
    if (!window.confirm(`আপনি কি "${request.userName}"-কে সাসপেন্ড করতে চান?`)) return;
    
    try {
      await updateDoc(doc(db, 'verificationRequests', request.id), {
        status: 'suspended',
        reviewedAt: serverTimestamp(),
      });
      
      await updateDoc(doc(db, 'users', request.userId), {
        verificationStatus: 'suspended',
      });
      
      toast.success('সাসপেন্ড করা হয়েছে');
    } catch (err) {
      toast.error('সাসপেন্ড করতে সমস্যা হয়েছে');
    }
  };

  // ✅ ডিলিট
  const handleDelete = async (request) => {
    if (!window.confirm(`আপনি কি "${request.userName}"-এর আবেদন স্থায়ীভাবে ডিলিট করতে চান?`)) return;
    
    try {
      await deleteDoc(doc(db, 'verificationRequests', request.id));
      toast.success('আবেদন ডিলিট করা হয়েছে');
    } catch (err) {
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    }
  };

  // ✅ ভেরিফিকেশন রিভোক
  const handleRevoke = async (request) => {
    if (!window.confirm(`আপনি কি "${request.userName}"-এর ভেরিফিকেশন বাতিল করতে চান?`)) return;
    
    try {
      await updateDoc(doc(db, 'users', request.userId), {
        verificationStatus: 'none',
        isVerified: false,
        verifiedAt: null,
      });
      
      await updateDoc(doc(db, 'verificationRequests', request.id), {
        status: 'pending',
      });
      
      toast.success('ভেরিফিকেশন বাতিল করা হয়েছে');
    } catch (err) {
      toast.error('বাতিল করতে সমস্যা হয়েছে');
    }
  };

  // ✅ ডকুমেন্ট ভিউ
  const openDoc = (url) => {
    setDocUrl(url);
    setShowDocModal(true);
  };

  // ✅ স্ট্যাটাস ব্যাজ
  const getStatusBadge = (status) => {
    const badges = {
      pending: { color: 'bg-yellow-100 text-yellow-700', icon: Clock, text: 'Pending' },
      approved: { color: 'bg-green-100 text-green-700', icon: CheckCircle2, text: 'Approved' },
      rejected: { color: 'bg-red-100 text-red-700', icon: XCircle, text: 'Rejected' },
      suspended: { color: 'bg-gray-100 text-gray-700', icon: Ban, text: 'Suspended' },
    };
    return badges[status] || badges.pending;
  };

  const getTypeLabel = (type) => {
    const labels = {
      nid: '🆔 National ID',
      passport: '📘 Passport',
      guide: '🧭 Travel Guide',
      business: '🏢 Business',
      bluetick: '🔵 Blue Tick',
    };
    return labels[type] || type;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <ShieldCheck className="text-green-600" /> Verify Users
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Review and manage user verification requests</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Pending', count: requests.filter(r => r.status === 'pending').length, color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20', icon: Clock },
          { label: 'Approved', count: requests.filter(r => r.status === 'approved').length, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20', icon: CheckCircle2 },
          { label: 'Rejected', count: requests.filter(r => r.status === 'rejected').length, color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/20', icon: XCircle },
          { label: 'Total', count: requests.length, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20', icon: User },
        ].map((stat, idx) => (
          <div key={idx} className={`${stat.bg} rounded-2xl p-4 border border-gray-100 dark:border-gray-800`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 font-semibold uppercase">{stat.label}</p>
                <p className={`text-2xl font-extrabold ${stat.color}`}>{stat.count}</p>
              </div>
              <stat.icon size={28} className={stat.color} />
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6 overflow-x-auto">
        {[
          { id: 'pending', label: 'Pending', icon: Clock },
          { id: 'approved', label: 'Approved', icon: CheckCircle2 },
          { id: 'rejected', label: 'Rejected', icon: XCircle },
          { id: 'all', label: 'All Requests', icon: FileText },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === tab.id 
                ? 'border-green-600 text-green-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="নাম, ইমেইল, NID নম্বর খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-sm dark:text-white"
          />
        </div>
        
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500 dark:text-white"
        >
          <option value="all">সব ধরন</option>
          <option value="nid">National ID</option>
          <option value="passport">Passport</option>
          <option value="guide">Travel Guide</option>
          <option value="business">Business</option>
          <option value="bluetick">Blue Tick</option>
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-green-600" size={40} />
        </div>
      ) : requests.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
          <ShieldCheck size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">কোনো আবেদন পাওয়া যায়নি</h3>
          <p className="text-gray-500">এই ট্যাবে কোনো ভেরিফিকেশন রিকোয়েস্ট নেই।</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {requests.map(request => {
            const statusBadge = getStatusBadge(request.status);
            const StatusIcon = statusBadge.icon;
            
            return (
              <div key={request.id} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                
                {/* Header */}
                <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={request.userAvatar || `https://ui-avatars.com/api/?name=${request.userName || 'User'}&background=16a34a&color=fff`}
                      alt={request.userName}
                      className="w-12 h-12 rounded-full object-cover border-2 border-green-500"
                    />
                    <div>
                      <h3 className="font-bold text-gray-800 dark:text-white">{request.userName || 'Unknown'}</h3>
                      <p className="text-xs text-gray-500">@{request.userUsername || 'user'}</p>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                        <Mail size={10} /> {request.userEmail}
                      </p>
                    </div>
                  </div>
                  <span className={`${statusBadge.color} text-[11px] font-bold px-2 py-1 rounded-md flex items-center gap-1 whitespace-nowrap`}>
                    <StatusIcon size={12} /> {statusBadge.text}
                  </span>
                </div>

                {/* Verification Details */}
                <div className="p-4 space-y-3">
                  
                  {/* Type */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500 font-semibold">ভেরিফিকেশন ধরন:</span>
                    <span className="text-sm font-bold text-gray-800 dark:text-white">{getTypeLabel(request.verificationType)}</span>
                  </div>
                  
                  {/* Personal Info */}
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 space-y-2">
                    {request.fullName && (
                      <div className="flex items-center gap-2 text-xs">
                        <User size={14} className="text-gray-400" />
                        <span className="text-gray-500">নাম:</span>
                        <span className="font-semibold text-gray-800 dark:text-white">{request.fullName}</span>
                      </div>
                    )}
                    {request.documentNumber && (
                      <div className="flex items-center gap-2 text-xs">
                        <FileText size={14} className="text-gray-400" />
                        <span className="text-gray-500">ডকুমেন্ট নম্বর:</span>
                        <span className="font-semibold text-gray-800 dark:text-white">{request.documentNumber}</span>
                      </div>
                    )}
                    {request.dateOfBirth && (
                      <div className="flex items-center gap-2 text-xs">
                        <Calendar size={14} className="text-gray-400" />
                        <span className="text-gray-500">জন্ম তারিখ:</span>
                        <span className="font-semibold text-gray-800 dark:text-white">{request.dateOfBirth}</span>
                      </div>
                    )}
                    {request.phoneNumber && (
                      <div className="flex items-center gap-2 text-xs">
                        <Phone size={14} className="text-gray-400" />
                        <span className="text-gray-500">ফোন:</span>
                        <span className="font-semibold text-gray-800 dark:text-white">{request.phoneNumber}</span>
                      </div>
                    )}
                    {request.address && (
                      <div className="flex items-center gap-2 text-xs">
                        <MapPin size={14} className="text-gray-400" />
                        <span className="text-gray-500">ঠিকানা:</span>
                        <span className="font-semibold text-gray-800 dark:text-white">{request.address}</span>
                      </div>
                    )}
                  </div>

                  {/* Documents Preview */}
                  <div>
                    <p className="text-xs text-gray-500 font-semibold mb-2">ডকুমেন্টসমূহ:</p>
                    <div className="flex gap-2 flex-wrap">
                      {request.documentFrontUrl && (
                        <button
                          onClick={() => openDoc(request.documentFrontUrl)}
                          className="w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 dark:border-gray-600 hover:border-green-500 transition relative group"
                        >
                          <img src={request.documentFrontUrl} alt="Front" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                            <ZoomIn size={16} className="text-white" />
                          </div>
                        </button>
                      )}
                      {request.documentBackUrl && (
                        <button
                          onClick={() => openDoc(request.documentBackUrl)}
                          className="w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 dark:border-gray-600 hover:border-green-500 transition relative group"
                        >
                          <img src={request.documentBackUrl} alt="Back" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                            <ZoomIn size={16} className="text-white" />
                          </div>
                        </button>
                      )}
                      {request.selfieUrl && (
                        <button
                          onClick={() => openDoc(request.selfieUrl)}
                          className="w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 dark:border-gray-600 hover:border-green-500 transition relative group"
                        >
                          <img src={request.selfieUrl} alt="Selfie" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                            <ZoomIn size={16} className="text-white" />
                          </div>
                        </button>
                      )}
                      {request.additionalDocs?.map((doc, idx) => (
                        <button
                          key={idx}
                          onClick={() => openDoc(doc)}
                          className="w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 dark:border-gray-600 hover:border-green-500 transition relative group"
                        >
                          <img src={doc} alt={`Doc ${idx}`} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                            <ZoomIn size={16} className="text-white" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rejection Reason (if rejected) */}
                  {request.status === 'rejected' && request.rejectionReason && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3">
                      <p className="text-xs font-semibold text-red-600 dark:text-red-400 mb-1">বাতিলের কারণ:</p>
                      <p className="text-sm text-red-700 dark:text-red-300">{request.rejectionReason}</p>
                    </div>
                  )}

                  {/* Admin Note Input */}
                  <div>
                    <label className="text-xs text-gray-500 font-semibold">অ্যাডমিন নোট (ঐচ্ছিক):</label>
                    <textarea
                      value={selectedRequest?.id === request.id ? adminNote : ''}
                      onChange={(e) => {
                        setSelectedRequest(request);
                        setAdminNote(e.target.value);
                      }}
                      rows={2}
                      placeholder="নোট লিখুন..."
                      className="w-full mt-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-xs outline-none focus:ring-2 focus:ring-green-500 dark:text-white resize-none"
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2">
                    {request.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleApprove(request)}
                          disabled={processing}
                          className="flex-1 flex items-center justify-center gap-1 bg-green-600 text-white py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition shadow-sm disabled:opacity-50"
                        >
                          <Check size={16} /> Approve
                        </button>
                        <button
                          onClick={() => {
                            setSelectedRequest(request);
                            setShowRejectModal(true);
                          }}
                          disabled={processing}
                          className="flex-1 flex items-center justify-center gap-1 bg-red-500 text-white py-2 rounded-xl text-sm font-semibold hover:bg-red-600 transition shadow-sm disabled:opacity-50"
                        >
                          <X size={16} /> Reject
                        </button>
                        <button
                          onClick={() => handleSuspend(request)}
                          className="px-3 flex items-center justify-center bg-orange-100 text-orange-600 py-2 rounded-xl text-sm font-semibold hover:bg-orange-200 transition"
                          title="Suspend"
                        >
                          <Ban size={16} />
                        </button>
                      </>
                    )}
                    
                    {request.status === 'approved' && (
                      <>
                        <Link
                          to={`/profile/${request.userId}`}
                          className="flex-1 flex items-center justify-center gap-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-2 rounded-xl text-sm font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition"
                        >
                          <Eye size={16} /> View Profile
                        </Link>
                        <button
                          onClick={() => handleRevoke(request)}
                          className="px-3 flex items-center justify-center bg-red-100 text-red-600 py-2 rounded-xl text-sm font-semibold hover:bg-red-200 transition"
                          title="Revoke Verification"
                        >
                          <XCircle size={16} />
                        </button>
                      </>
                    )}
                    
                    {request.status === 'rejected' && (
                      <>
                        <button
                          onClick={() => handleApprove(request)}
                          className="flex-1 flex items-center justify-center gap-1 bg-green-600 text-white py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition"
                        >
                          <Check size={16} /> Re-approve
                        </button>
                        <button
                          onClick={() => handleDelete(request)}
                          className="px-3 flex items-center justify-center bg-red-100 text-red-600 py-2 rounded-xl text-sm font-semibold hover:bg-red-200 transition"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                    
                    {request.status === 'suspended' && (
                      <>
                        <button
                          onClick={() => handleApprove(request)}
                          className="flex-1 flex items-center justify-center gap-1 bg-green-600 text-white py-2 rounded-xl text-sm font-semibold hover:bg-green-700 transition"
                        >
                          <Check size={16} /> Re-approve
                        </button>
                        <button
                          onClick={() => handleDelete(request)}
                          className="px-3 flex items-center justify-center bg-red-100 text-red-600 py-2 rounded-xl text-sm font-semibold hover:bg-red-200 transition"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ✅ Document Viewer Modal */}
      {showDocModal && (
        <div className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center p-4" onClick={() => setShowDocModal(false)}>
          <div className="relative max-w-4xl max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setShowDocModal(false)}
              className="absolute -top-12 right-0 text-white bg-red-500 p-2 rounded-full hover:bg-red-600 transition"
            >
              <X size={24} />
            </button>
            <img src={docUrl} alt="Document" className="max-w-full max-h-[90vh] object-contain rounded-xl" />
          </div>
        </div>
      )}

      {/* ✅ Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">আবেদন বাতিল করুন</h2>
            <p className="text-sm text-gray-500 mb-4">
              "{selectedRequest?.userName}"-এর ভেরিফিকেশন আবেদন বাতিল করার কারণ লিখুন।
            </p>
            
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="যেমন: ডকুমেন্ট স্পষ্ট নয়, তথ্য মিলছে না..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-red-500 dark:text-white resize-none"
            />
            
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectReason('');
                }}
                className="flex-1 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={processing || !rejectReason.trim()}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {processing ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />}
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}