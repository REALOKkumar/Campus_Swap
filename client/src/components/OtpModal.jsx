import { useState } from 'react';
import { AlertCircle, KeyRound, Loader2, ShieldCheck, X } from 'lucide-react';
import { ordersApi } from '../api/ordersApi';
import { getErrorMessage } from '../api/client';
import { formatINR } from '../constants/marketplace';

export function OtpModal({ order, onClose, onVerified }) {
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!order) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const cleaned = otp.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length !== 4) {
      setError('Please enter the exact 4-digit Pickup OTP from the buyer.');
      return;
    }
    if (submitting) return;

    setSubmitting(true);
    setError('');
    try {
      const data = await ordersApi.verifyOtp({ orderId: order._id, otp: cleaned });
      onVerified?.(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid Pickup OTP.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Verify Handover OTP</h2>
              <p className="text-xs text-slate-500">Release escrow funds to complete this sale</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
          <p className="font-semibold text-slate-900">{order.listing?.title}</p>
          <p className="mt-1 text-xs text-slate-600">
            Buyer: <span className="font-medium">{order.buyer?.name}</span> ({order.buyer?.rollNumber})
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            Escrow Amount: <span className="font-bold text-emerald-700">{formatINR(order.finalAmount)}</span>
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pickup-otp" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Enter 4-digit OTP shared by buyer at meetup
            </label>
            <input
              id="pickup-otp"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="• • • •"
              autoFocus
              className="w-full rounded-xl border border-slate-300 py-3 text-center text-2xl font-bold tracking-[0.6em] text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || otp.length !== 4}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Release Funds
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
