import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { SearchStateService } from '../../services/search-state.service';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  protected readonly searchState = inject(SearchStateService);
  private readonly router = inject(Router);
  private readonly searchInput$ = new Subject<string>();

  constructor() {
    this.searchInput$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((term) => {
        this.applySearchNavigation(term);
      });
  }

  onSearchInput(value: string): void {
    this.searchState.setQuery(value);
    this.searchInput$.next(value);
  }

  onSearchSubmit(event: Event): void {
    event.preventDefault();
    this.applySearchNavigation(this.searchState.searchQuery());
  }

  clearSearch(): void {
    this.searchState.clear();
    this.applySearchNavigation('');
  }

  goHome(): void {
    this.searchState.clear();
    void this.router.navigate(['/']);
  }

  private applySearchNavigation(rawTerm: string): void {
    const q = rawTerm.trim();
    void this.router.navigate(['/'], {
      queryParams: q ? { q } : {},
    });
  }
}
