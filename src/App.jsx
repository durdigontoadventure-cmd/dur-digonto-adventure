import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

// Layouts
import MainLayout from './layouts/MainLayout';
import AdminLayout from './layouts/AdminLayout';

// Auth Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminLogin from './pages/AdminLogin';
import ResetPassword from './pages/ResetPassword';

// User Pages
import Profile from './pages/Profile';
import EditProfile from './pages/EditProfile';
import Settings from './pages/Settings';
import Tracking from './pages/Tracking';
import Explore from './pages/Explore';

// ✅ Group Pages
import Groups from './pages/Groups';
import GroupDetail from './pages/GroupDetail';
import CreateGroup from './pages/CreateGroup';

// ✅ Friend Request Page
import FriendRequests from './pages/FriendRequests';

// Destination Pages
import Destinations from './pages/Destinations';
import AddDestination from './pages/AddDestination';
import DestinationDetail from './pages/DestinationDetail';

// Other Pages
import Notifications from './pages/Notifications';
import Journal from './pages/Journal';
import JournalDetail from './pages/JournalDetail';
import Saved from './pages/Saved';
import Reels from './pages/Reels';
import Messages from './pages/Messages';
import ChatRoom from './pages/ChatRoom';
import TripCost from './pages/TripCost';
import MyBudgets from './pages/MyBudgets';
import BudgetDetail from './pages/BudgetDetail';
import Hotels from './pages/Hotels';
import HotelDetail from './pages/HotelDetail';
import TravelGuides from './pages/TravelGuides';
import TrackingHistory from './pages/TrackingHistory';
import JourneyDetail from './pages/JourneyDetail';
import SharedLiveView from './pages/SharedLiveView';
import EmergencyContacts from './pages/EmergencyContacts';

// Places Pages
import Places from './pages/Places';
import PlaceDetail from './pages/PlaceDetail';

import SavedHotels from './pages/SavedHotels';
import Events from './pages/Events';
import CreateEvent from './pages/CreateEvent';
import EventDetail from './pages/EventDetail';
import Leaderboard from './pages/Leaderboard';
import Blog from './pages/Blog';
import BlogDetail from './pages/BlogDetail';
import Weather from './pages/Weather';

// Special Features
import TripSplitter from './pages/TripSplitter';
import PhotoChallenge from './pages/PhotoChallenge';
import SpecialHub from './pages/SpecialHub';

// Admin Pages
import AdminDashboard from './pages/Admin/Dashboard';
import AdminHotels from './pages/Admin/Hotels';
import AdminEvents from './pages/Admin/AdminEvents';
import AdminReports from './pages/Admin/Reports';
import VerifyUsers from './pages/Admin/VerifyUsers';
import AdminBlogs from './pages/Admin/Blogs';
import AdminSettings from './pages/Admin/Settings';
import ControlCenter from './pages/Admin/ControlCenter';
import DataManager from './pages/Admin/DataManager';
import AdminDestinations from './pages/Admin/AdminDestinations';

// Protected Route for Logged-in Users
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-cloud dark:bg-brand-navy">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-brand-green border-t-transparent"></div>
      </div>
    );
  }
  return user ? children : <Navigate to="/login" replace />;
}

// Admin Route for Admin Users
function AdminRoute({ children }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-cloud dark:bg-brand-navy">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-brand-green border-t-transparent"></div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (profile?.role !== 'admin') return <Navigate to="/" replace />;

  return children;
}

