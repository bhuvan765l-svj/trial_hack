export interface MenuItem {
  id: string;
  name: string;
  category: 'Burgers' | 'Pizza' | 'Pasta' | 'Sides' | 'Drinks';
  dietary: string[];
  price: number;
  priceDisplay: string;
  description: string;
  image: string;
  badge?: string;
  calories: number;
  prepMins: number;
}

export interface CartItem {
  id: string;
  name: string;
  unitPrice: number;
  qty: number;
  image: string;
}

export interface OrderRecord {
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
}

export interface ReviewItem {
  id: number;
  author: string;
  rating: number;
  commentHtml: string;
  createdAt: string;
}
