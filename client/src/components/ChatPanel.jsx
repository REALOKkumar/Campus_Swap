import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Send, Tag, Wifi, WifiOff } from 'lucide-react';
import { chatsApi } from '../api/chatsApi';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { useSocketRoom } from '../hooks/useSocketRoom';
import { getUserId } from '../constants/marketplace';
import { OfferBubble } from './OfferBubble';

export function ChatPanel({ room, onOfferAccepted, onRoomUpdated, heightClass = 'h-[460px]' }) {
  const { user } = useAuth();
  const currentUserId = getUserId(user);
  const roomId = room?._id;
  const sellerId = room?.seller?._id || room?.seller;
  const isSeller = Boolean(currentUserId && sellerId && String(sellerId) === String(currentUserId));
  const listingStatus = room?.listing?.status || 'AVAILABLE';

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [offerAmount, setOfferAmount] = useState('');
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [error, setError] = useState('');
  const [acceptingId, setAcceptingId] = useState(null);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!roomId) return;
    let active = true;
    setLoading(true);
    setError('');

    chatsApi
      .getMessages(roomId)
      .then((data) => {
        if (!active) return;
        setMessages(data.messages || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Could not load chat history.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [roomId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const { socket, connected } = useSocketRoom(roomId, {
    onMessage: (newMsg) => {
      if (newMsg?.roomId && String(newMsg.roomId) !== String(roomId)) return;
      setMessages((prev) => {
        if (prev.some((m) => m._id === newMsg._id)) return prev;
        return [...prev, newMsg];
      });
      setSending(false);
      onRoomUpdated?.(roomId, newMsg.text);
    },
    onOfferAccepted: (payload) => {
      setAcceptingId(null);
      setError('');
      setMessages((prev) => {
        const updated = prev.map((m) =>
          m._id === payload.messageId ? { ...m, offerStatus: 'ACCEPTED' } : m
        );
        if (
          payload.systemMessage &&
          !updated.some((m) => m._id === payload.systemMessage._id)
        ) {
          updated.push(payload.systemMessage);
        }
        return updated;
      });
      onOfferAccepted?.(payload);
      if (payload.systemMessage?.text) {
        onRoomUpdated?.(roomId, payload.systemMessage.text);
      }
    },
    onError: (msg) => {
      setError(msg);
      setAcceptingId(null);
      setSending(false);
    },
  });

  function handleSendText(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !socket || !connected || sending) return;
    setError('');
    setSending(true);
    socket.emit('send_message', { roomId, type: 'TEXT', text: trimmed });
    setText('');
    setTimeout(() => setSending(false), 600);
  }

  function handleSendOffer(e) {
    e.preventDefault();
    const numeric = Number(offerAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter a valid offer amount greater than ₹0.');
      return;
    }
    if (!socket || !connected || sending) return;
    setError('');
    setSending(true);
    socket.emit('send_message', { roomId, type: 'OFFER', offerAmount: Math.round(numeric) });
    setOfferAmount('');
    setShowOfferForm(false);
    setTimeout(() => setSending(false), 600);
  }

  function handleAcceptOffer(messageId) {
    if (!socket || !connected || acceptingId) return;
    setError('');
    setAcceptingId(messageId);
    socket.emit('accept_offer', { messageId });
    setTimeout(() => {
      setAcceptingId((prev) => (prev === messageId ? null : prev));
    }, 5000);
  }

  return (
    <div className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs ${heightClass}`}>
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {isSeller ? room?.buyer?.name : room?.seller?.name}
          </p>
          <p className="truncate text-xs text-slate-500">
            {isSeller
              ? `${room?.buyer?.rollNumber || ''} • ${room?.buyer?.hostelBlock || ''}`
              : `${room?.seller?.rollNumber || ''} • ${room?.seller?.hostelBlock || ''}`}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
            connected ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
          }`}
        >
          {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          {connected ? 'Live' : 'Connecting'}
        </span>
      </div>

      {/* Inline error */}
      {error && (
        <div className="flex items-start gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError('')} className="font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="chat-scroll flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-4">
        {loading ? (
          <div className="flex h-full items-center justify-center text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
            <p className="text-sm font-medium text-slate-600">No messages yet</p>
            <p className="mt-1 text-xs">
              {isSeller
                ? 'Wait for the buyer to send a message or offer.'
                : 'Say hi or make an offer to negotiate a campus pickup.'}
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const senderId = msg.sender?._id || msg.sender;
            const isMine = Boolean(currentUserId && senderId && String(senderId) === String(currentUserId));
            return (
              <OfferBubble
                key={msg._id}
                message={msg}
                isMine={isMine}
                isSeller={isSeller}
                listingStatus={listingStatus}
                acceptingId={acceptingId}
                onAcceptOffer={handleAcceptOffer}
              />
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Offer drawer (buyer only, when available) */}
      {!isSeller && listingStatus === 'AVAILABLE' && showOfferForm && (
        <form
          onSubmit={handleSendOffer}
          className="flex items-center gap-2 border-t border-indigo-100 bg-indigo-50/70 px-3 py-2.5"
        >
          <div className="relative flex-1">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-slate-500">
              ₹
            </span>
            <input
              type="number"
              min="1"
              step="1"
              value={offerAmount}
              onChange={(e) => setOfferAmount(e.target.value)}
              placeholder="Enter your offer price"
              className="w-full rounded-xl border border-indigo-200 bg-white py-2 pr-3 pl-7 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={!connected || sending}
            className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            Send Offer
          </button>
          <button
            type="button"
            onClick={() => setShowOfferForm(false)}
            className="rounded-xl px-2 py-2 text-xs font-medium text-slate-600 hover:bg-white"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSendText}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
      >
        {!isSeller && listingStatus === 'AVAILABLE' && (
          <button
            type="button"
            onClick={() => setShowOfferForm((s) => !s)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              showOfferForm
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
            }`}
            title="Make a price offer"
          >
            <Tag className="h-3.5 w-3.5" />
            Offer
          </button>
        )}
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={connected ? 'Type a message...' : 'Connecting to live chat...'}
          disabled={!connected}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!connected || !text.trim() || sending}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