function AppRoutes() {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && profile?.role === 'admin' && !loading) {
      const path = window.location.pathname;
      if (path === '/login' || path === '/register') {
        navigate('/admin', { replace: true });
      }
    }
  }, [user, profile, loading, navigate]);

  return (
    <Routes>
      {/* Auth Routes */}
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
      <Route path="/admin-login" element={user ? <Navigate to="/admin" replace /> : <AdminLogin />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* সাধারণ ইউজারদের রাউটসমূহ (MainLayout) */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/reels" element={<ProtectedRoute><Reels /></ProtectedRoute>} />
        <Route path="/tracking" element={<Tracking />} />
        <Route path="/tracking/history" element={<ProtectedRoute><TrackingHistory /></ProtectedRoute>} />
        <Route path="/tracking/history/:id" element={<ProtectedRoute><JourneyDetail /></ProtectedRoute>} />

        {/* ✅ Groups Routes */}
        <Route path="/groups" element={<Groups />} />
        <Route path="/groups/create" element={<ProtectedRoute><CreateGroup /></ProtectedRoute>} />
        <Route path="/groups/:id" element={<GroupDetail />} />

        {/* ✅ Friend Requests Route */}
        <Route path="/friend-requests" element={<ProtectedRoute><FriendRequests /></ProtectedRoute>} />

        {/* Places Routes */}
        <Route path="/places" element={<Places />} />
        <Route path="/places/:id" element={<PlaceDetail />} />

        <Route path="/destinations" element={<Destinations />} />
        <Route path="/destinations/add" element={<ProtectedRoute><AddDestination /></ProtectedRoute>} />
        <Route path="/destinations/:id" element={<DestinationDetail />} />

        {/* Trip Cost Routes */}
        <Route path="/trip-cost" element={<ProtectedRoute><TripCost /></ProtectedRoute>} />
        <Route path="/trip-cost/budgets" element={<ProtectedRoute><MyBudgets /></ProtectedRoute>} />
        <Route path="/trip-cost/budgets/:id" element={<ProtectedRoute><BudgetDetail /></ProtectedRoute>} />

        <Route path="/hotels" element={<Hotels />} />
        <Route path="/hotel/:id" element={<HotelDetail />} />
        <Route path="/saved/hotels" element={<ProtectedRoute><SavedHotels /></ProtectedRoute>} />
        <Route path="/guides" element={<TravelGuides />} />

        {/* Events Routes */}
        <Route path="/events" element={<ProtectedRoute><Events /></ProtectedRoute>} />
        <Route path="/events/create" element={<ProtectedRoute><CreateEvent /></ProtectedRoute>} />
        <Route path="/events/:id" element={<ProtectedRoute><EventDetail /></ProtectedRoute>} />

        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:id" element={<BlogDetail />} />
        <Route path="/weather" element={<Weather />} />
        <Route path="/journal" element={<ProtectedRoute><Journal /></ProtectedRoute>} />
        <Route path="/journal/:id" element={<ProtectedRoute><JournalDetail /></ProtectedRoute>} />
        <Route path="/saved" element={<ProtectedRoute><Saved /></ProtectedRoute>} />
        <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
        <Route path="/messages/:id" element={<ProtectedRoute><ChatRoom /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
        <Route path="/splitter" element={<ProtectedRoute><TripSplitter /></ProtectedRoute>} />
        <Route path="/challenge" element={<ProtectedRoute><PhotoChallenge /></ProtectedRoute>} />
        <Route path="/special" element={<ProtectedRoute><SpecialHub /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="/settings/emergency" element={<ProtectedRoute><EmergencyContacts /></ProtectedRoute>} />
        <Route path="/profile/:username" element={<Profile />} />
        <Route path="/profile/edit" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
      </Route>

      {/* অ্যাডমিন প্যানেলের রাউটসমূহ (AdminLayout) */}
      <Route element={<AdminLayout />}>
        <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/hotels" element={<AdminRoute><AdminHotels /></AdminRoute>} />
        <Route path="/admin/events" element={<AdminRoute><AdminEvents /></AdminRoute>} />
        <Route path="/admin/reports" element={<AdminRoute><AdminReports /></AdminRoute>} />
        <Route path="/admin/verify" element={<AdminRoute><VerifyUsers /></AdminRoute>} />
        <Route path="/admin/blogs" element={<AdminRoute><AdminBlogs /></AdminRoute>} />
        <Route path="/admin/settings" element={<AdminRoute><AdminSettings /></AdminRoute>} />
        <Route path="/admin/control" element={<AdminRoute><ControlCenter /></AdminRoute>} />
        <Route path="/admin/data" element={<AdminRoute><DataManager /></AdminRoute>} />
        <Route path="/admin/destinations" element={<AdminRoute><AdminDestinations /></AdminRoute>} />
      </Route>

      {/* Public Live View */}
      <Route path="/live/:token" element={<SharedLiveView />} />

      {/* Catch All */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
          <Toaster
            position="top-center"
            toastOptions={{
              style: { background: '#0f172a', color: '#fff', borderRadius: '12px' }
            }}
          />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}