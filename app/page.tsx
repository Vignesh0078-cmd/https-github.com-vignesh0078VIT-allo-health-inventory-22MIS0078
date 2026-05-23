'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ShoppingCart, RefreshCcw } from 'lucide-react';

const PRODUCT_IMAGES: Record<string, string> = {
  'SKU-001': '/images/examination_table.png',
  'SKU-002': '/images/ultrasound_machine.png',
  'SKU-003': '/images/bp_monitor.png',
  'SKU-004': '/images/stethoscope.png',
};

export default function ProductListing() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/products')
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to fetch products');
        return data;
      })
      .then((data) => {
        setProducts(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setErrorMsg(err.message);
        setProducts([]);
        setLoading(false);
      });
  }, []);

  const handleReserve = async (productId: string, warehouseId: string) => {
    setErrorMsg('');
    setSubmittingId(`${productId}-${warehouseId}`);
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, warehouseId, quantity: 1 }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          setErrorMsg('Oops: Insufficient stock. Someone else just reserved it!');
        } else {
          setErrorMsg(`Error ${res.status}: ${data.error}`);
        }
        setSubmittingId(null);
        return;
      }

      router.push(`/checkout/${data.reservationId}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error');
      setSubmittingId(null);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-screen text-zinc-500 bg-zinc-50">
      <RefreshCcw className="w-8 h-8 animate-spin mb-4 text-purple-500" />
      <p className="tracking-widest uppercase text-sm font-medium">Loading Catalog...</p>
    </div>
  );

  return (
    <div className="min-h-screen relative px-6 py-16 font-sans">
      {/* allo HEALTH background watermark */}
      <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center opacity-[0.03] select-none overflow-hidden z-0">
         <h1 className="text-[18vw] font-bold tracking-tighter leading-none text-zinc-900">allo</h1>
         <h2 className="text-[8vw] font-medium tracking-[0.2em] leading-none text-zinc-900 mt-4">HEALTH</h2>
         <div className="text-[4vw] font-mono tracking-[1em] text-zinc-900 mt-12">22MIS0078</div>
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        <header className="mb-16 text-center space-y-4">
          <div className="flex items-center justify-center gap-2 mb-4">
             {/* Simple visual representation of the purple star */}
             <div className="text-purple-500 text-4xl leading-none font-light">✧</div>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-zinc-900">
            Allo Health Inventory
          </h1>
          <p className="text-zinc-500 max-w-2xl mx-auto text-lg">
            Internal equipment reservation and deployment platform.
          </p>
          <div className="pt-4">
            <button 
              onClick={() => router.push('/admin')}
              className="px-6 py-2 bg-purple-100 text-purple-700 hover:bg-purple-200 font-bold rounded-xl transition shadow-sm text-sm"
            >
              View Admin Dashboard
            </button>
          </div>
        </header>
        
        {errorMsg && (
          <div className="bg-red-50 text-red-600 p-4 mb-8 rounded-xl border border-red-100 font-medium text-center shadow-sm">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 relative z-10 items-start">
          {products.map((p) => {
            const imagePath = PRODUCT_IMAGES[p.sku] || 'https://via.placeholder.com/800x800.png?text=Product';
            return (
              <div 
                key={p.id} 
                className="group bg-white border border-zinc-200 rounded-3xl overflow-hidden hover:border-purple-300 hover:shadow-xl hover:shadow-purple-500/5 transition-all duration-500 flex flex-col"
              >
                <div className="relative h-80 w-full bg-zinc-100 overflow-hidden border-b border-zinc-100 rounded-t-3xl flex-shrink-0">
                  <Image 
                    src={imagePath} 
                    alt={p.name} 
                    fill 
                    className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out" 
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/60 via-transparent to-transparent opacity-80" />
                  <div className="absolute bottom-6 left-6 right-6">
                    <h2 className="text-2xl font-bold text-white mb-1 drop-shadow-md">{p.name}</h2>
                    <p className="text-white/80 text-sm font-mono tracking-wider">{p.sku}</p>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  <h3 className="text-sm font-bold tracking-wider text-zinc-400 uppercase mb-4">Availability</h3>
                  {p.inventory.map((inv: any) => {
                    const isOutOfStock = inv.availableStock <= 0;
                    const isSubmitting = submittingId === `${p.id}-${inv.warehouse.id}`;
                    return (
                      <div 
                        key={inv.id} 
                        className="bg-zinc-50 border border-zinc-200/80 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition hover:bg-zinc-100/50"
                      >
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <strong className="text-zinc-800">{inv.warehouse.name}</strong>
                          </div>
                          <div className="text-xs text-zinc-500 flex items-center gap-3">
                            <span>{inv.warehouse.location}</span>
                            <span className="w-1 h-1 rounded-full bg-zinc-300" />
                            <span>
                              Stock: <span className={`font-bold ${isOutOfStock ? 'text-red-500' : 'text-emerald-600'}`}>{inv.availableStock}</span>
                            </span>
                          </div>
                        </div>
                        
                        <button
                          onClick={() => handleReserve(p.id, inv.warehouse.id)}
                          disabled={isOutOfStock || isSubmitting}
                          className={`
                            shrink-0 px-6 py-3 rounded-xl font-medium shadow-sm transition-all flex items-center justify-center gap-2 
                            ${isOutOfStock 
                              ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed border border-zinc-200' 
                              : 'bg-zinc-900 text-white hover:bg-purple-600 hover:shadow-md hover:shadow-purple-500/20 active:scale-95'}
                          `}
                        >
                          {isSubmitting ? (
                            <RefreshCcw className="w-4 h-4 animate-spin" />
                          ) : (
                            <ShoppingCart className="w-4 h-4" />
                          )}
                          {isOutOfStock ? 'Out of Stock' : isSubmitting ? 'Reserving...' : 'Reserve Now'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
