import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar'; // তোমার পাথ অনুযায়ী ঠিক করে নিও
import { Menu } from 'lucide-react';

export default function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      
      {/* অ্যাডমিন সাইডবার */}
      <AdminSidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />

      {/* মেইন কন্টেন্ট এরিয়া (সাইডবারের ডানদিকে) */}
      <div className="lg:ml-64 flex flex-col min-h-screen">
        
        {/* মোবাইলের জন্য একটি ছোট টপবার, যাতে মেনু বাটন থাকে */}
        <div className="lg:hidden flex items-center justify-between bg-white dark:bg-gray-800 p-4 shadow-sm sticky top-0 z-30">
          <button onClick={toggleSidebar} className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700">
            <Menu size={20} className="text-gray-700 dark:text-gray-300" />
          </button>
          <span className="font-bold text-gray-800 dark:text-white">DDA Admin</span>
          <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center text-white font-bold text-xs">A</div>
        </div>

        {/* আউটলেট (এখানেই তোমার Admin Dashboard, Users, Destinations পেজগুলো লোড হবে) */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
        
      </div>
    </div>
  );
}