export interface Cart {
  id?: string;
  userId: string;
  items: CartItem[];
  deliveryAddress: DeliveryAddress;
  paymentMethod: PaymentMethod;
  total: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CartItem {
  productId: string;
  name: string;
  milk: string;
  size: string;
  sugar: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  imageUrl?: string;
}

export interface Order {
  id?: string;
  userId: string;
  items: CartItem[];
  total: number;
  status: 'preparing' | 'out for delivery' | 'delivered';
  estimatedDelivery: Date;
  createdAt: Date;
  updatedAt?: Date;
  deliveryAddress?: DeliveryAddress;
  paymentMethod?: PaymentMethod;
}

export interface DeliveryAddress {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  instructions?: string;
}

export interface PaymentMethod {
  type: 'card' | 'cash' | 'starpay' | 'gcash';
  cardLast4?: string;
  cardBrand?: string;
}
