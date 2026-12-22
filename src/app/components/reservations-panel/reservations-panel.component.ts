import { CurrencyPipe } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReservationService } from '../../services/reservation.service';

@Component({
  selector: 'app-reservations-panel',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './reservations-panel.component.html',
})
export class ReservationsPanelComponent {
  protected readonly reservationService = inject(ReservationService);

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.reservationService.panelOpen()) {
      this.reservationService.closePanel();
    }
  }

  close(): void {
    this.reservationService.closePanel();
  }

  cancel(code: string): void {
    this.reservationService.cancelReservation(code);
  }
}
