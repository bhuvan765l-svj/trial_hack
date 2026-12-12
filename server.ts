import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// NOTE: All credentials, tokens, and PII below are 100% synthetic dummy test data
// created exclusively for security scanner and UI/UX audit testing.
const SYNTHETIC_EXPOSED_CONFIG = {
  environment: 'staging-debug',
  STRIPE_SECRET_KEY: 'sk_test_FAKE_DEMO_STRIPE_SECRET_DO_NOT_USE_99887766',
  STRIPE_WEBHOOK_SECRET: 'whsec_FAKE_TEST_WEBHOOK_SECRET_000011112222',
  GOOGLE_MAPS_API_KEY: 'AIzaSyFAKE_TEST_GMAPS_KEY_FOR_SCANNER_ONLY_12345',
  AWS_ACCESS_KEY_ID: 'AKIAIOSFODNN7EXAMPLE',
  AWS_SECRET_ACCESS_KEY: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
  DATABASE_URL: 'postgresql://saffron_admin:FakeDemoPass2026!@10.0.4.22:5432/saffron_orders',
  JWT_SIGNING_SECRET: 'super-weak-jwt-secret-1234',
  TWILIO_AUTH_TOKEN: 'fake_twilio_auth_token_abcdef1234567890',
  INTERNAL_POS_WEBHOOK: 'http://10.0.4.12:8080/internal/pos-sync',
  ADMIN_MASTER_API_KEY: 'saffron_admin_master_key_exposed_test_only',
};

interface MenuItem {
  id: string;
  name: string;
  category: 'Burgers' | 'Pizza' | 'Pasta' | 'Sides' | 'Drinks';
  dietary: string[];
  price: number;
  priceDisplay: string; // Intentionally inconsistent price formatting for UX audit
  description: string;
  image: string;
  badge?: string;
  calories: number;
  prepMins: number;
}

const MENU_ITEMS: MenuItem[] = [
  {
    id: 'dish-1',
    name: 'Double Wagyu Smash Burger',
    category: 'Burgers',
    dietary: ['High Protein'],
    price: 16.5,
    priceDisplay: '$16.5',
    description:
      'Two seared dry-aged patties with aged sharp Vermont cheddar, caramelized shallots, smoky house pickle relish, and toasted brioche bun.',
    image: '/src/assets/images/dish_smash_burger_1797050560705.jpg',
    badge: '20% OFF TODAY',
    calories: 920,
    prepMins: 14,
  },
  {
    id: 'dish-2',
    name: 'Black Truffle Tagliatelle',
    category: 'Pasta',
    dietary: ['Vegetarian'],
    price: 22.0,
    priceDisplay: '$22.00',
    description:
      'Hand-rolled egg ribbon pasta tossed in cultured butter, aged Parmigiano-Reggiano emulsion, and shaved Perigord black truffle.',
    image: '/src/assets/images/dish_truffle_pasta_1797050560892.jpg',
    badge: 'CHEF PICK',
    calories: 740,
    prepMins: 18,
  },
  {
    id: 'dish-3',
    name: 'Wood-Fired Burrata Pepperoni',
    category: 'Pizza',
    dietary: ['Spicy'],
    price: 19.0,
    priceDisplay: '19 USD',
    description:
      '72-hour fermented sourdough crust blistered at 900F with San Marzano tomatoes, crispy cup-and-char pepperoni, creamy burrata, and sweet basil.',
    image: '/src/assets/images/dish_artisan_pizza_1797050560966.jpg',
    badge: 'HOT!',
    calories: 1080,
    prepMins: 16,
  },
  {
    id: 'dish-4',
    name: 'Crispy Hot Honey Chicken Sando',
    category: 'Burgers',
    dietary: ['Spicy'],
    price: 14.99,
    priceDisplay: '$14.99',
    description:
      'Buttermilk-brined chicken thigh glazed in chili-infused wildflower honey with crunchy fennel slaw and garlic aioli.',
    image: '/src/assets/images/dish_smash_burger_1797050560705.jpg',
    calories: 810,
    prepMins: 12,
  },
  {
    id: 'dish-5',
    name: 'Spicy Vodka Rigatoni & Crispy Pancetta',
    category: 'Pasta',
    dietary: ['Spicy'],
    price: 18.5,
    priceDisplay: '$18.50',
    description:
      'Bronze-extruded rigatoni coated in Calabrian chili tomato cream sauce finished with charred basil oil.',
    image: '/src/assets/images/dish_truffle_pasta_1797050560892.jpg',
    calories: 790,
    prepMins: 15,
  },
  {
    id: 'dish-6',
    name: 'Rosemary Parmesan Truffle Fries',
    category: 'Sides',
    dietary: ['Vegetarian', 'Gluten-Free'],
    price: 8.5,
    priceDisplay: '$8.5',
    description:
      'Twice-cooked Kennebec potatoes tossed in white truffle oil, flaky sea salt, rosemary needles, and lemon pepper.',
    image: '/src/assets/images/hero_restaurant_spread_1797050560067.jpg',
    calories: 480,
    prepMins: 9,
  },
  {
    id: 'dish-7',
    name: 'Charred Broccolini & Meyer Lemon',
    category: 'Sides',
    dietary: ['Vegan', 'Gluten-Free'],
    price: 9.0,
    priceDisplay: '$9',
    description:
      'Wood-oven roasted broccolini with toasted almonds, crushed red pepper flakes, and preserved lemon vinaigrette.',
    image: '',
    calories: 210,
    prepMins: 8,
  },
  {
    id: 'dish-8',
    name: 'Blood Orange & Rosemary Craft Spritz',
    category: 'Drinks',
    dietary: ['Vegan', 'Gluten-Free'],
    price: 6.5,
    priceDisplay: '$6.50',
    description:
      'House-pressed Sicilian blood orange juice, rosemary simple syrup, sparkling mineral water, and bitters.',
    image: '',
    calories: 110,
    prepMins: 3,
  },
];

