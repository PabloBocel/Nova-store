import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { StarRatingComponent } from '../../components/star-rating/star-rating.component';
import { Product } from '../../models/product.model';
import { ProductService, formatCategoryLabel } from '../../services/product.service';

interface RatingBreakdownRow {
  stars: number;
  count: number;
  pct: number;
}

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [RouterLink, CurrencyPipe, DecimalPipe, DatePipe, StarRatingComponent],
  templateUrl: './product-detail.component.html',
})
export class ProductDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly titleService = inject(Title);
  private readonly productService = inject(ProductService);

  protected readonly product = signal<Product | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly activeImageIndex = signal(0);
  protected readonly showAllReviews = signal(false);

  protected readonly galleryImages = computed(() => {
    const p = this.product();
    if (!p) return [];
    const list = p.images?.filter(Boolean) ?? [];
    return list.length > 0 ? list : [p.thumbnail];
  });

  protected readonly currentImage = computed(() => {
    const imgs = this.galleryImages();
    const idx = this.activeImageIndex();
    return imgs[idx] ?? imgs[0] ?? '';
  });

  protected readonly eyebrow = computed(() => {
    const p = this.product();
    if (!p) return '';
    return p.brand?.trim() || formatCategoryLabel(p.category);
  });

  protected readonly categoryLabel = computed(() => {
    const p = this.product();
    return p ? formatCategoryLabel(p.category) : '';
  });

  protected readonly originalPrice = computed(() => {
    const p = this.product();
    if (!p || p.discountPercentage < 5) return null;
    return p.price / (1 - p.discountPercentage / 100);
  });

  protected readonly discountRound = computed(() => {
    const p = this.product();
    return p ? Math.round(p.discountPercentage) : 0;
  });

  protected readonly isLowOrOutStock = computed(() => {
    const p = this.product();
    if (!p) return false;
    return p.availabilityStatus !== 'In Stock' || p.stock <= 10;
  });

  protected readonly reviewsAverage = computed(() => {
    const p = this.product();
    if (!p) return 0;
    const reviews = p.reviews ?? [];
    if (reviews.length === 0) return p.rating;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / reviews.length;
  });

  protected readonly ratingBreakdown = computed<RatingBreakdownRow[]>(() => {
    const reviews = this.product()?.reviews ?? [];
    const total = reviews.length || 1;
    return [5, 4, 3, 2, 1].map((stars) => {
      const count = reviews.filter((r) => Math.round(r.rating) === stars).length;
      const pct = Math.round((count / total) * 100);
      return { stars, count, pct };
    });
  });

  protected readonly desktopVisibleReviews = computed(() => {
    const reviews = this.product()?.reviews ?? [];
    return this.showAllReviews() ? reviews : reviews.slice(0, 3);
  });

  protected readonly mobileVisibleReviews = computed(() => {
    const reviews = this.product()?.reviews ?? [];
    return this.showAllReviews() ? reviews : reviews.slice(0, 2);
  });

  constructor() {
    this.route.paramMap
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
          this.activeImageIndex.set(0);
          this.showAllReviews.set(false);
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
          prod ? `${prod.title} - NOVA Store` : 'Product Unavailable - NOVA Store',
        );
      });
  }

  selectImage(index: number): void {
    this.activeImageIndex.set(index);
  }

  prevImage(): void {
    const len = this.galleryImages().length;
    if (len <= 1) return;
    this.activeImageIndex.update((i) => (i - 1 + len) % len);
  }

  nextImage(): void {
    const len = this.galleryImages().length;
    if (len <= 1) return;
    this.activeImageIndex.update((i) => (i + 1) % len);
  }

  toggleReviews(): void {
    this.showAllReviews.update((v) => !v);
  }

  scrollToReviews(event: Event): void {
    event.preventDefault();
    if (typeof document !== 'undefined') {
      document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}
