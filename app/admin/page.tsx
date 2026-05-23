'use client';

import { useEffect, useState } from 'react';
import { Package, RefreshCcw, MapPin, User, Clock, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface Order {
  id: string;
  quantity: number;
  confirmedAt: string;
  customerName: string | null;
  address: string | null;
  product: {
    name: string;
    sku: string;
  };
  warehouse: {
    name: string;
  };
}

export default function AdminDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/admin/orders');
      if (!res.ok) throw new Error('Failed to fetch orders');
      const data = await res.json();
      setOrders(data.orders);
    } catch (err) {
      setError('Could not load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 5000); // poll every 5s
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 p-6 md:p-12 font-sans relative">
      {/* Background Watermark */}
      <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center opacity-[0.03] select-none overflow-hidden z-0">
         <h1 className="text-[18vw] font-bold tracking-tighter leading-none text-zinc-900">allo</h1>
         <h2 className="text-[8vw] font-medium tracking-[0.2em] leading-none text-zinc-900 mt-4">ADMIN</h2>
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        <header className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <Link href="/" className="inline-flex items-center text-sm font-bold text-zinc-500 hover:text-purple-600 transition mb-2">
              <ArrowLeft className="w-4 h-4 mr-1" />
              BACK TO CATALOG
            </Link>
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900">
              Real-time Orders
            </h1>
            <p className="text-zinc-500 text-sm mt-1">Live dashboard of all confirmed reservations.</p>
          </div>
          <button 
            onClick={fetchOrders} 
            className="flex items-center gap-2 bg-white border border-zinc-200 px-4 py-2 rounded-xl shadow-sm text-sm font-bold text-zinc-700 hover:bg-zinc-50 transition active:scale-95 self-start md:self-auto"
          >
            <RefreshCcw className="w-4 h-4" />
            Refresh Now
          </button>
        </header>

        {loading && orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-zinc-500 bg-white rounded-3xl border border-zinc-200 shadow-sm">
            <RefreshCcw className="w-8 h-8 animate-spin mb-4 text-purple-500" />
            <p className="tracking-widest uppercase text-sm font-medium">Loading Orders...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-600 p-6 rounded-2xl border border-red-100 shadow-sm font-medium text-center">
            {error}
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-3xl border border-zinc-200 shadow-sm flex flex-col items-center">
            <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mb-4 text-zinc-400">
              <Package className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-zinc-900 mb-2">No Confirmed Orders Yet</h3>
            <p className="text-zinc-500">When users confirm their reservations, they will appear here in real-time.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {orders.map((order) => (
              <div key={order.id} className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4">
                  <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                    Confirmed
                  </span>
                </div>
                
                <div className="mb-4 pr-24">
                  <p className="text-xs font-bold text-purple-500 uppercase tracking-widest mb-1 line-clamp-1">{order.product.sku}</p>
                  <h3 className="text-lg font-extrabold text-zinc-900 leading-tight">{order.product.name}</h3>
                </div>

                <div className="space-y-3 flex-grow text-sm">
                  <div className="flex items-start gap-2 text-zinc-700">
                    <User className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold">{order.customerName || 'Anonymous'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 text-zinc-700">
                    <MapPin className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-zinc-600">{order.address || 'No address provided'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-700">
                    <Package className="w-4 h-4 text-zinc-400 shrink-0" />
                    <p>Qty: <span className="font-bold">{order.quantity}</span> from <span className="font-medium text-zinc-800">{order.warehouse.name}</span></p>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-700">
                    <Clock className="w-4 h-4 text-zinc-400 shrink-0" />
                    <p className="text-zinc-500 text-xs">
                      {new Date(order.confirmedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
