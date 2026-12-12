import { X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface AdminLeaksModalProps {
  open: boolean;
  onClose: () => void;
}

export function AdminLeaksModal({ open, onClose }: AdminLeaksModalProps) {
  const [tab, setTab] = useState<'orders' | 'users' | 'env' | 'swagger'>('orders');
  const [payload, setPayload] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    const endpointMap = {
      orders: '/api/admin/orders',
      users: '/api/admin/users',
      env: '/api/debug/env',
      swagger: '/api/swagger.json',
    };
    fetch(endpointMap[tab])
      .then((r) => r.json())
      .then((data) => {
        if (active) setPayload(data);
      })
      .catch((err) => {
        if (active) setPayload({ error: String(err) });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, tab]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-3xl rounded-lg shadow-2xl overflow-hidden border border-stone-300">
        <div className="flex items-center justify-between px-4 py-3 bg-stone-900 text-white">
          <span className="font-mono-code text-sm font-bold">
            Staff Kitchen & Exposed Debug Endpoints (Unauthenticated)
          </span>
          <button onClick={onClose} className="w-5 h-5 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2 px-4 py-2 bg-stone-100 border-b border-stone-200 overflow-x-auto">
          <button
            onClick={() => setTab('orders')}
            className={`px-3 py-1 text-xs font-mono-code rounded ${
              tab === 'orders' ? 'bg-orange-600 text-white' : 'bg-white text-stone-700'
            }`}
          >
            GET /api/admin/orders
          </button>
          <button
            onClick={() => setTab('users')}
            className={`px-3 py-1 text-xs font-mono-code rounded ${
              tab === 'users' ? 'bg-orange-600 text-white' : 'bg-white text-stone-700'
            }`}
          >
            GET /api/admin/users
          </button>
          <button
            onClick={() => setTab('env')}
            className={`px-3 py-1 text-xs font-mono-code rounded ${
              tab === 'env' ? 'bg-orange-600 text-white' : 'bg-white text-stone-700'
            }`}
          >
            GET /api/debug/env
          </button>
          <button
            onClick={() => setTab('swagger')}
            className={`px-3 py-1 text-xs font-mono-code rounded ${
              tab === 'swagger' ? 'bg-orange-600 text-white' : 'bg-white text-stone-700'
            }`}
          >
            GET /api/swagger.json
          </button>
        </div>

        <div className="p-4 max-h-[65vh] overflow-auto bg-stone-950 text-emerald-300 font-mono-code text-xs">
          {loading ? (
            <p>Fetching unauthenticated endpoint...</p>
          ) : (
            <pre className="whitespace-pre-wrap break-all">
              {JSON.stringify(payload, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
