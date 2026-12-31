import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { chatsApi } from '../api/chatsApi';
import { useAuth } from '../hooks/useAuth';

export function MainLayout() {
  const { isAuthenticated } = useAuth();
  const [chatCount, setChatCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      setChatCount(0);
      return;
    }
    let active = true;
    chatsApi
      .getMyRooms()
      .then((data) => {
        if (active) setChatCount(data.rooms?.length || 0);
      })
      .catch(() => {
        if (active) setChatCount(0);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar chatCount={chatCount} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Outlet />
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>
              <strong className="font-semibold text-slate-700">CampusSwap</strong> — Verified
              MNNIT student-to-student marketplace with OTP escrow handover.
            </span>
          </div>
          <p>Only `@mnnit.ac.in` accounts • Razorpay Test Escrow</p>
        </div>
      </footer>
    </div>
  );
}
