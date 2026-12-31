import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, PackageOpen, PlusCircle, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { listingsApi } from '../api/listingsApi';
import { getErrorMessage } from '../api/client';
import { ListingCard } from '../components/ListingCard';
import { useDebounce } from '../hooks/useDebounce';
import { CATEGORIES, CONDITIONS, HOSTELS, LISTING_STATUSES } from '../constants/marketplace';

function ListingSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="aspect-[4/3] animate-pulse bg-slate-200" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="flex items-center justify-between">
          <div className="h-6 w-20 animate-pulse rounded bg-slate-200" />
          <div className="h-5 w-16 animate-pulse rounded-full bg-slate-200" />
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-12 animate-pulse rounded bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export function Home() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchInput, 350);

  const category = searchParams.get('category') || '';
  const condition = searchParams.get('condition') || '';
  const hostel = searchParams.get('hostel') || '';
  const status = searchParams.get('status') || 'ALL';

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sync debounced search text into URL query parameters
  useEffect(() => {
    const current = searchParams.get('search') || '';
    if (debouncedSearch.trim() === current) return;
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch.trim()) next.set('search', debouncedSearch.trim());
    else next.delete('search');
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, searchParams, setSearchParams]);

  // Fetch listings whenever filters change
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    listingsApi
      .list({
        search: searchParams.get('search') || '',
        category,
        condition,
        hostel,
        status,
      })
      .then((data) => {
        if (!active) return;
        setListings(data.listings || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load marketplace listings.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchParams, category, condition, hostel, status]);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  }

  function resetFilters() {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  }

  const hasFilters = Boolean(searchInput || category || condition || hostel || (status && status !== 'ALL'));

  return (
    <div className="space-y-6">
      {/* Compact campus hero banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 px-6 py-8 text-white shadow-sm sm:px-10 sm:py-10">
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-indigo-100 backdrop-blur-xs">
              MNNIT Hostel Marketplace • Escrow Protected
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Find calculators, books, cycles &amp; hostel gear on campus.
            </h1>
            <p className="text-sm text-indigo-100 sm:text-base">
              Negotiate directly with verified `@mnnit.ac.in` students and release payment only at
              physical handover via 4-digit OTP.
            </p>
          </div>
          <Link
            to="/sell"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
          >
            <PlusCircle className="h-4 w-4" />
            Post a Listing
          </Link>
        </div>
      </section>

      {/* Search & filters bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search calculator, cycle, notes..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <select
            value={category}
            onChange={(e) => updateFilter('category', e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none md:col-span-2"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={condition}
            onChange={(e) => updateFilter('condition', e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none md:col-span-2"
          >
            <option value="">Any Condition</option>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={hostel}
            onChange={(e) => updateFilter('hostel', e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none md:col-span-2"
          >
            <option value="">All Hostels</option>
            {HOSTELS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => updateFilter('status', e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none md:col-span-2"
          >
            <option value="ALL">All Statuses</option>
            {LISTING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === 'AVAILABLE' ? 'Available' : s === 'RESERVED' ? 'Reserved' : 'Sold'}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {loading ? 'Loading listings...' : `${listings.length} listing${listings.length === 1 ? '' : 's'} found`}
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Error banner */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results grid */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ListingSkeleton key={i} />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <PackageOpen className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">No matching listings</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            {hasFilters
              ? 'Try clearing a filter or searching with another keyword.'
              : 'Be the first student to list an item on CampusSwap!'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset filters
              </button>
            )}
            <Link
              to="/sell"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Sell an Item
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {listings.map((listing) => (
            <ListingCard key={listing._id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