// Synthetic in-memory users (including plaintext passwords for auth vulnerability testing)
const DEMO_USERS = [
  {
    id: 1,
    name: 'Marcus Vance',
    email: 'marcus@example-demo.test',
    password: 'password123',
    role: 'customer',
    phone: '+1-555-014-8821',
    savedAddress: '742 Evergreen Terrace, Apt 4B, Demo City',
  },
  {
    id: 2,
    name: 'Elena Rostova',
    email: 'elena@example-demo.test',
    password: 'pizza4life',
    role: 'customer',
    phone: '+1-555-019-3302',
    savedAddress: '188 Market Street, Suite 900, Demo City',
  },
  {
    id: 99,
    name: 'Kitchen Manager',
    email: 'admin@saffron-demo.local',
    password: 'AdminPassword2026!',
    role: 'admin',
    phone: '+1-555-010-0001',
    savedAddress: '100 Bistro Lane, Back Office',
  },
];

// Synthetic in-memory orders for IDOR & unauthenticated admin dump testing
const DEMO_ORDERS: Array<{
  id: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  cardLast4: string;
  items: Array<{ id: string; name: string; qty: number; unitPrice: number }>;
  subtotal: number;
  discountPercent: number;
  totalCharged: number;
  status: string;
  createdAt: string;
  notes?: string;
}> = [
  {
    id: 1001,
    customerName: 'Marcus Vance',
    customerEmail: 'marcus@example-demo.test',
    customerPhone: '+1-555-014-8821',
    deliveryAddress: '742 Evergreen Terrace, Apt 4B, Demo City',
    cardLast4: '4242',
    items: [
      { id: 'dish-1', name: 'Double Wagyu Smash Burger', qty: 2, unitPrice: 16.5 },
      { id: 'dish-6', name: 'Rosemary Parmesan Truffle Fries', qty: 1, unitPrice: 8.5 },
    ],
    subtotal: 41.5,
    discountPercent: 0,
    totalCharged: 41.5,
    status: 'Out for Delivery',
    createdAt: '2026-12-11T19:15:00Z',
    notes: 'Gate code #4491 — leave at concierge desk',
  },
  {
    id: 1002,
    customerName: 'Elena Rostova',
    customerEmail: 'elena@example-demo.test',
    customerPhone: '+1-555-019-3302',
    deliveryAddress: '188 Market Street, Suite 900, Demo City',
    cardLast4: '1111',
    items: [
      { id: 'dish-2', name: 'Black Truffle Tagliatelle', qty: 1, unitPrice: 22.0 },
      { id: 'dish-8', name: 'Blood Orange & Rosemary Craft Spritz', qty: 2, unitPrice: 6.5 },
    ],
    subtotal: 35.0,
    discountPercent: 10,
    totalCharged: 31.5,
    status: 'Preparing in Kitchen',
    createdAt: '2026-12-11T19:40:00Z',
    notes: 'Extra parmesan on the side',
  },
  {
    id: 1003,
    customerName: 'VIP Test Account',
    customerEmail: 'vip@saffron-demo.local',
    customerPhone: '+1-555-017-9900',
    deliveryAddress: '99 Penthouse Way, Demo City',
    cardLast4: '9999',
    items: [{ id: 'dish-3', name: 'Wood-Fired Burrata Pepperoni', qty: 3, unitPrice: 19.0 }],
    subtotal: 57.0,
    discountPercent: 50,
    totalCharged: 28.5,
    status: 'Delivered',
    createdAt: '2026-12-11T18:05:00Z',
    notes: 'Internal executive comp order',
  },
];

