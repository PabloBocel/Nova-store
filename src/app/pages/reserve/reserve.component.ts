import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { Product } from '../../models/product.model';
import {
  DELIVERY_FEE,
  DeliveryMode,
  PAYMENT_METHOD_OPTIONS,
  PaymentMethod,
  Reservation,
} from '../../models/reservation.model';
import { ProductService, formatCategoryLabel } from '../../services/product.service';
import { ReservationService } from '../../services/reservation.service';

interface CalendarDayCell {
  iso: string;
  day: number | null;
  isPast: boolean;
  isToday: boolean;
  isSelected: boolean;
}

@Component({
  selector: 'app-reserve',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './reserve.component.html',
})
export class ReserveComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly titleService = inject(Title);
  private readonly productService = inject(ProductService);
  private readonly reservationService = inject(ReservationService);

  private readonly now = new Date();
  private readonly currentYear = this.now.getFullYear();
  private readonly currentMonth = this.now.getMonth();
  private readonly todayIso = this.reservationService.getTodayIso();

  protected readonly deliveryFeeAmount = DELIVERY_FEE;
  protected readonly paymentOptions = PAYMENT_METHOD_OPTIONS;
  protected readonly weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;

  protected readonly product = signal<Product | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly step = signal<1 | 2 | 3>(1);
  protected readonly quantity = signal(1);
  protected readonly deliveryMode = signal<DeliveryMode>('pickup');
  protected readonly customerName = signal('');
  protected readonly contactInfo = signal('');
  protected readonly address = signal('');
  protected readonly city = signal('');
  protected readonly notes = signal('');
  protected readonly editingContact = signal(true);
  protected readonly mobileSummaryOpen = signal(false);

  protected readonly calYear = signal(this.currentYear);
  protected readonly calMonth = signal(this.currentMonth);
  protected readonly selectedDateIso = signal(this.reservationService.addDays(this.todayIso, 1));
  protected readonly selectedTimeSlot = signal('14:00');
  protected readonly paymentMethod = signal<PaymentMethod>('in-person');
  protected readonly validationError = signal<string | null>(null);
  protected readonly confirmedReservation = signal<Reservation | null>(null);

  protected readonly isOutOfStock = computed(() => {
    const p = this.product();
    if (!p) return true;
    return p.stock <= 0 || p.availabilityStatus === 'Out of Stock';
  });

  protected readonly maxQuantity = computed(() => {
    const p = this.product();
    if (!p || this.isOutOfStock()) return 0;
    return Math.min(5, p.stock);
  });

  protected readonly brandLabel = computed(() => {
    const p = this.product();
    if (!p) return '';
    return p.brand?.trim() || formatCategoryLabel(p.category);
  });

  protected readonly subtotal = computed(() => {
    const p = this.product();
    if (!p) return 0;
    return p.price * this.quantity();
  });

  protected readonly deliveryFee = computed(() =>
    this.deliveryMode() === 'delivery' ? DELIVERY_FEE : 0,
  );

  protected readonly total = computed(() => this.subtotal() + this.deliveryFee());

  protected readonly readableDate = computed(() =>
    this.reservationService.formatReadableDate(this.selectedDateIso()),
  );

  protected readonly paymentLabel = computed(() =>
    this.reservationService.getPaymentLabel(this.paymentMethod()),
  );

  protected readonly monthLabel = computed(() =>
    new Date(this.calYear(), this.calMonth(), 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    }),
  );

  protected readonly canGoPrevMonth = computed(
    () =>
      this.calYear() > this.currentYear ||
      (this.calYear() === this.currentYear && this.calMonth() > this.currentMonth),
  );

  protected readonly calendarDays = computed<CalendarDayCell[]>(() => {
    const year = this.calYear();
    const month = this.calMonth();
    const selectedIso = this.selectedDateIso();
    const firstDayJs = new Date(year, month, 1).getDay();
    const mondayOffset = (firstDayJs + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: CalendarDayCell[] = [];
    for (let i = 0; i < mondayOffset; i++) {
      cells.push({
        iso: `empty-${i}`,
        day: null,
        isPast: true,
        isToday: false,
        isSelected: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        iso,
        day,
        isPast: iso < this.todayIso,
        isToday: iso === this.todayIso,
        isSelected: iso === selectedIso,
      });
    }

    return cells;
  });

  protected readonly timeSlots24h = computed(() =>
    this.reservationService.getSimulatedTimeSlots(
      this.selectedDateIso(),
      this.product()?.id ?? 1,
    ),
  );

  constructor() {
    const initialDate = this.selectedDateIso();
    const [iy, im] = initialDate.split('-').map(Number);
    if (iy && im) {
      this.calYear.set(iy);
      this.calMonth.set(im - 1);
    }

    this.route.paramMap
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
          this.step.set(1);
          this.mobileSummaryOpen.set(false);
          this.validationError.set(null);
          this.confirmedReservation.set(null);
        }),
        switchMap((params) => {
          const id = Number(params.get('id'));
          if (!Number.isFinite(id) || id <= 0) {
            this.error.set('Product not found.');
            return of(null);
          }
          return this.productService.getProductById(id).pipe(
            catchError(() => {
              this.error.set('We could not load this product right now.');
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((prod) => {
        this.loading.set(false);
        this.product.set(prod);
        this.titleService.setTitle(
          prod ? `Reserve ${prod.title} - NOVA Store` : 'Reserve Product - NOVA Store',
        );

        if (prod && prod.stock > 0 && prod.availabilityStatus !== 'Out of Stock') {
          const rawQty = Number(this.route.snapshot.queryParamMap.get('qty') ?? '1');
          const maxQty = Math.min(5, prod.stock);
          const safeQty = Number.isFinite(rawQty) ? Math.max(1, Math.min(maxQty, Math.floor(rawQty))) : 1;
          this.quantity.set(safeQty);
          this.ensureAvailableTimeSlot();
        }
      });
  }

  toggleMobileSummary(): void {
    this.mobileSummaryOpen.update((open) => !open);
  }

  setDeliveryMode(mode: DeliveryMode): void {
    this.deliveryMode.set(mode);
    this.validationError.set(null);
  }

  stepQuantity(delta: number): void {
    const max = this.maxQuantity();
    if (max <= 0) return;
    this.quantity.update((q) => Math.max(1, Math.min(max, q + delta)));
  }

  shiftCalendarMonth(delta: number): void {
    let year = this.calYear();
    let month = this.calMonth() + delta;
    if (month < 0) {
      month = 11;
      year--;
    } else if (month > 11) {
      month = 0;
      year++;
    }
    if (year < this.currentYear || (year === this.currentYear && month < this.currentMonth)) {
      return;
    }
    this.calYear.set(year);
    this.calMonth.set(month);
  }

  selectDate(iso: string, isPast: boolean): void {
    if (isPast || iso.startsWith('empty-')) return;
    this.selectedDateIso.set(iso);
    this.validationError.set(null);
    this.ensureAvailableTimeSlot();
  }

  selectTimeSlot(time: string, available: boolean): void {
    if (!available) return;
    this.selectedTimeSlot.set(time);
    this.validationError.set(null);
  }

  saveContactDetails(): void {
    if (!this.customerName().trim() || !this.contactInfo().trim()) {
      this.validationError.set('Please enter your name and phone or email.');
      return;
    }
    if (this.deliveryMode() === 'delivery' && (!this.address().trim() || !this.city().trim())) {
      this.validationError.set('Please enter your street address and city for home delivery.');
      return;
    }
    this.validationError.set(null);
    this.editingContact.set(false);
  }

  editContactDetails(): void {
    this.editingContact.set(true);
    this.validationError.set(null);
  }

  goToPaymentStep(): void {
    if (!this.customerName().trim()) {
      this.editingContact.set(true);
      this.validationError.set('Please enter your full name to continue.');
      return;
    }
    if (!this.contactInfo().trim()) {
      this.editingContact.set(true);
      this.validationError.set('Please enter a phone number or email to continue.');
      return;
    }
    if (this.deliveryMode() === 'delivery' && (!this.address().trim() || !this.city().trim())) {
      this.editingContact.set(true);
      this.validationError.set('Please enter street address and city for home delivery.');
      return;
    }
    if (!this.selectedDateIso() || this.selectedDateIso() < this.todayIso) {
      this.validationError.set('Please choose today or a future date.');
      return;
    }
    const slotMatch = this.timeSlots24h().find(
      (s) => s.time === this.selectedTimeSlot() && s.available,
    );
    if (!slotMatch) {
      this.validationError.set('Please choose an available 24-hour time slot.');
      return;
    }

    this.editingContact.set(false);
    this.mobileSummaryOpen.set(false);
    this.validationError.set(null);
    this.step.set(2);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  backToDeliveryStep(): void {
    this.step.set(1);
    this.mobileSummaryOpen.set(false);
    this.validationError.set(null);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  setPaymentMethod(method: PaymentMethod): void {
    this.paymentMethod.set(method);
  }

  confirmReservation(): void {
    const p = this.product();
    if (!p || this.isOutOfStock()) return;

    const addressText =
      this.deliveryMode() === 'pickup'
        ? 'NOVA Store · Pickup Counter'
        : `${this.address().trim()}, ${this.city().trim()}`;

    const created = this.reservationService.createReservation({
      productId: p.id,
      productTitle: p.title,
      productThumbnail: p.thumbnail,
      brandLabel: this.brandLabel(),
      unitPrice: p.price,
      quantity: this.quantity(),
      deliveryMode: this.deliveryMode(),
      addressText,
      notes: this.notes().trim(),
      dateIso: this.selectedDateIso(),
      timeSlot: this.selectedTimeSlot(),
      customerName: this.customerName().trim(),
      contactInfo: this.contactInfo().trim(),
      paymentMethod: this.paymentMethod(),
    });

    this.confirmedReservation.set(created);
    this.mobileSummaryOpen.set(false);
    this.step.set(3);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  openMyReservations(): void {
    this.reservationService.openPanel();
  }

  private ensureAvailableTimeSlot(): void {
    const slots = this.timeSlots24h();
    const current = slots.find((s) => s.time === this.selectedTimeSlot() && s.available);
    if (!current) {
      const firstAvailable = slots.find((s) => s.available);
      if (firstAvailable) {
        this.selectedTimeSlot.set(firstAvailable.time);
      }
    }
  }
}
