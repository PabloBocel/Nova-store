export type DeliveryMode = 'pickup' | 'delivery';
export type PaymentMethod = 'in-person' | 'card' | 'transfer';

export const DELIVERY_FEE = 4.99;

export interface PaymentMethodOption {
  id: PaymentMethod;
  title: string;
  description: string;
}

export const PAYMENT_METHOD_OPTIONS: readonly PaymentMethodOption[] = [
  {
    id: 'in-person',
    title: 'Pay at Pickup / Cash on Delivery',
    description: 'Cash or card when you receive your order',
  },
  {
    id: 'card',
    title: 'Credit or Debit Card',
    description: 'Visa or Mastercard (simulated checkout)',
  },
  {
    id: 'transfer',
    title: 'Bank Transfer',
    description: 'Instant reference confirmation (simulated)',
  },
];

export interface TimeSlot24h {
  time: string;
  available: boolean;
}

export interface Reservation {
  code: string;
  productId: number;
  productTitle: string;
  productThumbnail: string;
  brandLabel: string;
  unitPrice: number;
  quantity: number;
  deliveryMode: DeliveryMode;
  addressText: string;
  notes: string;
  dateIso: string;
  dateLabel: string;
  timeSlot: string;
  customerName: string;
  contactInfo: string;
  paymentMethod: PaymentMethod;
  paymentLabel: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
}

export interface CreateReservationPayload {
  productId: number;
  productTitle: string;
  productThumbnail: string;
  brandLabel: string;
  unitPrice: number;
  quantity: number;
  deliveryMode: DeliveryMode;
  addressText: string;
  notes: string;
  dateIso: string;
  timeSlot: string;
  customerName: string;
  contactInfo: string;
  paymentMethod: PaymentMethod;
}
