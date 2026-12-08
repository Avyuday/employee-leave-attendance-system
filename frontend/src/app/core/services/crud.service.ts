import { HttpClient, HttpParams } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

/** Turns { q: 'abc', active: undefined } into HttpParams, skipping empty values. */
export function toHttpParams(params?: QueryParams): HttpParams {
  let httpParams = new HttpParams();
  if (!params) {
    return httpParams;
  }
  for (const key of Object.keys(params)) {
    const value = params[key];
    if (value !== null && value !== undefined && value !== '') {
      httpParams = httpParams.set(key, String(value));
    }
  }
  return httpParams;
}

/**
 * One place for all HttpClient calls: typed GET / POST / PUT / DELETE for a REST resource.
 * T = response type, R = request (payload) type.
 */
export abstract class CrudService<T, R> {
  protected readonly http = inject(HttpClient);
  protected abstract readonly resource: string;

  protected get url(): string {
    return `${environment.apiUrl}/${this.resource}`;
  }

  list(params?: QueryParams): Observable<T[]> {
    return this.http.get<T[]>(this.url, { params: toHttpParams(params) });
  }

  get(id: number): Observable<T> {
    return this.http.get<T>(`${this.url}/${id}`);
  }

  create(body: R): Observable<T> {
    return this.http.post<T>(this.url, body);
  }

  update(id: number, body: R): Observable<T> {
    return this.http.put<T>(`${this.url}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
