import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageSquare,
  Trash2,
  User,
} from 'lucide-react';
import { listingsApi } from '../api/listingsApi';
import { chatsApi } from '../api/chatsApi';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { ImageGallery } from '../components/ImageGallery';
import { ConditionBadge, StatusBadge } from '../components/Badges';
import { ChatPanel } from '../components/ChatPanel';
import { RazorpayButton } from '../components/RazorpayButton';
import { formatINR, formatRelativeTime, getUserId } from '../constants/marketplace';

export function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const currentUserId = getUserId(user);

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeRoom, setActiveRoom] = useState(null);
  const [sellerRooms, setSellerRooms] = useState([]);
  const [openingChat, setOpeningChat] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [checkoutSuccess, setCheckoutSuccess] = useState('');

  const sellerId = listing?.seller?._id || listing?.seller;
  const isOwner = Boolean(currentUserId && sellerId && String(sellerId) === String(currentUserId));
  const reservedForId = listing?.reservedFor?._id || listing?.reservedFor;
  const isReservedForMe = Boolean(
    listing?.status === 'RESERVED' &&
      currentUserId &&
      reservedForId &&
      String(reservedForId) === String(currentUserId)
  );
  const canBuy =
    isAuthenticated &&
    !isOwner &&
    (listing?.status === 'AVAILABLE' || isReservedForMe);

  const loadListing = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listingsApi.getById(id);
      setListing(data.listing);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load this listing.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadListing();
  }, [loadListing]);

  // If the signed-in user is the seller, fetch existing chat threads for this listing
  useEffect(() => {
    if (!isAuthenticated || !isOwner || !id) return;
    let active = true;
    chatsApi
      .getMyRooms()
      .then((data) => {
        if (!active) return;
        const matched = (data.rooms || []).filter(
          (r) => String(r.listing?._id || r.listing) === String(id)
        );
        setSellerRooms(matched);
        if (matched.length > 0 && !activeRoom) {
          setActiveRoom(matched[0]);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, isOwner, id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleStartChat() {
    if (!isAuthenticated) {
      navigate('/auth', { state: { from: { pathname: `/listings/${id}` } } });
      return;
    }
    if (openingChat) return;
    setActionError('');
    setOpeningChat(true);
    try {
      const data = await chatsApi.getOrCreateRoom(id);
      setActiveRoom(data.room);
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not open chat room.'));
    } finally {
      setOpeningChat(false);
    }
  }

  async function handleDeleteListing() {
    if (deleting) return;
    const confirmed = window.confirm('Delete this listing permanently? Its Cloudinary images will also be removed.');
    if (!confirmed) return;
    setDeleting(true);
    setActionError('');
    try {
      await listingsApi.remove(id);
      navigate('/', { replace: true });
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not delete listing.'));
      setDeleting(false);
    }
  }

  function handleOfferAccepted(payload) {
    setListing((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        status: 'RESERVED',
        agreedPrice: payload.agreedPrice,
        reservedFor: activeRoom?.buyer?._id || activeRoom?.buyer || prev.reservedFor,
      };
    });
    setActiveRoom((prev) =>
      prev
        ? {
            ...prev,
            listing: {
              ...prev.listing,
              status: 'RESERVED',
              agreedPrice: payload.agreedPrice,
            },
          }
        : prev
    );
  }

  function handlePaymentVerified(verified) {
    setCheckoutSuccess(
      `Payment held in escrow! Your 4-digit Pickup OTP is ${verified.pickupOtp}. View it anytime in Orders.`
    );
    setListing((prev) =>
      prev
        ? {
            ...prev,
            status: 'RESERVED',
            reservedFor: currentUserId,
            agreedPrice: verified.order?.finalAmount ?? prev.agreedPrice,
          }
        : prev
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Loading listing details...</p>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <AlertCircle className="mx-auto mb-3 h-8 w-8 text-rose-500" />
        <h1 className="text-lg font-bold text-slate-900">Listing unavailable</h1>
        <p className="mt-1 text-sm text-slate-500">{error || 'This listing may have been removed.'}</p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const displayPrice =
    listing.status !== 'AVAILABLE' && listing.agreedPrice != null
      ? listing.agreedPrice
      : listing.askingPrice;

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-indigo-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to listings
      </Link>

      {checkoutSuccess && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <span className="font-medium">{checkoutSuccess}</span>
          </div>
          <Link
            to="/orders"
            className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Open Orders &amp; OTP
          </Link>
        </div>
      )}

      {actionError && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left column: gallery + description */}
        <div className="space-y-6 lg:col-span-7">
          <ImageGallery images={listing.images} title={listing.title} />

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="mb-2 text-base font-bold text-slate-900">Item Description</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {listing.description}
            </p>
          </div>
        </div>

        {/* Right column: metadata, actions, chat */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <StatusBadge status={listing.status} />
              <ConditionBadge condition={listing.condition} />
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                {listing.category}
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {listing.title}
            </h1>

            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="text-3xl font-extrabold text-slate-900">
                {formatINR(displayPrice)}
              </span>
              {listing.status !== 'AVAILABLE' &&
                listing.agreedPrice != null &&
                listing.agreedPrice !== listing.askingPrice && (
                  <span className="text-sm font-medium text-slate-400 line-through">
                    {formatINR(listing.askingPrice)}
                  </span>
                )}
              {isReservedForMe && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  Reserved for you
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 border-y border-slate-100 py-3.5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <MapPin className="h-4 w-4 text-indigo-500" />
                Pickup: {listing.pickupHostel}
              </span>
              <span>Posted {formatRelativeTime(listing.createdAt)}</span>
            </div>

            {/* Seller card */}
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                <User className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {listing.seller?.name || 'MNNIT Student'}
                  {isOwner && (
                    <span className="ml-1.5 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                      YOU
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {listing.seller?.rollNumber} • {listing.seller?.hostelBlock}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-5 space-y-2.5">
              {canBuy && (
                <RazorpayButton
                  listingId={listing._id}
                  amount={displayPrice}
                  title={listing.title}
                  pickupLocation={`${listing.pickupHostel} Main Gate`}
                  label={
                    isReservedForMe
                      ? `Checkout Agreed Price (${formatINR(displayPrice)})`
                      : `Buy Now via Escrow (${formatINR(displayPrice)})`
                  }
                  className="w-full"
                  onSuccess={handlePaymentVerified}
                  onError={setActionError}
                />
              )}

              {!isOwner && (
                <button
                  type="button"
                  onClick={handleStartChat}
                  disabled={openingChat}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
                >
                  {openingChat ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MessageSquare className="h-4 w-4" />
                  )}
                  {activeRoom ? 'Negotiation Open Below' : isAuthenticated ? 'Chat & Make an Offer' : 'Sign in to Chat & Offer'}
                </button>
              )}

              {!isAuthenticated && (
                <p className="text-center text-xs text-slate-500">
                  <Link to="/auth" className="font-semibold text-indigo-600 hover:underline">
                    Log in with @mnnit.ac.in
                  </Link>{' '}
                  to chat, negotiate, or buy with escrow.
                </p>
              )}

              {listing.status === 'RESERVED' && !isReservedForMe && !isOwner && (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-800">
                  This item is currently reserved for another student.
                </p>
              )}

              {listing.status === 'SOLD' && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-700">
                  This item has been sold.
                </p>
              )}

              {isOwner && listing.status === 'AVAILABLE' && (
                <button
                  type="button"
                  onClick={handleDeleteListing}
                  disabled={deleting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  Delete Listing
                </button>
              )}
            </div>
          </div>

          {/* Seller's buyer threads selector */}
          {isOwner && sellerRooms.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900">
                Buyer Negotiations ({sellerRooms.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {sellerRooms.map((r) => (
                  <button
                    key={r._id}
                    type="button"
                    onClick={() => setActiveRoom(r)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      activeRoom?._id === r._id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {r.buyer?.name} ({r.buyer?.rollNumber})
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Embedded real-time chat panel */}
          {activeRoom && (
            <ChatPanel
              room={activeRoom}
              onOfferAccepted={handleOfferAccepted}
              heightClass="h-[440px]"
            />
          )}
        </div>
      </div>
    </div>
  );
}
