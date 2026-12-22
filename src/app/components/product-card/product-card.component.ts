import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../models/product.model';
import { formatCategoryLabel } from '../../services/product.service';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [RouterLink, CurrencyPipe, DecimalPipe],
  templateUrl: './product-card.component.html',
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  readonly layout = input<'grid' | 'list'>('grid');

  protected readonly eyebrow = computed(() => {
    const p = this.product();
    return p.brand?.trim() || formatCategoryLabel(p.category);
  });

  protected readonly discountRound = computed(() => Math.round(this.product().discountPercentage));

  protected readonly originalPrice = computed(() => {
    const p = this.product();
    if (p.discountPercentage < 5) return null;
    return p.price / (1 - p.discountPercentage / 100);
  });

  protected readonly isOutOfStock = computed(() => {
    const p = this.product();
    return p.stock <= 0 || p.availabilityStatus === 'Out of Stock';
  });

  protected readonly isLowStock = computed(() => {
    const p = this.product();
    return !this.isOutOfStock() && (p.stock <= 10 || p.availabilityStatus === 'Low Stock');
  });
}
