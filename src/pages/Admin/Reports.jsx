import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  collection, getDocs, doc, updateDoc, deleteDoc, addDoc,
  query, where, orderBy, limit, serverTimestamp, onSnapshot
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import {
  AlertTriangle, Flag, CheckCircle2, XCircle, Clock, Eye, Trash2,
  User, Users, ShieldCheck, Search, Filter, RefreshCw, Loader2,
  TrendingUp, Activity, FileText, Ban, UserX, UserCheck, MessageCircle,
  Image, BookOpen, MapPin, Calendar, ThumbsUp, ThumbsDown, AlertCircle,
  BarChart3, PieChart, Download, ExternalLink, ChevronDown, X, Save
} from 'lucide-react';
import toast from 'react-hot-toast';

const REPORT_REASONS = [
  { id: 'spam', label: 'Spam', color: 'text-yellow-600', bg: 'bg-yellow-100' },
  { id: 'harassment', label: 'Harassment/Bullying', color: 'text-orange-600', bg: 'bg-orange-100' },
  { id: 'hate_speech', label: 'Hate Speech', color: 'text-red-600', bg: 'bg-red-100' },
  { id: 'violence', label: 'Violence', color: 'text-red-700', bg: 'bg-red-200' },
  { id: 'nudity', label: 'Nudity/Adult', color: 'text-pink-600', bg: 'bg-pink-100' },
  { id: 'fake_info', label: 'Fake Information', color: 'text-purple-600', bg: 'bg-purple-100' },
  { id: 'copyright', label: 'Copyright', color: 'text-blue-600', bg: 'bg-blue-100' },
  { id: 'impersonation', label: 'Impersonation', color: 'text-indigo-600', bg: 'bg-indigo-100' },
  { id: 'scam', label: 'Scam/Fraud', color: 'text-red-600', bg: 'bg-red-100' },
  { id: 'other', label: 'Other', color: 'text-gray-600', bg: 'bg-gray-100' },
];

const CONTENT_TYPES = [
  { id: 'post', label: 'Post', icon: FileText },
  { id: 'comment', label: 'Comment', icon: MessageCircle },
  { id: 'story', label: 'Story', icon: Image },
  { id: 'reel', label: 'Reel', icon: Image },
  { id: 'user', label: 'User', icon: User },
  { id: 'message', label: 'Message', icon: MessageCircle },
];

