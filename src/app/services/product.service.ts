import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Product, ProductsResponse } from '../models/product.model';

/** Formatea un slug de categoría de DummyJSON (ej. "skin-care" -> "Skin Care"). */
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

  getProducts(limit = 16, skip = 0): Observable<ProductsResponse> {
    const params = new HttpParams().set('limit', limit).set('skip', skip);
    return this.http.get<ProductsResponse>(this.baseUrl, { params });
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
