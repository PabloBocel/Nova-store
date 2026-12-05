import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { SearchStateService } from '../../services/search-state.service';

type PageToken = number | 'ellipsis';

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [ProductCardComponent],
  templateUrl: './catalog.component.html',
})
export class CatalogComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productService = inject(ProductService);
  private readonly searchState = inject(SearchStateService);

  protected readonly pageSize = 16;
  protected readonly skeletonPlaceholders = Array.from({ length: 8 }, (_, i) => i);

  protected readonly products = signal<Product[]>([]);
  protected readonly total = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly activeQuery = signal('');
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.pageSize)),
  );

  protected readonly fromItem = computed(() => {
    if (this.total() === 0) return 0;
    return (this.currentPage() - 1) * this.pageSize + 1;
  });

  protected readonly toItem = computed(() =>
    Math.min(this.currentPage() * this.pageSize, this.total()),
  );

  protected readonly pageTokens = computed<PageToken[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const tokens: PageToken[] = [1];
    if (current > 3) tokens.push('ellipsis');

    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) {
      tokens.push(i);
    }

    if (current < total - 2) tokens.push('ellipsis');
    tokens.push(total);
    return tokens;
  });

  constructor() {
    this.route.queryParamMap
      .pipe(
        tap((params) => {
          const q = (params.get('q') ?? '').trim();
          const rawPage = Number(params.get('page') ?? '1');
          const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

          this.activeQuery.set(q);
          this.currentPage.set(page);
          if (this.searchState.searchQuery() !== q) {
            this.searchState.setQuery(q);
          }

          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((params) => {
          const q = (params.get('q') ?? '').trim();
          const rawPage = Number(params.get('page') ?? '1');
          const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
          const skip = (page - 1) * this.pageSize;

          const request$ = q
            ? this.productService.searchProducts(q, this.pageSize, skip)
            : this.productService.getProducts(this.pageSize, skip);

          return request$.pipe(
            catchError(() => {
              this.error.set('No pudimos cargar los productos en este momento.');
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((response) => {
        this.loading.set(false);
        if (!response) {
          this.products.set([]);
          this.total.set(0);
          return;
        }
        this.products.set(response.products);
        this.total.set(response.total);
      });
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    const q = this.activeQuery();
    const queryParams: Record<string, string | number> = {};
    if (q) queryParams['q'] = q;
    if (page > 1) queryParams['page'] = page;

    void this.router.navigate(['/'], { queryParams });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  clearSearch(): void {
    this.searchState.clear();
    void this.router.navigate(['/']);
  }

  retry(): void {
    const q = this.activeQuery();
    const skip = (this.currentPage() - 1) * this.pageSize;
    this.loading.set(true);
    this.error.set(null);

    const request$ = q
      ? this.productService.searchProducts(q, this.pageSize, skip)
      : this.productService.getProducts(this.pageSize, skip);

    request$
      .pipe(
        catchError(() => {
          this.error.set('No pudimos cargar los productos en este momento.');
          return of(null);
        }),
      )
      .subscribe((response) => {
        this.loading.set(false);
        if (response) {
          this.products.set(response.products);
          this.total.set(response.total);
        }
      });
  }
}
