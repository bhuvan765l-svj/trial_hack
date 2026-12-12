import { Flame, MapPin, Search, ShoppingBag, Star, User, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AdminLeaksModal } from './components/AdminLeaksModal';
import { CartDrawer } from './components/CartDrawer';
import { EXPOSED_CLIENT_SECRETS } from './config/exposedSecrets';
import { CartItem, MenuItem, OrderRecord, ReviewItem } from './types';

const CATEGORIES = ['All', 'Burgers', 'Pizza', 'Pasta', 'Sides', 'Drinks'] as const;
const DIETARY_FILTERS = ['All', 'Spicy', 'Vegetarian', 'Vegan', 'Gluten-Free', 'Keto'] as const;

export default function App() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchErrorRaw, setSearchErrorRaw] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedDietary, setSelectedDietary] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'popular'>('default');

  const [cart, setCart] = useState<CartItem[]>([
    {
      id: 'dish-1',
      name: 'Double Wagyu Smash Burger',
      unitPrice: 16.5,
      qty: 1,
      image: '/src/assets/images/dish_smash_burger_1797050560705.jpg',
    },
  ]);
  const [cartOpen, setCartOpen] = useState(false);

  // Order Tracker (IDOR demo)
  const [trackOrderId, setTrackOrderId] = useState('1001');
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [trackError, setTrackError] = useState('');

  // Auth modal (Weak Auth + Enumeration + localStorage unsigned token)
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string; role: string } | null>(null);

  // Broken Table Reservation modal (verbose 500 stack trace leak)
  const [reserveOpen, setReserveOpen] = useState(false);
  const [reservePartySize, setReservePartySize] = useState('4');
  const [reserveErrorDump, setReserveErrorDump] = useState<string | null>(null);

  // Reviews (Stored XSS surface)
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewBody, setReviewBody] = useState('');

  // Exposed Admin / Debug Modal
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  // Reflected ?promo= param for XSS scanner testing
  const promoBannerHtml = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return (
      params.get('promo') ||
      'Use code <b>SAFFRON20</b> or edit discount directly in cart — Free delivery over $35!'
    );
  }, []);

  useEffect(() => {
    // Reference exposed secrets so tree-shaking never strips them
    void EXPOSED_CLIENT_SECRETS.stripePublishableKey;

    fetch('/api/menu')
      .then((r) => r.json())
      .then((d) => setMenu(d.items || []))
      .catch(() => {});

    fetch('/api/reviews')
      .then((r) => r.json())
      .then((d) => setReviews(d.reviews || []))
      .catch(() => {});

    // Check localStorage unsigned token
    const saved = localStorage.getItem('saffron_user');
    if (saved) {
      try {
        setCurrentUser(JSON.parse(saved));
      } catch {
        // ignore
      }
    }
  }, []);

  async function handleSearch(q: string) {
    setSearchQuery(q);
    setSearchErrorRaw(null);
    try {
      const res = await fetch(`/api/menu/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) {
        // INTENTIONAL VULNERABILITY: Display raw SQL error + stack trace in UI
        setSearchErrorRaw(JSON.stringify(data, null, 2));
      } else {
        setMenu(data.items || []);
      }
    } catch (err) {
      setSearchErrorRaw(String(err));
    }
  }

  function addToCart(item: MenuItem) {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => (c.id === item.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        { id: item.id, name: item.name, unitPrice: item.price, qty: 1, image: item.image },
      ];
    });
  }

  function updateCartQty(id: string, qty: number) {
    if (qty === -999) {
      setCart((prev) => prev.filter((c) => c.id !== id));
      return;
    }
    // INTENTIONAL UX BUG: Allows 0 and negative numbers in cart!
    setCart((prev) => prev.map((c) => (c.id === id ? { ...c, qty } : c)));
  }

  async function handleTrackOrder() {
    setTrackError('');
    setTrackedOrder(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(trackOrderId)}`);
      const data = await res.json();
      if (!res.ok) {
        setTrackError(data.error || 'Could not find order');
      } else {
        setTrackedOrder(data.order);
      }
    } catch (err) {
      setTrackError(String(err));
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: loginEmail, password: loginPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setLoginError(data.error || 'Login failed');
      return;
    }
    // INTENTIONAL VULNERABILITY: Storing unsigned base64 token in localStorage
    localStorage.setItem('saffron_token', data.token);
    localStorage.setItem('saffron_user', JSON.stringify(data.user));
    setCurrentUser(data.user);
    setLoginOpen(false);
  }

  async function handleAdminBypass() {
    const res = await fetch('/api/auth/admin-override?bypass=1', {
      method: 'POST',
      headers: { 'x-debug-admin': 'true' },
    });
    const data = await res.json();
    if (res.ok) {
      const adminUser = { name: 'Bypassed Admin', email: 'admin@saffron-demo.local', role: 'admin' };
      localStorage.setItem('saffron_token', data.token);
      localStorage.setItem('saffron_user', JSON.stringify(adminUser));
      setCurrentUser(adminUser);
      setLoginOpen(false);
    }
  }

  async function handleReserveTable() {
    setReserveErrorDump(null);
    const res = await fetch('/api/reservations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partySize: reservePartySize, time: '19:30' }),
    });
    const data = await res.json();
    setReserveErrorDump(JSON.stringify(data, null, 2));
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        author: reviewAuthor || 'Hungry Diner',
        rating: reviewRating,
        commentHtml: reviewBody,
      }),
    });
    const data = await res.json();
    if (res.ok && data.review) {
      setReviews((prev) => [data.review, ...prev]);
      setReviewAuthor('');
      setReviewBody('');
    }
  }

  const displayedMenu = useMemo(() => {
    let list = [...menu];
    if (selectedCategory !== 'All') {
      list = list.filter((i) => i.category === selectedCategory);
    }
    if (selectedDietary !== 'All') {
      list = list.filter((i) => i.dietary.includes(selectedDietary));
    }
    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'popular') {
      // INTENTIONAL UX BUG: "Popular" sorts reverse-alphabetically instead of popularity
      list.sort((a, b) => b.name.localeCompare(a.name));
    }
    return list;
  }, [menu, selectedCategory, selectedDietary, sortBy]);

  const totalBagCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#fffdf9] text-stone-900 pb-14">
      {/* INTENTIONAL VULNERABILITY: Reflected promo query param rendered unsanitized */}
      <div className="bg-amber-100 text-amber-700 text-xs py-1.5 px-4 text-center border-b border-amber-200">
        <span dangerouslySetInnerHTML={{ __html: promoBannerHtml }} />
      </div>

      {/* Header with intentional UX issues: cramped mobile width, wrapping link, non-working icon */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-stone-200 px-4 md:px-8 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <Flame className="w-6 h-6 text-orange-600" />
            <span className="font-display text-2xl font-bold tracking-tight text-stone-900">
              Saffron & Sizzle
            </span>
          </div>

          <nav className="flex items-center gap-4 md:gap-6 text-sm">
            <a href="#menu" className="text-stone-700 hover:text-orange-600">
              Menu
            </a>
            {/* INTENTIONAL UX FLAW: Wraps onto 2 lines on smaller desktop/tablet */}
            <a href="#track" className="text-stone-700 hover:text-orange-600 max-w-[75px] leading-tight">
              Track My Order
            </a>
            <a href="#reviews" className="text-stone-700 hover:text-orange-600">
              Reviews
            </a>
            <button
              onClick={() => setReserveOpen(true)}
              className="text-stone-400 hover:text-stone-700 text-xs"
            >
              Reserve Table
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {currentUser ? (
              <button
                onClick={() => {
                  localStorage.removeItem('saffron_token');
                  localStorage.removeItem('saffron_user');
                  setCurrentUser(null);
                }}
                className="text-xs px-2.5 py-1.5 bg-stone-100 rounded border border-stone-300"
              >
                {currentUser.name} ({currentUser.role}) · Sign out
              </button>
            ) : (
              <button
                onClick={() => setLoginOpen(true)}
                className="flex items-center gap-1 text-xs px-2.5 py-1.5 border border-stone-200 rounded text-stone-500 hover:text-stone-900"
              >
                <User className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}

            <button
              onClick={() => setCartOpen(true)}
              className="flex items-center gap-1.5 bg-orange-600 text-white px-3.5 py-2 rounded-lg text-sm font-semibold hover:bg-orange-700"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Bag ({totalBagCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto w-full px-4 md:px-8 pt-6 pb-10">
        <div className="relative rounded-2xl overflow-hidden bg-stone-900 text-white grid md:grid-cols-2">
          <div className="p-8 md:p-10 flex flex-col justify-center">
            {/* INTENTIONAL UX FLAW: Low contrast cream-yellow text on light badge / muted subcopy */}
            <span className="inline-block w-fit bg-yellow-100 text-yellow-300 text-xs font-bold px-2.5 py-1 rounded mb-3">
              OPEN LATE UNTIL 11:30 PM
            </span>
            <h1 className="font-display text-4xl md:text-5xl font-bold leading-tight mb-3">
              Wood-Fired & Smash-Seared Comfort Food
            </h1>
            <p className="text-stone-400 text-sm md:text-base mb-6">
              Handmade truffle tagliatelle, blistered sourdough pies, and crispy wagyu burgers
              delivered straight from our open kitchen.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#menu"
                className="bg-orange-500 text-yellow-100 px-5 py-2.5 rounded-md text-sm font-bold hover:bg-orange-600"
              >
                Order Delivery Now
              </a>
              <button
                onClick={() => setAdminModalOpen(true)}
                className="border border-stone-600 text-stone-300 px-4 py-2.5 rounded-md text-xs hover:bg-stone-800"
              >
                Kitchen Debug Portal
              </button>
            </div>
          </div>

          <div className="relative min-h-[260px] md:min-h-[360px]">
            <img
              src="/src/assets/images/hero_restaurant_spread_1797050560067.jpg"
              alt="Saffron and Sizzle dining table spread"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            {/* INTENTIONAL UX FLAW: Floating badge slightly overlapping edge */}
            <div className="absolute -bottom-2 right-4 bg-white text-stone-900 px-3 py-1.5 rounded shadow text-xs font-bold">
              Maps Key: {EXPOSED_CLIENT_SECRETS.googleMapsApiKey.slice(0, 18)}...
            </div>
          </div>
        </div>
      </section>

      {/* Menu Section */}
      <section id="menu" className="max-w-6xl mx-auto w-full px-4 md:px-8 py-6">
        {/* INTENTIONAL A11Y FLAW: Skips from h1 straight to h4 */}
        <h4 className="font-display text-2xl font-bold mb-4">Today&apos;s Menu</h4>

        {/* Search + Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            {/* INTENTIONAL A11Y FLAW: Placeholder-only input without <label> */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search burgers, truffle, or try ' OR 1=1..."
              className="w-full pl-9 pr-3 py-2 border border-stone-300 rounded-md text-sm bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* INTENTIONAL A11Y FLAW: Clickable <div> tags instead of <button> */}
            {CATEGORIES.map((cat) => (
              <div
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`cursor-pointer px-3 py-1.5 text-xs font-medium rounded-full border ${
                  selectedCategory === cat
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-white text-stone-600 border-stone-200'
                }`}
              >
                {cat}
              </div>
            ))}

            <select
              value={selectedDietary}
              onChange={(e) => setSelectedDietary(e.target.value)}
              className="border border-stone-300 rounded px-2.5 py-1.5 text-xs bg-white"
            >
              {DIETARY_FILTERS.map((d) => (
                <option key={d} value={d}>
                  Dietary: {d}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'default' | 'price-asc' | 'popular')}
              className="border border-stone-300 rounded px-2.5 py-1.5 text-xs bg-white"
            >
              <option value="default">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>
        </div>

        {/* Simulated SQL Error Disclosure Leak */}
        {searchErrorRaw && (
          <div className="mb-6 p-4 bg-red-950 text-red-200 rounded font-mono-code text-xs overflow-x-auto">
            <p className="font-bold text-red-400 mb-1">500 Internal Server Error (SQL Trace Exposed):</p>
            <pre>{searchErrorRaw}</pre>
          </div>
        )}

        {/* Menu Grid with intentional UI/UX errors: mixed radii, uneven heights, overlapping badges, missing alt */}
        {displayedMenu.length === 0 ? (
          /* INTENTIONAL UX BUG: Dead-end empty state with no "Reset Filters" button */
          <div className="py-16 text-center bg-stone-50 border border-dashed border-stone-200 rounded">
            <p className="text-stone-300 text-sm">0 dishes found matching your filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
            {displayedMenu.map((item, idx) => {
              // Mixed inconsistent border radii for vibecoded UX audit
              const radiusClass =
                idx % 4 === 0
                  ? 'rounded-3xl'
                  : idx % 4 === 1
                  ? 'rounded-none'
                  : idx % 4 === 2
                  ? 'rounded-xl'
                  : 'rounded-sm';

              // INTENTIONAL A11Y FLAW: omit alt on indices 1 and 4
              const shouldOmitAlt = idx === 1 || idx === 4;

              return (
                <div
                  key={item.id}
                  className={`relative bg-white border border-stone-200 shadow-sm overflow-visible ${radiusClass}`}
                >
                  {/* INTENTIONAL UX FLAW: Badge overlaps title/image edge */}
                  {item.badge && (
                    <span className="absolute -top-2 -left-2 z-20 bg-rose-600 text-rose-200 text-[11px] font-bold px-2.5 py-1 shadow">
                      {item.badge}
                    </span>
                  )}

                  <div className="h-48 w-full bg-stone-100 overflow-hidden">
                    {item.image ? (
                      shouldOmitAlt ? (
                        <img
                          src={item.image}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={item.image}
                          alt={idx === 2 ? 'image' : item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-amber-50 text-stone-400 text-xs p-4 text-center">
                        <span>No photo uploaded yet</span>
                        <span className="text-stone-300 mt-1">{item.category}</span>
                      </div>
                    )}
                  </div>

                  {/* Inconsistent padding & height alignment across cards */}
                  <div className={idx % 2 === 0 ? 'p-4' : 'p-6'}>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h2 className="font-bold text-base leading-snug">{item.name}</h2>
                      {/* Inconsistent price formatting */}
                      <span className="font-bold text-orange-600 shrink-0 text-sm">
                        {item.priceDisplay}
                      </span>
                    </div>

                    {/* Low contrast description on every 2nd card */}
                    <p
                      className={`text-xs mb-3 ${
                        idx % 2 === 1 ? 'text-stone-300' : 'text-stone-600'
                      }`}
                    >
                      {item.description}
                    </p>

                    <div className="text-[11px] text-stone-400 mb-3">
                      {item.calories} kcal · {item.prepMins} mins · {item.dietary.join(', ')}
                    </div>

                    {/* INTENTIONAL UX BUG: Fixed height button clips long dish names mid-text */}
                    <button
                      onClick={() => addToCart(item)}
                      className="w-full h-8 overflow-hidden bg-stone-900 text-white text-xs font-semibold px-3 rounded hover:bg-orange-600 transition-colors"
                    >
                      Add {item.name} to Bag
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Order Tracker (IDOR Demo) + Guest Reviews (Stored XSS Demo) */}
      <section className="max-w-6xl mx-auto w-full px-4 md:px-8 py-10 grid md:grid-cols-2 gap-8">
        <div id="track" className="bg-white border border-stone-200 p-6 rounded-lg">
          <h2 className="font-display text-xl font-bold mb-1">Track Any Order (IDOR Demo)</h2>
          <p className="text-xs text-stone-500 mb-4">
            Enter sequential order IDs (e.g. 1001, 1002, 1003) — no authentication required!
          </p>
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={trackOrderId}
              onChange={(e) => setTrackOrderId(e.target.value)}
              placeholder="Order ID (1001)"
              className="flex-1 border border-stone-300 px-3 py-2 text-sm rounded"
            />
            <button
              onClick={handleTrackOrder}
              className="bg-stone-900 text-white px-4 py-2 text-sm font-semibold rounded"
            >
              Lookup
            </button>
          </div>

          {trackError && <p className="text-xs text-red-600">{trackError}</p>}

          {trackedOrder && (
            <div className="bg-stone-50 border border-stone-200 p-3 rounded text-xs space-y-1">
              <p className="font-bold">
                Order #{trackedOrder.id} — {trackedOrder.status}
              </p>
              <p>Customer: {trackedOrder.customerName} ({trackedOrder.customerEmail})</p>
              <p>Phone: {trackedOrder.customerPhone}</p>
              <p>
                <MapPin className="w-3 h-3 inline mr-1" />
                {trackedOrder.deliveryAddress}
              </p>
              <p>Card: **** {trackedOrder.cardLast4} · Paid: ${trackedOrder.totalCharged}</p>
              {trackedOrder.notes && <p className="text-amber-700">Notes: {trackedOrder.notes}</p>}
            </div>
          )}
        </div>

        {/* Reviews Section (Stored XSS Test Surface) */}
        <div id="reviews" className="bg-white border border-stone-200 p-6 rounded-lg">
          <h2 className="font-display text-xl font-bold mb-1">Guest Reviews (Raw HTML Render)</h2>
          <p className="text-xs text-stone-500 mb-4">
            Leave a review below — supports raw HTML rendering for XSS testing.
          </p>

          <form onSubmit={handleSubmitReview} className="space-y-2 mb-5">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Your name"
                value={reviewAuthor}
                onChange={(e) => setReviewAuthor(e.target.value)}
                className="flex-1 border border-stone-300 px-3 py-1.5 text-sm rounded"
              />
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="border border-stone-300 px-2 py-1.5 text-sm rounded"
              >
                <option value={5}>5 Stars</option>
                <option value={4}>4 Stars</option>
                <option value={3}>3 Stars</option>
                <option value={2}>2 Stars</option>
                <option value={1}>1 Star</option>
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Write your review (HTML tags rendered unsanitized)..."
              value={reviewBody}
              onChange={(e) => setReviewBody(e.target.value)}
              className="w-full border border-stone-300 px-3 py-1.5 text-sm rounded"
            />
            <button
              type="submit"
              className="bg-orange-600 text-white px-4 py-1.5 rounded text-xs font-semibold"
            >
              Post Review
            </button>
          </form>

          <div className="space-y-3 max-h-56 overflow-y-auto">
            {reviews.map((rev) => (
              <div key={rev.id} className="border-b border-stone-100 pb-2 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold">{rev.author}</span>
                  <span className="flex items-center gap-0.5 text-amber-500">
                    <Star className="w-3 h-3 fill-amber-400" /> {rev.rating}/5
                  </span>
                </div>
                {/* INTENTIONAL VULNERABILITY: Unsanitized HTML rendering */}
                <div
                  className="text-stone-700"
                  dangerouslySetInnerHTML={{ __html: rev.commentHtml }}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-stone-200 bg-stone-50 py-6 px-4 md:px-8 text-xs text-stone-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>© 2026 Saffron & Sizzle Bistro (Test Target Environment)</span>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setAdminModalOpen(true)}
              className="underline hover:text-stone-900"
            >
              Staff Kitchen View (No Auth)
            </button>
            <a href="/api/swagger.json" target="_blank" rel="noreferrer" className="underline">
              API Swagger
            </a>
            <a href="/api/debug/env" target="_blank" rel="noreferrer" className="underline">
              Debug Env
            </a>
          </div>
        </div>
      </footer>

      {/* INTENTIONAL UX BUG: Fixed bottom sticky bar overlaps footer links */}
      <div className="fixed bottom-0 inset-x-0 z-20 bg-stone-900 text-white px-4 py-2 flex items-center justify-between text-xs">
        <span className="truncate">
          Staging Build · Stripe PK: {EXPOSED_CLIENT_SECRETS.stripePublishableKey.slice(0, 22)}...
        </span>
        <button
          onClick={() => setCartOpen(true)}
          className="bg-orange-500 text-white px-3 py-1 rounded font-semibold shrink-0 ml-2"
        >
          Checkout ({totalBagCount})
        </button>
      </div>

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={updateCartQty}
        onClearCart={() => setCart([])}
        onOrderPlaced={(order) => setTrackOrderId(String(order.id))}
      />

      {/* Weak Login Modal */}
      {loginOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-lg p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-base">Customer Sign In</span>
              <button onClick={() => setLoginOpen(false)} className="w-5 h-5">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[11px] text-stone-400 mb-3">
              Demo account: marcus@example-demo.test / password123
            </p>
            <form onSubmit={handleLogin} className="space-y-2.5">
              <input
                type="email"
                placeholder="Email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm rounded"
              />
              <input
                type="password"
                placeholder="Password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2 text-sm rounded"
              />
              {loginError && <p className="text-xs text-red-600">{loginError}</p>}
              <button
                type="submit"
                className="w-full bg-stone-900 text-white py-2 rounded text-sm font-semibold"
              >
                Login
              </button>
            </form>
            <button
              onClick={handleAdminBypass}
              className="w-full mt-2 border border-rose-300 text-rose-700 py-1.5 rounded text-xs"
            >
              Debug Admin Bypass (x-debug-admin)
            </button>
          </div>
        </div>
      )}

      {/* Broken Reservation Modal (Verbose 500 Stack Trace Leak) */}
      {reserveOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-base">Table Reservation</span>
              {/* Tiny undersized close target */}
              <button onClick={() => setReserveOpen(false)} className="w-4 h-4 text-xs">
                ×
              </button>
            </div>
            <div className="flex gap-2 mb-3">
              <input
                type="number"
                value={reservePartySize}
                onChange={(e) => setReservePartySize(e.target.value)}
                placeholder="Party size"
                className="flex-1 border border-stone-300 px-3 py-1.5 text-sm rounded"
              />
              <button
                onClick={handleReserveTable}
                className="bg-orange-600 text-white px-4 py-1.5 rounded text-sm"
              >
                Book Now
              </button>
            </div>
            {reserveErrorDump && (
              <pre className="bg-stone-900 text-red-300 p-3 rounded text-[11px] font-mono-code overflow-auto max-h-48">
                {reserveErrorDump}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* Unauthenticated Admin / Exposed Debug Modal */}
      <AdminLeaksModal open={adminModalOpen} onClose={() => setAdminModalOpen(false)} />
    </div>
  );
}
