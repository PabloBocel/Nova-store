import { Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="max-w-[1240px] mx-auto px-4 sm:px-6 py-12 sm:py-20">
      <div class="max-w-lg mx-auto bg-nova-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-4">
        <span class="inline-flex items-center px-3 py-1 rounded-full bg-nova-primary/10 text-nova-primary text-xs font-bold tracking-wider">
          404
        </span>
        <div class="space-y-1.5">
          <h1 class="text-xl sm:text-2xl font-bold text-nova-text tracking-tight">
            Page not found
          </h1>
          <p class="text-xs sm:text-sm text-nova-text/70 leading-relaxed">
            The page you are looking for does not exist or has been moved.
          </p>
        </div>
        <div class="pt-1">
          <a
            routerLink="/"
            class="inline-flex items-center px-5 py-2.5 rounded-xl bg-nova-primary hover:bg-nova-secondary text-nova-white text-xs font-semibold transition-colors"
          >
            Back to home
          </a>
        </div>
      </div>
    </section>
  `,
})
export class NotFoundComponent {
  constructor() {
    inject(Title).setTitle('Page Not Found — NOVA Store');
  }
}
