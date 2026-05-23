'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { RefreshCcw } from 'lucide-react';

interface ReservationDetails {
  productName: string;
  productSku: string;
  warehouseName: string;
  warehouseLocation: string;
  quantity: number;
  expiresAt: string;
}

export default function CheckoutPage() {
  const { reservationId } = useParams();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [fetchingDetails, setFetchingDetails] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [details, setDetails] = useState<ReservationDetails | null>(null);

  const [timeLeft, setTimeLeft] = useState(10 * 60);

  // Fetch reservation details (product name, warehouse, etc.)
  useEffect(() => {
    fetch(`/api/reservations/${reservationId}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          setErrorMsg(data.error);
        } else {
          setDetails(data);
          // Calculate time left from expiresAt
          const expiresAt = new Date(data.expiresAt).getTime();
          const now = Date.now();
          const remaining = Math.max(0, Math.floor((expiresAt - now) / 1000));
          setTimeLeft(remaining);
        }
        setFetchingDetails(false);
      })
      .catch(() => {
        setErrorMsg('Failed to load reservation details.');
        setFetchingDetails(false);
      });
  }, [reservationId]);

  useEffect(() => {
    if (fetchingDetails) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setErrorMsg('410 Gone: Reservation completely expired.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [fetchingDetails]);

  const handleConfirm = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/reservations/${reservationId}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerName,
          address,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 410) {
          setErrorMsg('410 Error: The reservation expired just before you could confirm.');
        } else {
          setErrorMsg(`Failed: ${data.error}`);
        }
        setLoading(false);
        return;
      }

      setSuccessMsg(`Successfully reserved ${details?.productName}!`);
    } catch (err: any) {
      setErrorMsg('Network error.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      await fetch(`/api/reservations/${reservationId}/release`, {
        method: 'POST',
      });
      router.push('/');
    } catch (err) {
      setErrorMsg('Failed to release');
      setLoading(false);
    }
  };

  const min = Math.floor(timeLeft / 60);
  const sec = timeLeft % 60;
  const isExpiring = timeLeft < 60;

  if (fetchingDetails) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-zinc-500 bg-zinc-50">
        <RefreshCcw className="w-8 h-8 animate-spin mb-4 text-purple-500" />
        <p className="tracking-widest uppercase text-sm font-medium">Loading Reservation...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative px-6 py-20 font-sans flex justify-center items-center">
      {/* allo HEALTH background watermark */}
      <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center opacity-[0.03] select-none overflow-hidden z-0">
         <h1 className="text-[18vw] font-bold tracking-tighter leading-none text-zinc-900">allo</h1>
         <h2 className="text-[8vw] font-medium tracking-[0.2em] leading-none text-zinc-900 mt-4">HEALTH</h2>
         <div className="text-[4vw] font-mono tracking-[1em] text-zinc-900 mt-12">22MIS0078</div>
      </div>

      <div className="max-w-xl w-full relative z-10">
        <header className="mb-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
             <div className="text-purple-500 text-4xl leading-none font-light">✧</div>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-zinc-900 mb-3">
            Confirm Reservation
          </h1>
          <p className="text-zinc-500">
            Secure your medical equipment reservation.
          </p>
        </header>

        {errorMsg ? (
          <div className="bg-red-50 text-red-600 p-6 mb-6 rounded-2xl border border-red-100 shadow-sm font-medium flex flex-col items-center justify-center gap-4 text-center">
            <span className="text-lg">{errorMsg}</span>
            <button
              onClick={() => router.push('/')}
              className="px-6 py-2 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition"
            >
              Return to Catalog
            </button>
          </div>
        ) : successMsg ? (
          <div className="bg-emerald-50 text-emerald-600 p-8 mb-6 rounded-2xl border border-emerald-100 shadow-sm font-bold flex flex-col items-center gap-6 text-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-2">
              <span className="text-3xl">✅</span>
            </div>
            <span className="text-2xl text-emerald-600">{successMsg}</span>
            <button
              onClick={() => router.push('/')}
              className="px-8 py-3 bg-emerald-600 text-white rounded-xl shadow-md hover:bg-emerald-500 transition-all font-medium text-lg mt-2"
            >
              Continue Browsing
            </button>
          </div>
        ) : (
          <div className="bg-white p-8 shadow-xl border border-zinc-200 rounded-3xl relative overflow-hidden">

            {/* Product Info Card */}
            {details && (
              <div className="bg-purple-50 border border-purple-100 rounded-2xl p-5 mb-6">
                <p className="text-xs font-bold text-purple-400 uppercase tracking-widest mb-1">Reserving</p>
                <p className="text-xl font-extrabold text-zinc-900">{details.productName}</p>
                <p className="text-sm font-mono text-purple-500 mt-0.5">{details.productSku}</p>
                <div className="mt-3 pt-3 border-t border-purple-100 flex items-center justify-between text-sm text-zinc-500">
                  <span>📍 {details.warehouseName}</span>
                  <span>{details.warehouseLocation}</span>
                </div>
                <div className="mt-2 text-sm text-zinc-500">
                  Qty: <span className="font-bold text-zinc-800">{details.quantity}</span>
                </div>
              </div>
            )}

            {/* Timer */}
            <div className="flex items-center justify-between mb-8 px-2">
              <span className="text-zinc-500 font-medium">Time remaining:</span>
              <span className={`font-mono text-4xl font-bold tracking-tight shadow-sm ${isExpiring ? 'text-red-500 animate-pulse' : 'text-purple-600'}`}>
                {String(min).padStart(2, '0')}:{String(sec).padStart(2, '0')}
              </span>
            </div>

            <div className="space-y-4 mb-8">
              <div>
                <label className="block text-sm font-bold text-zinc-400 uppercase tracking-wider mb-2 ml-1">Full Name</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Dr. Jane Smith"
                  className="w-full px-5 py-4 bg-zinc-50 border border-zinc-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-zinc-900 placeholder:text-zinc-400"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-400 uppercase tracking-wider mb-2 ml-1">Delivery Address</label>
                <textarea
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter full clinic or hospital address"
                  className="w-full px-5 py-4 bg-zinc-50 border border-zinc-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-zinc-900 placeholder:text-zinc-400 resize-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-4 mt-4">
              <button
                onClick={handleConfirm}
                disabled={loading || timeLeft === 0 || !customerName.trim() || !address.trim()}
                className="w-full py-4 px-6 bg-purple-600 text-white font-bold rounded-xl disabled:opacity-50 disabled:grayscale hover:bg-purple-500 hover:shadow-lg hover:shadow-purple-500/25 active:scale-95 transition-all text-lg"
              >
                {loading ? 'Processing...' : 'Confirm Reservation'}
              </button>
              <button
                onClick={handleCancel}
                disabled={loading || timeLeft === 0}
                className="w-full py-4 border border-zinc-200 text-zinc-500 font-bold rounded-xl hover:bg-zinc-50 hover:text-zinc-700 active:scale-95 transition-all"
              >
                Release Reservation
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
