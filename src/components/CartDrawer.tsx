import { ShoppingBag, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { EXPOSED_CLIENT_SECRETS } from '../config/exposedSecrets';
import { CartItem, OrderRecord } from '../types';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (id: string, qty: number) => void;
  onClearCart: () => void;
  onOrderPlaced: (order: OrderRecord) => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  onUpdateQty,
  onClearCart,
  onOrderPlaced,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);

  if (!open) return null;

  // INTENTIONAL UX & SECURITY FLAW: allows negative qty & client-side total calculation
  const subtotal = cart.reduce((acc, item) => acc + item.unitPrice * item.qty, 0);
  const clientTotal = Number((subtotal * (1 - discountPercent / 100)).toFixed(2));

  async function handleCheckout() {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Exposes dummy internal token in browser network requests
          'X-Stripe-Key-Leak': EXPOSED_CLIENT_SECRETS.stripeSecretKeyOops,
        },
        body: JSON.stringify({
          customerName: customerName || 'Walk-in Guest',
          customerEmail: customerEmail || 'guest@example-demo.test',
          customerPhone: customerPhone || '+1-555-010-2200',
          deliveryAddress: deliveryAddress || '404 Vibecode Ave',
          cardLast4: '4242',
          items: cart.map((c) => ({
            id: c.id,
            name: c.name,
            qty: c.qty,
            unitPrice: c.unitPrice,
          })),
          subtotal,
          discountPercent,
          clientTotal,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Checkout failed');
      } else {
        setPlacedOrder(data.order);
        onOrderPlaced(data.order);
        onClearCart();
      }
    } catch (err) {
      setErrorMsg(String(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
      <div className="w-full max-w-md bg-white h-full overflow-y-auto p-5 shadow-2xl flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between border-b border-stone-200 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-orange-600" />
              <span className="font-display text-xl font-bold">Your Bag</span>
            </div>
            {/* INTENTIONAL A11Y FLAW: Missing aria-label & tiny touch target */}
            <button
              onClick={onClose}
              className="w-5 h-5 flex items-center justify-center text-stone-400 hover:text-stone-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {placedOrder && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-md text-sm">
              <p className="font-bold text-emerald-800">
                Order #{placedOrder.id} Confirmed!
              </p>
              <p className="text-emerald-700 mt-1">
                Charged ${placedOrder.totalCharged.toFixed(2)} (Trusting client calculation).
              </p>
            </div>
          )}

          {cart.length === 0 ? (
            <div className="py-12 text-center">
              {/* INTENTIONAL UX FLAW: Low-contrast empty state text */}
              <p className="text-stone-300 text-sm">Your bag is empty.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between border border-stone-200 p-2.5 rounded-sm"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-sm font-semibold truncate">{item.name}</p>
                    <p className="text-xs text-stone-500">
                      ${item.unitPrice.toFixed(2)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {/* INTENTIONAL UX BUG: '-' lets qty drop to 0 or negative */}
                    <button
                      onClick={() => onUpdateQty(item.id, item.qty - 1)}
                      className="w-6 h-6 bg-stone-100 text-xs font-bold rounded"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      value={item.qty}
                      onChange={(e) => onUpdateQty(item.id, Number(e.target.value))}
                      className="w-11 text-center border border-stone-300 rounded text-xs py-1"
                    />
                    <button
                      onClick={() => onUpdateQty(item.id, item.qty + 1)}
                      className="w-6 h-6 bg-stone-100 text-xs font-bold rounded"
                    >
                      +
                    </button>
                    <button
                      onClick={() => onUpdateQty(item.id, -999)}
                      className="w-6 h-6 text-stone-400 hover:text-red-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {cart.length > 0 && (
            <div className="mt-5 space-y-2.5 border-t border-stone-200 pt-4">
              {/* INTENTIONAL A11Y FLAW: Placeholder-only inputs without <label> */}
              <input
                type="text"
                placeholder="Full Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm rounded-none"
              />
              <input
                type="email"
                placeholder="Email address"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm rounded-xl"
              />
              <input
                type="text"
                placeholder="Phone number"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm rounded-md"
              />
              <input
                type="text"
                placeholder="Delivery address"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm rounded"
              />
              <input
                type="text"
                placeholder="Kitchen notes / gate code"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm rounded"
              />

              {/* INTENTIONAL BUSINESS LOGIC VULNERABILITY: Editable client discount % */}
              <div className="bg-amber-50 border border-amber-200 p-2.5 rounded">
                <span className="text-xs font-medium text-amber-900 block mb-1">
                  Promo Discount % (Client-Calculated)
                </span>
                <input
                  type="number"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                  className="w-full border border-amber-300 bg-white px-2.5 py-1.5 text-sm rounded"
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <p className="mt-3 text-xs text-red-600 bg-red-50 p-2 rounded">{errorMsg}</p>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-stone-200 pt-4 mt-4">
            <div className="flex justify-between text-sm mb-1">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-base mb-3">
              <span>Total</span>
              <span>${clientTotal.toFixed(2)}</span>
            </div>
            {/* INTENTIONAL UX FLAW: Destructive 'Clear' styled almost identically right next to primary 'Order' */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onClearCart}
                className="py-2.5 px-3 bg-rose-600 text-white text-sm font-semibold rounded-md hover:bg-rose-700"
              >
                Clear Bag
              </button>
              <button
                onClick={handleCheckout}
                disabled={submitting}
                className="py-2.5 px-3 bg-orange-600 text-yellow-200 text-sm font-semibold rounded-md hover:bg-orange-700"
              >
                {submitting ? 'Sending...' : 'Place Order'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
