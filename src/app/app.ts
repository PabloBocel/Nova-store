import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FooterComponent } from './components/footer/footer.component';
import { HeaderComponent } from './components/header/header.component';
import { ReservationsPanelComponent } from './components/reservations-panel/reservations-panel.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent, ReservationsPanelComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
