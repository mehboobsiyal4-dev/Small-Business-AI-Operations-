export type OrderStatus = 'pending' | 'delivered' | 'cancelled';
export type Plan = 'free' | 'pro';

export interface UserProfile {
  uid: string;
  email: string;
  businessName?: string;
  plan: Plan;
  createdAt: any;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  minStock: number;
  costPrice: number;
  salePrice: number;
  ownerId: string;
}

export interface OrderItem {
  productId?: string;
  productName: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone?: string;
  status: OrderStatus;
  totalAmount: number;
  totalCost: number;
  profit: number;
  items: OrderItem[];
  createdAt: any;
  ownerId: string;
}
