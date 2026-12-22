import {
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { Product } from '../../models/product.model';
import { ProductService, formatCategoryLabel } from '../../services/product.service';
import { FEATURED_CATEGORY_SLUGS, SearchStateService } from '../../services/search-state.service';

type PageToken = number | 'ellipsis';
type CatalogViewMode = 'home' | 'category' | 'search';
type SortOption = 'default' | 'price-asc' | 'price-desc' | 'rating-desc';

interface CategoryGroup {
  slug: string;
  label: string;
  products: Product[];
}

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [ProductCardComponent],
  templateUrl: './catalog.component.html',
})
export class CatalogComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
  private readonly productService = inject(ProductService);
  private readonly searchState = inject(SearchStateService);

  protected readonly pageSize = 16;
  protected readonly groupsPerPage = 4;
  protected readonly skeletonPlaceholders = Array.from({ length: 8 }, (_, i) => i);
  protected readonly homeSkeletonRows = [0, 1];
  protected readonly homeSkeletonCards = [0, 1, 2, 3, 4];

  protected readonly carouselTracks = viewChildren<ElementRef<HTMLElement>>('carouselTrack');

  protected readonly products = signal<Product[]>([]);
  protected readonly allGroups = signal<CategoryGroup[]>([]);
  protected readonly total = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly activeQuery = signal('');
  protected readonly activeCategory = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly selectedBrands = signal<string[]>([]);
  protected readonly showAllBrands = signal(false);
  protected readonly minPrice = signal<number | null>(null);
  protected readonly maxPrice = signal<number | null>(null);
  protected readonly onlyInStock = signal(false);
  protected readonly onlyOnSale = signal(false);
  protected readonly sortBy = signal<SortOption>('default');
  protected readonly layoutMode = signal<'grid' | 'list'>('grid');
  protected readonly filtersSheetOpen = signal(false);

  private lastScopeKey = '';

  protected readonly sortOptions: readonly { value: SortOption; label: string }[] = [
    { value: 'default', label: 'Featured' },
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'rating-desc', label: 'Top Rated' },
  ];

  protected readonly availableBrands = computed(() => {
    const counts = new Map<string, number>();
    for (const p of this.products()) {
      const brand = p.brand?.trim();
      if (!brand) continue;
      counts.set(brand, (counts.get(brand) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  });

  protected readonly visibleBrands = computed(() =>
    this.showAllBrands() ? this.availableBrands() : this.availableBrands().slice(0, 5),
  );

  protected readonly priceBounds = computed(() => {
    const items = this.products();
    if (items.length === 0) return { min: 0, max: 0 };
    let min = Infinity;
    let max = -Infinity;
    for (const p of items) {
      if (p.price < min) min = p.price;
      if (p.price > max) max = p.price;
    }
    return { min: Math.floor(min), max: Math.ceil(max) };
  });

  protected readonly activeFilterCount = computed(() => {
    let count = this.selectedBrands().length;
    if (this.minPrice() !== null) count++;
    if (this.maxPrice() !== null) count++;
    if (this.onlyInStock()) count++;
    if (this.onlyOnSale()) count++;
    return count;
  });

  protected readonly viewMode = computed<CatalogViewMode>(() => {
    if (this.activeQuery()) return 'search';
    if (this.activeCategory()) return 'category';
    return 'home';
  });

  protected readonly activeCategoryLabel = computed(() => {
    const slug = this.activeCategory();
    return slug ? formatCategoryLabel(slug) : '';
  });

  protected readonly filteredProducts = computed(() => this.applyFiltersAndSort(this.products()));

  protected readonly visibleGroups = computed(() => {
    const groups = this.allGroups();
    const start = (this.currentPage() - 1) * this.groupsPerPage;
    return groups.slice(start, start + this.groupsPerPage);
  });

  protected readonly activePageSize = computed(() =>
    this.viewMode() === 'home' ? this.groupsPerPage : this.pageSize,
  );

  protected readonly activeTotalCount = computed(() => {
    if (this.viewMode() === 'home') {
      return this.allGroups().length;
    }
    if (this.activeFilterCount() > 0) {
      return this.filteredProducts().length;
    }
    return this.total();
  });

  protected readonly displayedItemCount = computed(() => {
    if (this.activeFilterCount() > 0) {
      return this.filteredProducts().length;
    }
    return this.total();
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.activeTotalCount() / this.activePageSize())),
  );

  protected readonly fromItem = computed(() => {
    if (this.activeTotalCount() === 0) return 0;
    return (this.currentPage() - 1) * this.activePageSize() + 1;
  });

  protected readonly toItem = computed(() =>
    Math.min(this.currentPage() * this.activePageSize(), this.activeTotalCount()),
  );

  protected readonly countUnitLabel = computed(() => {
    const count = this.activeTotalCount();
    if (this.viewMode() === 'home') {
      return count === 1 ? 'category' : 'categories';
    }
    return count === 1 ? 'product' : 'products';
  });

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
    effect((onCleanup) => {
      const tracks = this.carouselTracks();
      const disposers: (() => void)[] = [];

      for (const ref of tracks) {
        const el = ref.nativeElement;
        let isDown = false;
        let hasDragged = false;
        let suppressNextClick = false;
        let startX = 0;
        let startScrollLeft = 0;

        const onMouseDown = (e: MouseEvent) => {
          if (e.button !== 0) return;
          isDown = true;
          hasDragged = false;
          startX = e.pageX - el.offsetLeft;
          startScrollLeft = el.scrollLeft;
          el.classList.remove('scroll-smooth');
          el.classList.add('cursor-grabbing');
        };

        const onMouseMove = (e: MouseEvent) => {
          if (!isDown) return;
          const x = e.pageX - el.offsetLeft;
          const dx = x - startX;
          if (Math.abs(dx) > 6) {
            hasDragged = true;
            e.preventDefault();
            el.scrollLeft = startScrollLeft - dx;
          }
        };

        const stopDrag = () => {
          if (!isDown) return;
          isDown = false;
          el.classList.add('scroll-smooth');
          el.classList.remove('cursor-grabbing');
          if (hasDragged) {
            suppressNextClick = true;
            setTimeout(() => {
              suppressNextClick = false;
            }, 60);
          }
        };

        const onClickCapture = (e: MouseEvent) => {
          if (suppressNextClick) {
            e.preventDefault();
            e.stopPropagation();
            suppressNextClick = false;
          }
        };

        el.addEventListener('mousedown', onMouseDown);
        el.addEventListener('mousemove', onMouseMove);
        el.addEventListener('mouseup', stopDrag);
        el.addEventListener('mouseleave', stopDrag);
        el.addEventListener('click', onClickCapture, true);

        disposers.push(() => {
          el.removeEventListener('mousedown', onMouseDown);
          el.removeEventListener('mousemove', onMouseMove);
          el.removeEventListener('mouseup', stopDrag);
          el.removeEventListener('mouseleave', stopDrag);
          el.removeEventListener('click', onClickCapture, true);
        });
      }

      onCleanup(() => {
        for (const dispose of disposers) {
          dispose();
        }
      });
    });

    this.route.queryParamMap
      .pipe(
        tap((params) => {
          const q = (params.get('q') ?? '').trim();
          const catParam = (params.get('category') ?? '').trim();
          const category = q ? null : catParam || null;
          const rawPage = Number(params.get('page') ?? '1');
          const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

          const scopeKey = q ? `q:${q}` : category ? `c:${category}` : 'home';
          if (scopeKey !== this.lastScopeKey) {
            this.lastScopeKey = scopeKey;
            this.resetFilters();
            this.showAllBrands.set(false);
          }

          this.activeQuery.set(q);
          this.activeCategory.set(category);
          this.currentPage.set(page);

          if (this.searchState.searchQuery() !== q) {
            this.searchState.setQuery(q);
          }
          if (this.searchState.selectedCategory() !== category) {
            this.searchState.setCategory(category);
          }

          if (q) {
            this.titleService.setTitle(`Search: ${q} - NOVA Store`);
          } else if (category) {
            this.titleService.setTitle(`${formatCategoryLabel(category)} - NOVA Store`);
          } else {
            this.titleService.setTitle('NOVA Store');
          }

          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((params) => {
          const q = (params.get('q') ?? '').trim();
          const catParam = (params.get('category') ?? '').trim();
          const category = q ? null : catParam || null;
          const rawPage = Number(params.get('page') ?? '1');
          const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
          const skip = (page - 1) * this.pageSize;

          if (q) {
            return this.productService.searchProducts(q, this.pageSize, skip).pipe(
              catchError(() => {
                this.error.set('We could not load the products right now.');
                return of(null);
              }),
            );
          }

          if (category) {
            return this.productService.getProductsByCategory(category, this.pageSize, skip).pipe(
              catchError(() => {
                this.error.set('We could not load products for this category right now.');
                return of(null);
              }),
            );
          }

          return this.productService.getAllProducts().pipe(
            catchError(() => {
              this.error.set('We could not load the products right now.');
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
          this.allGroups.set([]);
          this.total.set(0);
          return;
        }

        if (this.viewMode() === 'home') {
          const groups = this.groupProductsByCategory(response.products);
          this.allGroups.set(groups);
          this.products.set([]);
          this.total.set(response.total);
        } else {
          this.allGroups.set([]);
          this.products.set(response.products);
          this.total.set(response.total);
        }
      });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.filtersSheetOpen()) {
      this.filtersSheetOpen.set(false);
    }
  }

  toggleInStock(): void {
    this.onlyInStock.update((v) => !v);
    this.currentPage.set(1);
  }

  toggleOnSale(): void {
    this.onlyOnSale.update((v) => !v);
    this.currentPage.set(1);
  }

  setSort(value: string): void {
    if (
      value === 'default' ||
      value === 'price-asc' ||
      value === 'price-desc' ||
      value === 'rating-desc'
    ) {
      this.sortBy.set(value);
      this.currentPage.set(1);
    }
  }

  isBrandSelected(brand: string): boolean {
    return this.selectedBrands().includes(brand);
  }

  toggleBrand(brand: string): void {
    this.selectedBrands.update((list) =>
      list.includes(brand) ? list.filter((b) => b !== brand) : [...list, brand],
    );
  }

  toggleShowAllBrands(): void {
    this.showAllBrands.update((v) => !v);
  }

  setMinPrice(raw: string): void {
    const trimmed = raw.trim();
    if (!trimmed) {
      this.minPrice.set(null);
      return;
    }
    const num = Number(trimmed);
    this.minPrice.set(Number.isFinite(num) && num >= 0 ? num : null);
  }

  setMaxPrice(raw: string): void {
    const trimmed = raw.trim();
    if (!trimmed) {
      this.maxPrice.set(null);
      return;
    }
    const num = Number(trimmed);
    this.maxPrice.set(Number.isFinite(num) && num >= 0 ? num : null);
  }

  setLayoutMode(mode: 'grid' | 'list'): void {
    this.layoutMode.set(mode);
  }

  resetFilters(): void {
    this.selectedBrands.set([]);
    this.minPrice.set(null);
    this.maxPrice.set(null);
    this.onlyInStock.set(false);
    this.onlyOnSale.set(false);
    this.sortBy.set('default');
  }

  openFiltersSheet(): void {
    this.filtersSheetOpen.set(true);
  }

  closeFiltersSheet(): void {
    this.filtersSheetOpen.set(false);
  }

  private applyFiltersAndSort(items: Product[]): Product[] {
    let list = [...items];
    const brands = this.selectedBrands();
    if (brands.length > 0) {
      const brandSet = new Set(brands);
      list = list.filter((p) => !!p.brand && brandSet.has(p.brand.trim()));
    }
    const min = this.minPrice();
    if (min !== null) {
      list = list.filter((p) => p.price >= min);
    }
    const max = this.maxPrice();
    if (max !== null) {
      list = list.filter((p) => p.price <= max);
    }
    if (this.onlyInStock()) {
      list = list.filter((p) => p.stock > 0 && p.availabilityStatus !== 'Out of Stock');
    }
    if (this.onlyOnSale()) {
      list = list.filter((p) => p.discountPercentage >= 5);
    }
    const sort = this.sortBy();
    if (sort === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sort === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sort === 'rating-desc') {
      list.sort((a, b) => b.rating - a.rating);
    }
    return list;
  }

  scrollCarousel(trackEl: HTMLElement, direction: -1 | 1): void {
    trackEl.scrollBy({ left: direction * 540, behavior: 'smooth' });
  }

  openCategory(slug: string): void {
    this.searchState.clear();
    this.searchState.setCategory(slug);
    void this.router.navigate(['/'], { queryParams: { category: slug } });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    const q = this.activeQuery();
    const cat = this.activeCategory();
    const queryParams: Record<string, string | number> = {};
    if (q) queryParams['q'] = q;
    else if (cat) queryParams['category'] = cat;
    if (page > 1) queryParams['page'] = page;

    void this.router.navigate(['/'], { queryParams });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  clearSearch(): void {
    this.searchState.reset();
    void this.router.navigate(['/']);
  }

  retry(): void {
    const mode = this.viewMode();
    const q = this.activeQuery();
    const cat = this.activeCategory();
    const skip = (this.currentPage() - 1) * this.pageSize;
    this.loading.set(true);
    this.error.set(null);

    const request$ =
      mode === 'search'
        ? this.productService.searchProducts(q, this.pageSize, skip)
        : mode === 'category' && cat
          ? this.productService.getProductsByCategory(cat, this.pageSize, skip)
          : this.productService.getAllProducts();

    request$
      .pipe(
        catchError(() => {
          this.error.set('We could not load the products right now.');
          return of(null);
        }),
      )
      .subscribe((response) => {
        this.loading.set(false);
        if (!response) return;
        if (mode === 'home') {
          this.allGroups.set(this.groupProductsByCategory(response.products));
          this.total.set(response.total);
        } else {
          this.products.set(response.products);
          this.total.set(response.total);
        }
      });
  }

  private groupProductsByCategory(items: Product[]): CategoryGroup[] {
    const map = new Map<string, Product[]>();
    for (const item of items) {
      const list = map.get(item.category);
      if (list) {
        list.push(item);
      } else {
        map.set(item.category, [item]);
      }
    }

    const orderedSlugs: string[] = [];
    for (const slug of FEATURED_CATEGORY_SLUGS) {
      if (map.has(slug)) {
        orderedSlugs.push(slug);
      }
    }
    for (const slug of map.keys()) {
      if (!orderedSlugs.includes(slug)) {
        orderedSlugs.push(slug);
      }
    }

    return orderedSlugs.map((slug) => ({
      slug,
      label: formatCategoryLabel(slug),
      products: map.get(slug) ?? [],
    }));
  }
}