export default function Reports() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    resolved: 0,
    dismissed: 0,
    today: 0,
    thisWeek: 0,
    thisMonth: 0,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [reasonFilter, setReasonFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedReport, setSelectedReport] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [adminNote, setAdminNote] = useState('');
  const [actionModal, setActionModal] = useState(null); // 'resolve' | 'dismiss' | 'delete' | 'warn' | 'suspend' | 'ban'
  const [actionNote, setActionNote] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);

  // ✅ রিপোর্ট লোড
  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(100));
    
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setReports(data);
      
      // Stats
      const now = Date.now();
      const todayStart = new Date().setHours(0, 0, 0, 0);
      const weekStart = now - 7 * 24 * 60 * 60 * 1000;
      const monthStart = now - 30 * 24 * 60 * 60 * 1000;
      
      setStats({
        total: data.length,
        pending: data.filter(r => r.status === 'pending').length,
        resolved: data.filter(r => r.status === 'resolved').length,
        dismissed: data.filter(r => r.status === 'dismissed').length,
        today: data.filter(r => (r.createdAt?.toMillis?.() || 0) >= todayStart).length,
        thisWeek: data.filter(r => (r.createdAt?.toMillis?.() || 0) >= weekStart).length,
        thisMonth: data.filter(r => (r.createdAt?.toMillis?.() || 0) >= monthStart).length,
      });
      
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  // ✅ ফিল্টার
  useEffect(() => {
    let filtered = reports;
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(r => r.status === statusFilter);
    }
    if (reasonFilter !== 'all') {
      filtered = filtered.filter(r => r.reason === reasonFilter);
    }
    if (typeFilter !== 'all') {
      filtered = filtered.filter(r => r.contentType === typeFilter);
    }
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      filtered = filtered.filter(r =>
        r.reporterName?.toLowerCase().includes(s) ||
        r.reportedUserName?.toLowerCase().includes(s) ||
        r.contentPreview?.toLowerCase().includes(s) ||
        r.description?.toLowerCase().includes(s)
      );
    }
    
    setFilteredReports(filtered);
  }, [reports, statusFilter, reasonFilter, typeFilter, searchTerm]);

  // ✅ অডিট লগ লোড
  useEffect(() => {
    if (activeTab !== 'logs') return;
    const fetchLogs = async () => {
      try {
        const q = query(collection(db, 'reportLogs'), orderBy('timestamp', 'desc'), limit(50));
        const snap = await getDocs(q);
        setAuditLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
      }
    };
    fetchLogs();
  }, [activeTab]);

  // ✅ লগ সেভ
  const saveLog = async (action, details) => {
    try {
      await addDoc(collection(db, 'reportLogs'), {
        adminId: user.uid,
        adminName: profile?.name || 'Admin',
        reportId: selectedReport?.id || '',
        action,
        details,
        timestamp: serverTimestamp(),
      });
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ রিপোর্ট রিজলিউশন
  const handleResolve = async () => {
    if (!selectedReport) return;
    setProcessing(true);
    try {
      await updateDoc(doc(db, 'reports', selectedReport.id), {
        status: 'resolved',
        actionTaken: actionModal || 'resolved',
        adminNote: actionNote || adminNote || '',
        resolvedBy: user.uid,
        resolvedAt: serverTimestamp(),
      });
      
      await saveLog(actionModal || 'resolved', `Report ${selectedReport.id} resolved: ${actionNote}`);
      
      toast.success('রিপোর্ট সমাধান করা হয়েছে!');
      setActionModal(null);
      setActionNote('');
      setSelectedReport(null);
      setShowDetailModal(false);
    } catch (err) {
      console.error(err);
      toast.error('সমাধান করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ রিপোর্ট ডিসমিস
  const handleDismiss = async () => {
    if (!selectedReport) return;
    setProcessing(true);
    try {
      await updateDoc(doc(db, 'reports', selectedReport.id), {
        status: 'dismissed',
        actionTaken: 'no_violation',
        adminNote: actionNote || adminNote || '',
        resolvedBy: user.uid,
        resolvedAt: serverTimestamp(),
      });
      
      await saveLog('dismissed', `Report ${selectedReport.id} dismissed: ${actionNote}`);
      
      toast.success('রিপোর্ট বাতিল করা হয়েছে');
      setActionModal(null);
      setActionNote('');
      setSelectedReport(null);
      setShowDetailModal(false);
    } catch (err) {
      console.error(err);
      toast.error('বাতিল করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ কনটেন্ট ডিলিট
  const handleDeleteContent = async () => {
    if (!selectedReport) return;
    setProcessing(true);
    try {
      const contentType = selectedReport.contentType;
      const contentId = selectedReport.contentId;
      
      if (contentType && contentId) {
        await deleteDoc(doc(db, contentType + 's', contentId));
      }
      
      await updateDoc(doc(db, 'reports', selectedReport.id), {
        status: 'resolved',
        actionTaken: 'content_removed',
        adminNote: actionNote || 'Content removed',
        resolvedBy: user.uid,
        resolvedAt: serverTimestamp(),
      });
      
      await saveLog('content_removed', `Content ${contentType}/${contentId} deleted`);
      
      toast.success('কনটেন্ট ডিলিট করা হয়েছে');
      setActionModal(null);
      setActionNote('');
      setSelectedReport(null);
      setShowDetailModal(false);
    } catch (err) {
      console.error(err);
      toast.error('ডিলিট করতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  // ✅ ইউজার অ্যাকশন (Warn/Suspend/Ban)
  const handleUserAction = async (action) => {
    if (!selectedReport?.reportedUserId) return;
    setProcessing(true);
    try {
      const userRef = doc(db, 'users', selectedReport.reportedUserId);
      
      if (action === 'warn') {
        await updateDoc(userRef, {
          warnings: (selectedReport.warnings || 0) + 1,
          lastWarnedAt: serverTimestamp(),
        });
      } else if (action === 'suspend') {
        await updateDoc(userRef, {
          suspended: true,
          suspendedAt: serverTimestamp(),
          suspendedUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        });
      } else if (action === 'ban') {
        await updateDoc(userRef, {
          banned: true,
          bannedAt: serverTimestamp(),
        });
      }
      
      await updateDoc(doc(db, 'reports', selectedReport.id), {
        status: 'resolved',
        actionTaken: `user_${action}ed`,
        adminNote: actionNote || '',
        resolvedBy: user.uid,
        resolvedAt: serverTimestamp(),
      });
      
      await saveLog(`user_${action}`, `User ${selectedReport.reportedUserName} ${action}ed`);
      
      toast.success(`ইউজারকে ${action} করা হয়েছে`);
      setActionModal(null);
      setActionNote('');
      setSelectedReport(null);
      setShowDetailModal(false);
    } catch (err) {
      console.error(err);
      toast.error('অ্যাকশন নিতে সমস্যা হয়েছে');
    } finally {
      setProcessing(false);
    }
  };

  const getReasonBadge = (reasonId) => {
    const r = REPORT_REASONS.find(r => r.id === reasonId);
    return r || REPORT_REASONS[REPORT_REASONS.length - 1];
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { color: 'bg-yellow-100 text-yellow-700', text: 'Pending' },
      under_review: { color: 'bg-blue-100 text-blue-700', text: 'Under Review' },
      resolved: { color: 'bg-green-100 text-green-700', text: 'Resolved' },
      dismissed: { color: 'bg-gray-100 text-gray-700', text: 'Dismissed' },
    };
    return badges[status] || badges.pending;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <Flag className="text-red-600" /> Reports & Moderation
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Manage user reports, content moderation, and analytics</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Reports', value: stats.total, icon: Flag, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20' },
          { label: 'Pending', value: stats.pending, icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
          { label: 'Resolved', value: stats.resolved, icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20' },
          { label: 'Dismissed', value: stats.dismissed, icon: XCircle, color: 'text-gray-500', bg: 'bg-gray-50 dark:bg-gray-900/20' },
        ].map((stat, idx) => (
          <div key={idx} className={`${stat.bg} rounded-2xl p-4 border border-gray-100 dark:border-gray-800`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 font-semibold uppercase">{stat.label}</p>
                <p className={`text-2xl font-extrabold ${stat.color}`}>{stat.value}</p>
              </div>
              <stat.icon size={28} className={stat.color} />
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6 overflow-x-auto">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
          { id: 'reports', label: 'Reports', icon: Flag },
          { id: 'content', label: 'Content', icon: FileText },
          { id: 'users', label: 'Users', icon: User },
          { id: 'logs', label: 'Logs', icon: Activity },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === tab.id 
                ? 'border-red-600 text-red-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      {/* ✅ Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-500 uppercase font-semibold">Today's Reports</p>
              <p className="text-3xl font-extrabold text-orange-600 mt-2">{stats.today}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-500 uppercase font-semibold">This Week</p>
              <p className="text-3xl font-extrabold text-blue-600 mt-2">{stats.thisWeek}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-500 uppercase font-semibold">This Month</p>
              <p className="text-3xl font-extrabold text-purple-600 mt-2">{stats.thisMonth}</p>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Reports by Reason</h2>
            <div className="space-y-3">
              {REPORT_REASONS.map(reason => {
                const count = reports.filter(r => r.reason === reason.id).length;
                const percentage = stats.total > 0 ? (count / stats.total * 100).toFixed(1) : 0;
                return (
                  <div key={reason.id} className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 w-40">{reason.label}</span>
                    <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                      <div className={`h-full ${reason.bg} rounded-full`} style={{ width: `${percentage}%` }}></div>
                    </div>
                    <span className="text-sm font-bold text-gray-800 dark:text-white w-12 text-right">{count}</span>
                    <span className="text-xs text-gray-500 w-12">{percentage}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ✅ Reports Tab */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="রিপোর্টকারী, রিপোর্টকৃত ইউজার বা কনটেন্ট খুঁজুন..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-red-500 outline-none text-sm dark:text-white"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500 dark:text-white"
            >
              <option value="all">সব স্ট্যাটাস</option>
              <option value="pending">Pending</option>
              <option value="under_review">Under Review</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
            <select
              value={reasonFilter}
              onChange={(e) => setReasonFilter(e.target.value)}
              className="px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500 dark:text-white"
            >
              <option value="all">সব কারণ</option>
              {REPORT_REASONS.map(r => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500 dark:text-white"
            >
              <option value="all">সব ধরন</option>
              {CONTENT_TYPES.map(t => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>

          {/* Reports List */}
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="animate-spin text-red-600" size={40} />
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
              <Flag size={48} className="mx-auto text-gray-400 mb-4" />
              <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">কোনো রিপোর্ট পাওয়া যায়নি</h3>
              <p className="text-gray-500">এই ফিল্টারে কোনো রিপোর্ট নেই।</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map(report => {
                const reason = getReasonBadge(report.reason);
                const statusBadge = getStatusBadge(report.status);
                const TypeIcon = CONTENT_TYPES.find(t => t.id === report.contentType)?.icon || FileText;
                
                return (
                  <div
                    key={report.id}
                    className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-200 dark:border-gray-700 hover:shadow-md transition cursor-pointer"
                    onClick={() => {
                      setSelectedReport(report);
                      setShowDetailModal(true);
                      setAdminNote(report.adminNote || '');
                    }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className={`${reason.bg} ${reason.color} text-xs font-bold px-2 py-1 rounded-md`}>
                            {reason.label}
                          </span>
                          <span className={`${statusBadge.color} text-xs font-bold px-2 py-1 rounded-md`}>
                            {statusBadge.text}
                          </span>
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <TypeIcon size={12} /> {report.contentType}
                          </span>
                        </div>
                        
                        <p className="text-sm font-semibold text-gray-800 dark:text-white mb-1">
                          {report.description || 'কোনো বর্ণনা নেই'}
                        </p>
                        
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <User size={12} /> {report.reporterName || 'Unknown'}
                          </span>
                          <span className="flex items-center gap-1">
                            <Ban size={12} /> {report.reportedUserName || 'Unknown'}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock size={12} /> {report.createdAt?.toDate?.().toLocaleString() || 'N/A'}
                          </span>
                        </div>
                      </div>
                      
                      <ChevronDown size={20} className="text-gray-400" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ✅ Content Tab */}
      {activeTab === 'content' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Reported Content by Type</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {CONTENT_TYPES.map(type => {
                const count = reports.filter(r => r.contentType === type.id).length;
                return (
                  <div key={type.id} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 flex items-center gap-3">
                    <type.icon size={24} className="text-red-500" />
                    <div>
                      <p className="text-sm font-semibold text-gray-800 dark:text-white">{type.label}</p>
                      <p className="text-2xl font-extrabold text-red-600">{count}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ✅ Users Tab */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Most Reported Users</h2>
            {(() => {
              const userCounts = {};
              reports.forEach(r => {
                if (r.reportedUserId) {
                  userCounts[r.reportedUserId] = (userCounts[r.reportedUserId] || 0) + 1;
                }
              });
              const sorted = Object.entries(userCounts)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 10);
              
              return sorted.length === 0 ? (
                <p className="text-gray-500 text-sm">কোনো রিপোর্টেড ইউজার নেই</p>
              ) : (
                <div className="space-y-2">
                  {sorted.map(([userId, count], idx) => {
                    const report = reports.find(r => r.reportedUserId === userId);
                    return (
                      <div key={userId} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                        <span className="text-lg font-bold text-gray-500 w-6">#{idx + 1}</span>
                        <img
                          src={report?.reportedUserAvatar || `https://ui-avatars.com/api/?name=${report?.reportedUserName || 'User'}`}
                          alt=""
                          className="w-10 h-10 rounded-full object-cover"
                        />
                        <div className="flex-1">
                          <p className="font-semibold text-sm text-gray-800 dark:text-white">
                            {report?.reportedUserName || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500">ID: {userId.slice(0, 8)}...</p>
                        </div>
                        <span className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-3 py-1 rounded-full text-xs font-bold">
                          {count} reports
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ✅ Logs Tab */}
      {activeTab === 'logs' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {auditLogs.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              <Activity size={40} className="mx-auto mb-3 opacity-30" />
              <p>কোনো লগ নেই</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {auditLogs.map(log => (
                <div key={log.id} className="p-4 flex items-start gap-3 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition">
                  <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded-lg">
                    <Activity size={16} className="text-gray-600 dark:text-gray-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">
                      {log.action?.toUpperCase()}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{log.details}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                      <span>👤 {log.adminName}</span>
                      <span>📅 {log.timestamp?.toDate?.().toLocaleString() || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ✅ Detail Modal */}
      {showDetailModal && selectedReport && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setShowDetailModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
            
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">Report Details</h2>
              <button onClick={() => setShowDetailModal(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                <X size={20} />
              </button>
            </div>

            {/* Report Info */}
            <div className="space-y-4">
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                <p className="text-xs text-gray-500 uppercase font-semibold mb-2">Report Reason</p>
                <span className={`${getReasonBadge(selectedReport.reason).bg} ${getReasonBadge(selectedReport.reason).color} text-sm font-bold px-3 py-1.5 rounded-lg inline-block`}>
                  {getReasonBadge(selectedReport.reason).label}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                  <p className="text-xs text-gray-500 mb-1">Reporter</p>
                  <p className="text-sm font-semibold text-gray-800 dark:text-white">{selectedReport.reporterName || 'Unknown'}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                  <p className="text-xs text-gray-500 mb-1">Reported User</p>
                  <p className="text-sm font-semibold text-gray-800 dark:text-white">{selectedReport.reportedUserName || 'Unknown'}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                  <p className="text-xs text-gray-500 mb-1">Content Type</p>
                  <p className="text-sm font-semibold text-gray-800 dark:text-white">{selectedReport.contentType || 'N/A'}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                  <p className="text-xs text-gray-500 mb-1">Report Date</p>
                  <p className="text-sm font-semibold text-gray-800 dark:text-white">
                    {selectedReport.createdAt?.toDate?.().toLocaleString() || 'N/A'}
                  </p>
                </div>
              </div>

              {selectedReport.description && (
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold mb-2">Description</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl">
                    {selectedReport.description}
                  </p>
                </div>
              )}

              {selectedReport.contentPreview && (
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold mb-2">Reported Content Preview</p>
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-3 rounded-xl">
                    <p className="text-sm text-gray-700 dark:text-gray-300">{selectedReport.contentPreview}</p>
                  </div>
                </div>
              )}

              {/* Admin Note */}
              <div>
                <label className="text-xs text-gray-500 uppercase font-semibold mb-2">Admin Note</label>
                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  rows={3}
                  placeholder="নোট লিখুন..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-sm outline-none focus:ring-2 focus:ring-red-500 dark:text-white resize-none"
                />
              </div>

              {/* Actions */}
              {selectedReport.status === 'pending' && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={() => { setActionModal('resolve'); handleResolve(); }}
                    disabled={processing}
                    className="bg-green-600 text-white px-4 py-2 rounded-xl font-semibold text-sm hover:bg-green-700 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <CheckCircle2 size={14} /> Resolve
                  </button>
                  <button
                    onClick={() => { setActionModal('dismiss'); handleDismiss(); }}
                    disabled={processing}
                    className="bg-gray-500 text-white px-4 py-2 rounded-xl font-semibold text-sm hover:bg-gray-600 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <XCircle size={14} /> Dismiss
                  </button>
                  <button
                    onClick={() => { setActionModal('delete'); handleDeleteContent(); }}
                    disabled={processing}
                    className="bg-red-500 text-white px-4 py-2 rounded-xl font-semibold text-sm hover:bg-red-600 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <Trash2 size={14} /> Delete Content
                  </button>
                  <button
                    onClick={() => { setActionModal('warn'); handleUserAction('warn'); }}
                    disabled={processing}
                    className="bg-orange-500 text-white px-4 py-2 rounded-xl font-semibold text-sm hover:bg-orange-600 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <AlertTriangle size={14} /> Warn User
                  </button>
                  <button
                    onClick={() => { setActionModal('suspend'); handleUserAction('suspend'); }}
                    disabled={processing}
                    className="bg-yellow-600 text-white px-4 py-2 rounded-xl font-semibold text-sm hover:bg-yellow-700 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <Ban size={14} /> Suspend 7d
                  </button>
                  <button
                    onClick={() => { setActionModal('ban'); handleUserAction('ban'); }}
                    disabled={processing}
                    className="bg-red-700 text-white px-4 py-2 rounded-xl font-semibold text-sm hover:bg-red-800 transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <UserX size={14} /> Ban User
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Processing Overlay */}
      {processing && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 flex flex-col items-center gap-3">
            <Loader2 size={32} className="animate-spin text-red-600" />
            <p className="text-sm font-semibold text-gray-800 dark:text-white">প্রসেস হচ্ছে...</p>
          </div>
        </div>
      )}
    </div>
  );
}