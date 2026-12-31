import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ImageOff,
  KeyRound,
  Loader2,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { ordersApi } from '../api/ordersApi';
import { getErrorMessage } from '../api/client';
import { StatusBadge } from '../components/Badges';
import { OtpModal } from '../components/OtpModal';
import { RazorpayButton } from '../components/RazorpayButton';
import { formatINR, formatRelativeTime } from '../constants/marketplace';

export function Orders() {
  const [purchases, setPurchases] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [tab, setTab] = useState('purchases');
  const [otpOrder, setOtpOrder] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await ordersApi.getMyOrders();
      setPurchases(data.purchases || []);
      setSales(data.sales || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load orders.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  function handleOtpVerified() {
    setOtpOrder(null);
    setSuccess('Handover OTP verified! Escrow funds released and listing marked SOLD.');
    loadOrders();
  }

  function handlePaymentVerified(verified) {
    setSuccess(
      `Payment verified and held in escrow! Your Pickup OTP is ${verified.pickupOtp}.`
    );
    loadOrders();
  }

  if (loading) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Loading your escrow orders...</p>
      </div>
    );
  }

  const activeList = tab === 'purchases' ? purchases : sales;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Orders &amp; Escrow
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track protected payments and verify 4-digit Pickup OTPs at physical handover.
          </p>
        </div>

        <div className="grid grid-cols-2 rounded-xl bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setTab('purchases')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === 'purchases' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            Purchases ({purchases.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('sales')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === 'sales' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="h-4 w-4" />
            Sales ({sales.length})
          </button>
        </div>
      </div>

      {success && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span className="flex-1 font-medium">{success}</span>
          <button type="button" onClick={() => setSuccess('')} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {activeList.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Package className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {tab === 'purchases' ? 'No purchases yet' : 'No sales yet'}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {tab === 'purchases'
              ? 'Items you buy through Razorpay escrow will show up here with your Pickup OTP.'
              : 'When a buyer pays for one of your listings, verify their OTP here at handover.'}
          </p>
          <Link
            to={tab === 'purchases' ? '/' : '/sell'}
            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            {tab === 'purchases' ? 'Browse Marketplace' : 'Post a Listing'}
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {activeList.map((order) => {
            const thumb = order.listing?.images?.[0]?.url;
            const counterparty = tab === 'purchases' ? order.seller : order.buyer;

            return (
              <div
                key={order._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:flex-row md:items-center"
              >
                <div className="flex min-w-0 items-start gap-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    {thumb ? (
                      <img src={thumb} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-400">
                        <ImageOff className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/listings/${order.listing?._id}`}
                        className="truncate text-base font-bold text-slate-900 hover:text-indigo-700"
                      >
                        {order.listing?.title || 'Listing'}
                      </Link>
                      <StatusBadge status={order.escrowStatus} />
                    </div>

                    <p className="text-lg font-extrabold text-slate-900">
                      {formatINR(order.finalAmount)}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>
                        {tab === 'purchases' ? 'Seller' : 'Buyer'}:{' '}
                        <strong className="font-medium text-slate-700">
                          {counterparty?.name} ({counterparty?.rollNumber})
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                        {order.pickupLocation}
                      </span>
                      <span>{formatRelativeTime(order.createdAt)}</span>
                    </div>
                  </div>
                </div>

                {/* Right action panel */}
                <div className="flex shrink-0 flex-col items-stretch gap-2 md:items-end">
                  {tab === 'purchases' && order.escrowStatus === 'ESCROW_HELD' && (
                    <div className="rounded-2xl border border-indigo-200 bg-indigo-50 px-5 py-3 text-center">
                      <p className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Pickup OTP
                      </p>
                      <p className="mt-0.5 text-3xl font-extrabold tracking-[0.25em] text-slate-900">
                        {order.pickupOtpPlain || '----'}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-indigo-800">
                        Share only after inspecting the item in person
                      </p>
                    </div>
                  )}

                  {tab === 'purchases' &&
                    order.escrowStatus === 'PENDING_PAYMENT' &&
                    order.listing?._id && (
                      <RazorpayButton
                        listingId={order.listing._id}
                        amount={order.finalAmount}
                        title={order.listing.title}
                        pickupLocation={order.pickupLocation}
                        label={`Complete Payment (${formatINR(order.finalAmount)})`}
                        onSuccess={handlePaymentVerified}
                        onError={setError}
                      />
                    )}

                  {tab === 'sales' && order.escrowStatus === 'ESCROW_HELD' && (
                    <button
                      type="button"
                      onClick={() => setOtpOrder(order)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                    >
                      <KeyRound className="h-4 w-4" />
                      Verify Handover OTP
                    </button>
                  )}

                  {order.escrowStatus === 'COMPLETED' && (
                    <span className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Handover completed
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {otpOrder && (
        <OtpModal
          order={otpOrder}
          onClose={() => setOtpOrder(null)}
          onVerified={handleOtpVerified}
        />
      )}
    </div>
  );
}
