import { CheckCircle2, Info, Loader2, Tag } from 'lucide-react';
import { formatINR, formatTime } from '../constants/marketplace';

export function OfferBubble({
  message,
  isMine,
  isSeller,
  listingStatus,
  acceptingId,
  onAcceptOffer,
}) {
  if (message.type === 'SYSTEM') {
    return (
      <div className="my-2 flex justify-center">
        <div className="inline-flex max-w-[90%] items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1.5 text-center text-xs font-medium text-indigo-800 ring-1 ring-inset ring-indigo-200">
          <Info className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
          <span>{message.text}</span>
        </div>
      </div>
    );
  }

  if (message.type === 'OFFER') {
    const isAccepted = message.offerStatus === 'ACCEPTED';
    const isRejected = message.offerStatus === 'REJECTED';
    const isPending = message.offerStatus === 'PENDING';
    const canAccept = isSeller && isPending && listingStatus === 'AVAILABLE';
    const isAccepting = acceptingId === message._id;

    return (
      <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
        <div
          className={`w-full max-w-[270px] rounded-2xl border p-3.5 shadow-xs ${
            isAccepted
              ? 'border-emerald-200 bg-emerald-50/80'
              : isMine
              ? 'border-indigo-200 bg-indigo-50'
              : 'border-slate-200 bg-white'
          }`}
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
              <Tag className="h-3 w-3" />
              Price Offer
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                isAccepted
                  ? 'bg-emerald-600 text-white'
                  : isRejected
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {message.offerStatus}
            </span>
          </div>

          <p className="text-2xl font-extrabold tracking-tight text-slate-900">
            {formatINR(message.offerAmount)}
          </p>

          <p className="mt-0.5 text-[11px] text-slate-500">
            {message.sender?.name ? `${message.sender.name} • ` : ''}
            {formatTime(message.createdAt)}
          </p>

          {canAccept && (
            <button
              type="button"
              onClick={() => onAcceptOffer?.(message._id)}
              disabled={Boolean(acceptingId)}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isAccepting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Accepting...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Accept Offer & Reserve
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm shadow-xs ${
          isMine
            ? 'rounded-br-md bg-indigo-600 text-white'
            : 'rounded-bl-md border border-slate-200 bg-white text-slate-800'
        }`}
      >
        <p className="break-words whitespace-pre-wrap">{message.text}</p>
        <p className={`mt-1 text-[10px] ${isMine ? 'text-indigo-200' : 'text-slate-400'}`}>
          {formatTime(message.createdAt)}
        </p>
      </div>
    </div>
  );
}
