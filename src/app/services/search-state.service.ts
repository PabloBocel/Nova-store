import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SearchStateService {
  readonly searchQuery = signal('');

  setQuery(value: string): void {
    this.searchQuery.set(value);
  }

  clear(): void {
    this.searchQuery.set('');
  }
}