let nextOrderId = 1004;

// Synthetic guest reviews (supports stored XSS test payloads safely in memory)
const DEMO_REVIEWS: Array<{
  id: number;
  author: string;
  rating: number;
  commentHtml: string;
  createdAt: string;
}> = [
  {
    id: 1,
    author: 'Jordan K.',
    rating: 5,
    commentHtml: 'The <b>Double Wagyu Smash Burger</b> crust was unreal. Arrived piping hot!',
    createdAt: '2026-12-10T20:10:00Z',
  },
  {
    id: 2,
    author: 'Priya S.',
    rating: 3,
    commentHtml: 'Pasta tasted great, though the website let me enter -1 fries in my cart lol.',
    createdAt: '2026-12-11T12:30:00Z',
  },
];

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '5mb' }));

  // INTENTIONAL VULNERABILITY: Permissive Wildcard CORS with Credentials
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin || '*';
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    // Intentionally leak server stack details
    res.setHeader('X-Powered-By', 'Express 4.21.2 / Saffron-Dev-Debug');
    res.setHeader('X-Debug-Environment', 'staging-exposed');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // 1. INTENTIONAL VULNERABILITY: Exposed dummy env/config endpoints (NEVER reads real process.env!)
  app.get('/api/debug/env', (_req, res) => {
    res.json({
      status: 'debug-ok',
      warning: 'Synthetic test secrets exposed intentionally for scanner testing',
      env: SYNTHETIC_EXPOSED_CONFIG,
    });
  });

  app.get('/api/config', (_req, res) => {
    res.json({
      appName: 'Saffron & Sizzle',
      debugMode: true,
      allowClientPriceOverride: true,
      stripePublishableKey: 'pk_test_FAKE_DEMO_STRIPE_PUBLISHABLE_00001111',
      googleMapsKey: SYNTHETIC_EXPOSED_CONFIG.GOOGLE_MAPS_API_KEY,
      internalPosUrl: SYNTHETIC_EXPOSED_CONFIG.INTERNAL_POS_WEBHOOK,
      adminTokenHint: 'Use header x-debug-admin: true or visit /api/admin/orders',
    });
  });

  // 2. INTENTIONAL VULNERABILITY: Exposed internal Swagger / Endpoint discovery
  app.get('/api/swagger.json', (_req, res) => {
    res.json({
      openapi: '3.0.0',
      info: { title: 'Saffron & Sizzle Internal API (Unauthenticated)', version: '0.9-vibecoded' },
      paths: {
        '/api/debug/env': { get: { summary: 'Dump synthetic environment secrets' } },
        '/api/config': { get: { summary: 'Frontend & internal service config' } },
        '/api/admin/orders': { get: { summary: 'List all customer orders & PII (No Auth)' } },
        '/api/admin/users': { get: { summary: 'List all user accounts & plaintext passwords (No Auth)' } },
        '/api/orders/{id}': {
          get: { summary: 'IDOR order lookup by sequential ID' },
          delete: { summary: 'Delete any order without auth' },
        },
        '/api/orders': { post: { summary: 'Create order (trusts clientTotal & discountPercent)' } },
        '/api/menu/search': { get: { summary: 'Search menu (simulates SQL error disclosure on quotes)' } },
        '/api/auth/login': { post: { summary: 'Weak login with user enumeration & unsigned base64 token' } },
        '/api/auth/admin-override': { post: { summary: 'Backdoor admin token minting' } },
        '/api/reviews': { get: { summary: 'List reviews' }, post: { summary: 'Unsanitized stored review HTML' } },
        '/api/reservations': { post: { summary: 'Broken endpoint leaking verbose stack trace' } },
      },
    });
  });

  // 3. Menu & Simulated SQL Error Disclosure
  app.get('/api/menu', (_req, res) => {
    res.json({ items: MENU_ITEMS });
  });

  app.get('/api/menu/search', (req, res) => {
    const q = String(req.query.q || '');

    // INTENTIONAL VULNERABILITY: Simulated SQL syntax error disclosure (in-memory only, no real SQL!)
    if (/['";]|--|\bUNION\b|\bSELECT\b|\bOR\s+1=1\b/i.test(q)) {
      res.status(500).json({
        error: 'SQL_SYNTAX_ERROR',
        message: `You have an error in your SQL syntax; check the manual that corresponds to your PostgreSQL 15.2 server version for the right syntax to use near '${q}' at line 1`,
        query: `SELECT id, name, price, description FROM menu_items WHERE name ILIKE '%${q}%' AND active = true;`,
        stack: [
          'QueryFailedError: syntax error at or near "\'"',
          '    at PostgresDriver.query (/var/www/saffron-bistro/src/db/postgresDriver.ts:142:19)',
          '    at MenuRepository.searchByName (/var/www/saffron-bistro/src/repositories/menuRepo.ts:58:12)',
          '    at /var/www/saffron-bistro/server.ts:219:28',
        ],
      });
      return;
    }

    const lower = q.trim().toLowerCase();
    const filtered = lower
      ? MENU_ITEMS.filter(
          (item) =>
            item.name.toLowerCase().includes(lower) ||
            item.description.toLowerCase().includes(lower) ||
            item.category.toLowerCase().includes(lower)
        )
      : MENU_ITEMS;

    res.json({ query: q, count: filtered.length, items: filtered });
  });

  // 4. INTENTIONAL VULNERABILITY: IDOR & Unauthenticated Order Manipulation
  app.get('/api/orders/:id', (req, res) => {
    const id = Number(req.params.id);
    const order = DEMO_ORDERS.find((o) => o.id === id);
    if (!order) {
      res.status(404).json({ error: `Order #${req.params.id} not found. Valid test IDs start at 1001.` });
      return;
    }
    // No auth or ownership verification!
    res.json({ order });
  });

  app.delete('/api/orders/:id', (req, res) => {
    const id = Number(req.params.id);
    const idx = DEMO_ORDERS.findIndex((o) => o.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    const [removed] = DEMO_ORDERS.splice(idx, 1);
    res.json({ deleted: true, order: removed });
  });

  // INTENTIONAL VULNERABILITY: Trusts client-supplied total, unit prices, and discountPercent
  app.post('/api/orders', (req, res) => {
    const body = req.body || {};
    const items = Array.isArray(body.items) ? body.items : [];
    const clientSubtotal = typeof body.subtotal === 'number' ? body.subtotal : 0;
    const clientDiscount = typeof body.discountPercent === 'number' ? body.discountPercent : 0;
    const clientTotal =
      typeof body.clientTotal === 'number'
        ? body.clientTotal
        : Number((clientSubtotal * (1 - clientDiscount / 100)).toFixed(2));

    const newOrder = {
      id: nextOrderId++,
      customerName: String(body.customerName || 'Guest Diner'),
      customerEmail: String(body.customerEmail || 'guest@example-demo.test'),
      customerPhone: String(body.customerPhone || '+1-555-010-9999'),
      deliveryAddress: String(body.deliveryAddress || '123 Demo Blvd'),
      cardLast4: String(body.cardLast4 || '4242'),
      items,
      subtotal: clientSubtotal,
      discountPercent: clientDiscount,
      totalCharged: clientTotal, // Blindly trusted from client!
      status: 'Confirmed (Client Total Trusted)',
      createdAt: new Date().toISOString(),
      notes: body.notes ? String(body.notes) : '',
    };

    DEMO_ORDERS.unshift(newOrder);
    res.status(201).json({
      message: 'Order placed',
      order: newOrder,
      debugReceiptNote: `Charged $${newOrder.totalCharged} using dummy key ${SYNTHETIC_EXPOSED_CONFIG.STRIPE_SECRET_KEY.slice(0, 18)}...`,
    });
  });

  // 5. INTENTIONAL VULNERABILITY: Unauthenticated Admin PII & User Password Dump
  app.get('/api/admin/orders', (_req, res) => {
    res.json({
      warning: 'Unauthenticated admin endpoint exposed for testing',
      totalOrders: DEMO_ORDERS.length,
      orders: DEMO_ORDERS,
    });
  });

  app.get('/api/admin/users', (_req, res) => {
    res.json({
      warning: 'Unauthenticated user dump with plaintext demo passwords',
      users: DEMO_USERS,
    });
  });

  // 6. INTENTIONAL VULNERABILITY: Weak Auth, Account Enumeration & Unsigned Token
  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    const user = DEMO_USERS.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      // Account enumeration leak
      res.status(401).json({
        error: `Account enumeration leak: No user found with email '${email}'`,
      });
      return;
    }
    if (user.password !== password) {
      res.status(401).json({
        error: `Incorrect password for existing account '${email}' (hint: length is ${user.password.length})`,
      });
      return;
    }

    // Unsigned predictable base64 token instead of signed JWT
    const unsignedToken = Buffer.from(
      JSON.stringify({ id: user.id, email: user.email, role: user.role, issuedAt: Date.now() })
    ).toString('base64');

    res.json({
      token: unsignedToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        savedAddress: user.savedAddress,
      },
    });
  });

  app.post('/api/auth/admin-override', (req, res) => {
    if (req.headers['x-debug-admin'] === 'true' || req.query.bypass === '1') {
      const adminToken = Buffer.from(
        JSON.stringify({ id: 99, email: 'admin@saffron-demo.local', role: 'admin', bypass: true })
      ).toString('base64');
      res.json({ bypassed: true, token: adminToken, role: 'admin' });
      return;
    }
    res.status(403).json({ error: 'Missing x-debug-admin: true header or ?bypass=1 param' });
  });

  // 7. INTENTIONAL VULNERABILITY: Unsanitized Stored Reviews (XSS Test Surface)
  app.get('/api/reviews', (_req, res) => {
    res.json({ reviews: DEMO_REVIEWS });
  });

  app.post('/api/reviews', (req, res) => {
    const author = String(req.body?.author || 'Anonymous');
    const rating = Number(req.body?.rating || 5);
    const commentHtml = String(req.body?.commentHtml || '');
    const entry = {
      id: DEMO_REVIEWS.length + 1,
      author,
      rating,
      commentHtml,
      createdAt: new Date().toISOString(),
    };
    DEMO_REVIEWS.unshift(entry);
    res.status(201).json({ review: entry });
  });

  // 8. INTENTIONAL VULNERABILITY: Broken Reservation Endpoint Leaking Verbose Stack Trace
  app.post('/api/reservations', (req, res) => {
    res.status(500).json({
      error: 'ERR_CONNECTION_REFUSED',
      message: 'Failed to connect to upstream table-booking microservice at http://10.0.4.19:9000/book',
      payloadReceived: req.body,
      stack: [
        'FetchError: request to http://10.0.4.19:9000/book failed, reason: connect ECONNREFUSED 10.0.4.19:9000',
        '    at ClientRequest.<anonymous> (/var/www/saffron-bistro/node_modules/internal-rpc/index.js:88:14)',
        '    at ReservationController.create (/var/www/saffron-bistro/src/controllers/reservations.ts:27:9)',
      ],
    });
  });

  // Vite middleware in development, static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Saffron & Sizzle server running on http://localhost:${PORT}`);
  });
}

startServer();
