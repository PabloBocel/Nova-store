import { Injectable, signal } from '@angular/core';

export const FEATURED_CATEGORY_SLUGS: readonly string[] = [
  'beauty',
  'fragrances',
  'furniture',
  'smartphones',
  'laptops',
  'sunglasses',
  'mens-watches',
  'womens-bags',
  'home-decoration',
  'skin-care',
];

@Injectable({ providedIn: 'root' })
export class SearchStateService {
  readonly searchQuery = signal('');
  readonly selectedCategory = signal<string | null>(null);
  readonly categories = signal<string[]>([]);

  setQuery(value: string): void {
    this.searchQuery.set(value);
  }

  setCategory(slug: string | null): void {
    this.selectedCategory.set(slug);
  }

  setCategories(list: string[]): void {
    this.categories.set(list);
  }

  clear(): void {
    this.searchQuery.set('');
  }

  reset(): void {
    this.searchQuery.set('');
    this.selectedCategory.set(null);
  }
}
