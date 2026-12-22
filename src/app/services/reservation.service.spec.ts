import { TestBed } from '@angular/core/testing';
import { ReservationService } from './reservation.service';

describe('ReservationService', () => {
  let service: ReservationService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(ReservationService);
  });

  it('should generate 10 simulated 24-hour time slots with unavailable entries', () => {
    const slots = service.getSimulatedTimeSlots('2026-12-23', 1);
    expect(slots.length).toBe(10);
    expect(slots[0].time).toBe('09:00');
    expect(slots[slots.length - 1].time).toBe('19:00');
    expect(slots.some((s) => s.available)).toBe(true);
    expect(slots.some((s) => !s.available)).toBe(true);
  });

  it('should create a reservation with NOVA- code and update count', () => {
    const created = service.createReservation({
      productId: 5,
      productTitle: 'Test Product',
      productThumbnail: 'https://example.com/img.png',
      brandLabel: 'NOVA',
      unitPrice: 100,
      quantity: 2,
      deliveryMode: 'delivery',
      addressText: '12 Calle 4-55, Guatemala City',
      notes: 'Ring bell',
      dateIso: '2026-12-24',
      timeSlot: '14:00',
      customerName: 'Alex Rivera',
      contactInfo: 'alex@example.com',
      paymentMethod: 'in-person',
    });

    expect(created.code).toMatch(/^NOVA-\d{4}$/);
    expect(created.subtotal).toBe(200);
    expect(created.deliveryFee).toBe(4.99);
    expect(created.total).toBeCloseTo(204.99, 2);
    expect(service.count()).toBe(1);
    expect(service.reservations()[0].code).toBe(created.code);
  });

  it('should cancel a reservation by code', () => {
    const created = service.createReservation({
      productId: 2,
      productTitle: 'Laptop Stand',
      productThumbnail: 'https://example.com/stand.png',
      brandLabel: 'DeskCo',
      unitPrice: 50,
      quantity: 1,
      deliveryMode: 'pickup',
      addressText: 'NOVA Store · Pickup Counter',
      notes: '',
      dateIso: '2026-12-25',
      timeSlot: '10:00',
      customerName: 'Sam Lee',
      contactInfo: 'sam@example.com',
      paymentMethod: 'card',
    });

    expect(service.count()).toBe(1);
    service.cancelReservation(created.code);
    expect(service.count()).toBe(0);
  });
});
