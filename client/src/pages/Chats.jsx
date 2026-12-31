import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ImageOff, Loader2, MessageSquare, Package } from 'lucide-react';
import { chatsApi } from '../api/chatsApi';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { StatusBadge } from '../components/Badges';
import { ChatPanel } from '../components/ChatPanel';
import { formatINR, formatRelativeTime, getUserId } from '../constants/marketplace';

export function Chats() {
  const { user } = useAuth();
  const currentUserId = getUserId(user);

  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await chatsApi.getMyRooms();
      const fetched = data.rooms || [];
      setRooms(fetched);
      if (fetched.length > 0) {
        setSelectedRoomId((prev) => prev || fetched[0]._id);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load chat inbox.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const selectedRoom = rooms.find((r) => r._id === selectedRoomId) || null;

  function handleRoomUpdated(roomId, lastMessageText) {
    setRooms((prev) => {
      const updated = prev.map((r) =>
        r._id === roomId ? { ...r, lastMessage: lastMessageText, updatedAt: new Date().toISOString() } : r
      );
      return updated.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    });
  }

  function handleOfferAccepted(payload) {
    setRooms((prev) =>
      prev.map((r) => {
        if (String(r.listing?._id || r.listing) !== String(payload.listingId)) return r;
        return {
          ...r,
          listing: {
            ...r.listing,
            status: 'RESERVED',
            agreedPrice: payload.agreedPrice,
          },
        };
      })
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Loading your conversations...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Chats Inbox</h1>
        <p className="mt-1 text-sm text-slate-500">
          All buyer and seller price negotiations synced in real time.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {rooms.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <MessageSquare className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">No conversations yet</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Open any listing and click &ldquo;Chat &amp; Make an Offer&rdquo; to start negotiating.
          </p>
          <Link
            to="/"
            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Browse Marketplace
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Room list */}
          <aside className="chat-scroll max-h-[620px] space-y-2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs lg:col-span-4">
            {rooms.map((room) => {
              const sellerId = room.seller?._id || room.seller;
              const isSeller = String(sellerId) === String(currentUserId);
              const other = isSeller ? room.buyer : room.seller;
              const thumb = room.listing?.images?.[0]?.url;
              const isActive = room._id === selectedRoomId;

              return (
                <button
                  key={room._id}
                  type="button"
                  onClick={() => setSelectedRoomId(room._id)}
                  className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition ${
                    isActive ? 'bg-indigo-50 ring-1 ring-inset ring-indigo-200' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    {thumb ? (
                      <img src={thumb} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-400">
                        <ImageOff className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {room.listing?.title || 'Deleted listing'}
                      </p>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {formatRelativeTime(room.updatedAt)}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-500">
                      {isSeller ? 'Buyer' : 'Seller'}: {other?.name} ({other?.rollNumber})
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-slate-600">
                        {room.lastMessage || 'No messages yet'}
                      </p>
                      {room.listing?.status && (
                        <StatusBadge status={room.listing.status} className="shrink-0 text-[10px]!" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Active chat panel */}
          <div className="space-y-3 lg:col-span-8">
            {selectedRoom && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/listings/${selectedRoom.listing?._id}`}
                        className="truncate text-sm font-bold text-slate-900 hover:text-indigo-700"
                      >
                        {selectedRoom.listing?.title || 'Listing'}
                      </Link>
                      {selectedRoom.listing?.status && (
                        <StatusBadge status={selectedRoom.listing.status} />
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {selectedRoom.listing?.agreedPrice != null &&
                      selectedRoom.listing?.status !== 'AVAILABLE'
                        ? `Agreed: ${formatINR(selectedRoom.listing.agreedPrice)} (was ${formatINR(
                            selectedRoom.listing.askingPrice
                          )})`
                        : `Asking: ${formatINR(selectedRoom.listing?.askingPrice)}`}{' '}
                      • {selectedRoom.listing?.pickupHostel}
                    </p>
                  </div>
                  {selectedRoom.listing?._id && (
                    <Link
                      to={`/listings/${selectedRoom.listing._id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <Package className="h-3.5 w-3.5" />
                      View / Checkout
                    </Link>
                  )}
                </div>

                <ChatPanel
                  room={selectedRoom}
                  onOfferAccepted={handleOfferAccepted}
                  onRoomUpdated={handleRoomUpdated}
                  heightClass="h-[520px]"
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
