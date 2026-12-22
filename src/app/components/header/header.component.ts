import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { Subject, catchError, debounceTime, distinctUntilChanged, filter, of } from 'rxjs';
import { ProductService, formatCategoryLabel } from '../../services/product.service';
import { ReservationService } from '../../services/reservation.service';
import { FEATURED_CATEGORY_SLUGS, SearchStateService } from '../../services/search-state.service';

interface WhatsNewItem {
  title: string;
  description: string;
  badge: string;
}

const WHATS_NEW_ITEMS: readonly WhatsNewItem[] = [
  {
    title: 'Online reservations available',
    description: 'Choose Store Pickup or Home Delivery directly from any product card or detail page.',
    badge: 'New',
  },
  {
    title: 'Interactive calendar & 24h schedule',
    description: 'Pick any upcoming date from today onward with simulated 24-hour time availability.',
    badge: 'New',
  },
  {
    title: 'Quick filters & sorting',
    description: 'Toggle In stock or On sale and sort products by price or customer rating.',
    badge: 'v2',
  },
];

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  protected readonly searchState = inject(SearchStateService);
  protected readonly reservationService = inject(ReservationService);
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly searchInput$ = new Subject<string>();

  protected readonly categoriesMenuOpen = signal(false);
  protected readonly bellOpen = signal(false);
  protected readonly bellUnread = signal(true);
  protected readonly isCatalogRoute = signal(true);
  protected readonly whatsNewItems = WHATS_NEW_ITEMS;

  protected readonly allCategories = computed(() => this.searchState.categories());

  protected readonly quickCategories = computed(() => {
    const loaded = this.searchState.categories();
    if (loaded.length === 0) {
      return FEATURED_CATEGORY_SLUGS;
    }
    const availableSet = new Set(loaded);
    const featured = FEATURED_CATEGORY_SLUGS.filter((slug) => availableSet.has(slug));
    return featured.length > 0 ? featured : loaded.slice(0, 10);
  });

  protected readonly formatCategoryLabel = formatCategoryLabel;

  constructor() {
    this.updateRouteFlag(this.router.url);

    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        this.updateRouteFlag(e.urlAfterRedirects);
        this.categoriesMenuOpen.set(false);
        this.bellOpen.set(false);
      });

    this.productService
      .getCategoryList()
      .pipe(
        catchError(() => of([])),
        takeUntilDestroyed(),
      )
      .subscribe((list) => {
        if (list.length > 0) {
          this.searchState.setCategories(list);
        }
      });

    this.searchInput$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((term) => {
        this.applySearchNavigation(term);
      });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    if (this.categoriesMenuOpen()) {
      const insideMenu = target.closest('.cat-menu-root');
      if (!insideMenu || !this.hostRef.nativeElement.contains(insideMenu)) {
        this.categoriesMenuOpen.set(false);
      }
    }

    if (this.bellOpen()) {
      const insideBell = target.closest('.bell-menu-root');
      if (!insideBell || !this.hostRef.nativeElement.contains(insideBell)) {
        this.bellOpen.set(false);
      }
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.categoriesMenuOpen()) {
      this.categoriesMenuOpen.set(false);
    }
    if (this.bellOpen()) {
      this.bellOpen.set(false);
    }
  }

  toggleCategoriesMenu(event: Event): void {
    event.stopPropagation();
    this.bellOpen.set(false);
    this.categoriesMenuOpen.update((open) => !open);
  }

  toggleBell(event: Event): void {
    event.stopPropagation();
    this.categoriesMenuOpen.set(false);
    this.bellUnread.set(false);
    this.bellOpen.update((open) => !open);
  }

  closeBell(): void {
    this.bellOpen.set(false);
  }

  openReservations(): void {
    this.categoriesMenuOpen.set(false);
    this.bellOpen.set(false);
    this.reservationService.openPanel();
  }

  selectCategory(slug: string | null): void {
    this.categoriesMenuOpen.set(false);
    this.bellOpen.set(false);
    this.searchState.clear();
    this.searchState.setCategory(slug);
    void this.router.navigate(['/'], {
      queryParams: slug ? { category: slug } : {},
    });
  }

  onSearchInput(value: string): void {
    this.categoriesMenuOpen.set(false);
    this.bellOpen.set(false);
    this.searchState.setQuery(value);
    this.searchInput$.next(value);
  }

  onSearchSubmit(event: Event): void {
    event.preventDefault();
    this.categoriesMenuOpen.set(false);
    this.bellOpen.set(false);
    this.applySearchNavigation(this.searchState.searchQuery());
  }

  clearSearch(): void {
    this.searchState.clear();
    this.applySearchNavigation('');
  }

  goHome(): void {
    this.categoriesMenuOpen.set(false);
    this.bellOpen.set(false);
    this.searchState.reset();
    void this.router.navigate(['/']);
  }

  private applySearchNavigation(rawTerm: string): void {
    const q = rawTerm.trim();
    if (q) {
      void this.router.navigate(['/'], { queryParams: { q } });
      return;
    }
    const cat = this.searchState.selectedCategory();
    void this.router.navigate(['/'], {
      queryParams: cat ? { category: cat } : {},
    });
  }

  private updateRouteFlag(url: string): void {
    const path = url.split('?')[0].split('#')[0];
    this.isCatalogRoute.set(path === '/' || path === '');
  }
}
