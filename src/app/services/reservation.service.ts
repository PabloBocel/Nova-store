import { Injectable, computed, signal } from '@angular/core';
import {
  CreateReservationPayload,
  DELIVERY_FEE,
  PAYMENT_METHOD_OPTIONS,
  PaymentMethod,
  Reservation,
  TimeSlot24h,
} from '../models/reservation.model';

const STORAGE_KEY = 'nova_store_reservations_v2';
const BASE_TIME_SLOTS_24H: readonly string[] = [
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
];

@Injectable({ providedIn: 'root' })
export class ReservationService {
  readonly reservations = signal<Reservation[]>(this.loadFromStorage());
  readonly count = computed(() => this.reservations().length);
  readonly panelOpen = signal(false);

  openPanel(): void {
    this.panelOpen.set(true);
  }

  closePanel(): void {
    this.panelOpen.set(false);
  }

  togglePanel(): void {
    this.panelOpen.update((open) => !open);
  }

  getTodayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  addDays(baseIso: string, delta: number): string {
    const [y, m, d] = baseIso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + delta);
    const ry = dt.getFullYear();
    const rm = String(dt.getMonth() + 1).padStart(2, '0');
    const rd = String(dt.getDate()).padStart(2, '0');
    return `${ry}-${rm}-${rd}`;
  }

  formatReadableDate(iso: string): string {
    if (!iso) return 'Not selected';
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  getPaymentLabel(method: PaymentMethod): string {
    const found = PAYMENT_METHOD_OPTIONS.find((item) => item.id === method);
    return found ? found.title : PAYMENT_METHOD_OPTIONS[0].title;
  }

  /**
   * Simulates deterministic 24-hour slot availability per date and product.
   * No backend or database is required by the specification.
   */
  getSimulatedTimeSlots(dateIso: string, productId = 1): TimeSlot24h[] {
    const daySeed = Number((dateIso || this.getTodayIso()).slice(-2)) || 1;
    const seed = daySeed + Math.abs(productId);
    return BASE_TIME_SLOTS_24H.map((time, idx) => ({
      time,
      available: !(
        (idx === 2 && seed % 3 === 0) ||
        (idx === 5 && seed % 4 === 0) ||
        (idx === 8 && seed % 2 === 1)
      ),
    }));
  }

  createReservation(payload: CreateReservationPayload): Reservation {
    const subtotal = payload.unitPrice * payload.quantity;
    const deliveryFee = payload.deliveryMode === 'delivery' ? DELIVERY_FEE : 0;
    const reservation: Reservation = {
      ...payload,
      code: this.generateCode(),
      dateLabel: this.formatReadableDate(payload.dateIso),
      paymentLabel: this.getPaymentLabel(payload.paymentMethod),
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      createdAt: new Date().toISOString(),
    };

    this.reservations.update((list) => {
      const updated = [reservation, ...list];
      this.saveToStorage(updated);
      return updated;
    });

    return reservation;
  }

  cancelReservation(code: string): void {
    this.reservations.update((list) => {
      const updated = list.filter((item) => item.code !== code);
      this.saveToStorage(updated);
      return updated;
    });
  }

  private generateCode(): string {
    const existing = new Set(this.reservations().map((r) => r.code));
    let code = '';
    do {
      code = `NOVA-${Math.floor(1000 + Math.random() * 9000)}`;
    } while (existing.has(code));
    return code;
  }

  private loadFromStorage(): Reservation[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as Reservation[]) : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(items: Reservation[]): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }
}
