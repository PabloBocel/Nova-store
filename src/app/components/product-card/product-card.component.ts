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

  protected readonly eyebrow = computed(() => {
    const p = this.product();
    return p.brand?.trim() || formatCategoryLabel(p.category);
  });

  protected readonly discountRound = computed(() => Math.round(this.product().discountPercentage));
}
