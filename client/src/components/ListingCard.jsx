import { Link } from 'react-router-dom';
import { ImageOff, MapPin } from 'lucide-react';
import { ConditionBadge, StatusBadge } from './Badges';
import { formatINR, formatRelativeTime } from '../constants/marketplace';

export function ListingCard({ listing }) {
  const thumb = listing.images?.[0]?.url;
  const hasAgreedPrice = listing.agreedPrice != null && listing.status !== 'AVAILABLE';

  return (
    <Link
      to={`/listings/${listing._id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {thumb ? (
          <img
            src={thumb}
            alt={listing.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <ImageOff className="h-8 w-8" />
          </div>
        )}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <StatusBadge status={listing.status} />
        </div>
        <div className="absolute right-3 bottom-3 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
          {listing.category}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-indigo-700">
            {listing.title}
          </h3>
        </div>

        <div className="mb-3 flex items-baseline gap-2">
          <span className="text-lg font-bold text-slate-900">
            {formatINR(hasAgreedPrice ? listing.agreedPrice : listing.askingPrice)}
          </span>
          {hasAgreedPrice && listing.agreedPrice !== listing.askingPrice && (
            <span className="text-xs text-slate-400 line-through">
              {formatINR(listing.askingPrice)}
            </span>
          )}
          <ConditionBadge condition={listing.condition} className="ml-auto" />
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 truncate font-medium">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            {listing.pickupHostel}
          </span>
          <span className="shrink-0">{formatRelativeTime(listing.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}
