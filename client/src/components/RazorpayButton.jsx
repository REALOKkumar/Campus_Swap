import { useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { ordersApi } from '../api/ordersApi';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { formatINR } from '../constants/marketplace';

export function RazorpayButton({
  listingId,
  amount,
  title,
  pickupLocation,
  label,
  disabled = false,
  className = '',
  onSuccess,
  onError,
}) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);

  async function handleCheckout() {
    if (busy || disabled) return;

    if (!window.Razorpay) {
      onError?.('Razorpay Checkout SDK failed to load. Check your internet connection and reload.');
      return;
    }

    setBusy(true);
    onError?.('');

    try {
      const data = await ordersApi.create({ listingId, pickupLocation });
      const { razorpayKeyId, razorpayOrder } = data;

      const options = {
        key: razorpayKeyId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || 'INR',
        name: 'CampusSwap Escrow',
        description: title || 'Campus Marketplace Order',
        order_id: razorpayOrder.id,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: { color: '#4f46e5' },
        handler: async (response) => {
          try {
            const verified = await ordersApi.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            onSuccess?.(verified);
          } catch (verifyErr) {
            onError?.(getErrorMessage(verifyErr, 'Payment verification failed.'));
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => {
            setBusy(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        onError?.(resp?.error?.description || 'Payment failed or was declined.');
        setBusy(false);
      });
      rzp.open();
    } catch (err) {
      onError?.(getErrorMessage(err, 'Could not initialize escrow checkout.'));
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCheckout}
      disabled={busy || disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {busy ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Opening Escrow...
        </>
      ) : (
        <>
          <ShieldCheck className="h-4 w-4" />
          {label || `Pay ${formatINR(amount)} via Escrow`}
        </>
      )}
    </button>
  );
}
