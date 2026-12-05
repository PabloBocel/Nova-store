import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { Product, ProductsResponse } from '../models/product.model';

/** Formats a DummyJSON category slug (e.g. "skin-care" -> "Skin Care"). */
export function formatCategoryLabel(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'https://dummyjson.com/products';

  private categoryList$?: Observable<string[]>;
  private allProducts$?: Observable<ProductsResponse>;

  getProducts(limit = 16, skip = 0): Observable<ProductsResponse> {
    const params = new HttpParams().set('limit', limit).set('skip', skip);
    return this.http.get<ProductsResponse>(this.baseUrl, { params });
  }

  getAllProducts(): Observable<ProductsResponse> {
    if (!this.allProducts$) {
      const params = new HttpParams().set('limit', 0);
      this.allProducts$ = this.http
        .get<ProductsResponse>(this.baseUrl, { params })
        .pipe(shareReplay(1));
    }
    return this.allProducts$;
  }

  getCategoryList(): Observable<string[]> {
    if (!this.categoryList$) {
      this.categoryList$ = this.http
        .get<string[]>(`${this.baseUrl}/category-list`)
        .pipe(shareReplay(1));
    }
    return this.categoryList$;
  }

  getProductsByCategory(
    categorySlug: string,
    limit = 16,
    skip = 0,
  ): Observable<ProductsResponse> {
    const params = new HttpParams().set('limit', limit).set('skip', skip);
    return this.http.get<ProductsResponse>(
      `${this.baseUrl}/category/${encodeURIComponent(categorySlug)}`,
      { params },
    );
  }

  searchProducts(query: string, limit = 16, skip = 0): Observable<ProductsResponse> {
    const params = new HttpParams()
      .set('q', query.trim())
      .set('limit', limit)
      .set('skip', skip);
    return this.http.get<ProductsResponse>(`${this.baseUrl}/search`, { params });
  }

  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.baseUrl}/${id}`);
  }
}
