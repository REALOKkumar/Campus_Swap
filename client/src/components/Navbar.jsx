import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  PlusCircle,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../context/SocketContext';

export function Navbar({ chatCount = 0 }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      setMenuOpen(false);
      navigate('/auth');
    } finally {
      setLoggingOut(false);
    }
  }

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 transition group-hover:bg-indigo-700">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-slate-900">
                CampusSwap
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                MNNIT Allahabad
              </span>
            </div>
          </Link>

          {isAuthenticated && user?.hostelBlock && (
            <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 lg:inline-flex">
              <span
                className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-amber-400'}`}
                title={connected ? 'Live chat connected' : 'Connecting live chat...'}
              />
              {user.hostelBlock}
            </span>
          )}
        </div>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            <Store className="h-4 w-4" />
            Browse
          </NavLink>

          {isAuthenticated && (
            <>
              <NavLink to="/chats" className={navLinkClass}>
                <MessageSquare className="h-4 w-4" />
                Chats
                {chatCount > 0 && (
                  <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-semibold text-white">
                    {chatCount}
                  </span>
                )}
              </NavLink>
              <NavLink to="/orders" className={navLinkClass}>
                <Package className="h-4 w-4" />
                Orders
              </NavLink>
              {user?.role === 'admin' && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </span>
              )}
              <Link
                to="/sell"
                className="ml-2 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <PlusCircle className="h-4 w-4" />
                Sell Item
              </Link>
              <div className="ml-2 flex items-center gap-2 border-l border-slate-200 pl-3">
                <div className="text-right leading-tight">
                  <p className="max-w-[130px] truncate text-xs font-semibold text-slate-900">
                    {user?.name}
                  </p>
                  <p className="text-[11px] text-slate-500">{user?.rollNumber}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  title="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          )}

          {!isAuthenticated && (
            <Link
              to="/auth"
              className="ml-2 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Sign in / Register
            </Link>
          )}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMenuOpen(false)}>
              <Store className="h-4 w-4" />
              Browse
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink to="/sell" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <PlusCircle className="h-4 w-4" />
                  Sell Item
                </NavLink>
                <NavLink to="/chats" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <MessageSquare className="h-4 w-4" />
                  Chats
                  {chatCount > 0 && (
                    <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-semibold text-white">
                      {chatCount}
                    </span>
                  )}
                </NavLink>
                <NavLink to="/orders" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  <Package className="h-4 w-4" />
                  Orders
                </NavLink>
                <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
                    <p className="text-xs text-slate-500">
                      {user?.rollNumber} • {user?.hostelBlock}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMenuOpen(false)}
                className="mt-2 inline-flex justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Sign in / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
