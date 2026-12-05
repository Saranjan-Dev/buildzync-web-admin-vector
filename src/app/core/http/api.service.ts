import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiErrorEnvelope, QueryParamValue } from '../../data/models';

export interface ApiRequestOptions {
  params?: Record<string, QueryParamValue>;
  headers?: HttpHeaders | Record<string, string | string[]>;
}

/**
 * Base typed HTTP client for BuildZync Platform Admin.
 * Wraps Angular HttpClient with environment.apiBaseUrl, clean query param serialization,
 * and normalized ApiErrorEnvelope error responses for Dev1/Dev2 .NET endpoints.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  get<T>(path: string, options?: ApiRequestOptions): Observable<T> {
    return this.http
      .get<T>(this.buildUrl(path), {
        params: this.buildParams(options?.params),
        headers: options?.headers,
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  post<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    options?: ApiRequestOptions,
  ): Observable<TResponse> {
    return this.http
      .post<TResponse>(this.buildUrl(path), body, {
        params: this.buildParams(options?.params),
        headers: options?.headers,
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  put<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    options?: ApiRequestOptions,
  ): Observable<TResponse> {
    return this.http
      .put<TResponse>(this.buildUrl(path), body, {
        params: this.buildParams(options?.params),
        headers: options?.headers,
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  patch<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    options?: ApiRequestOptions,
  ): Observable<TResponse> {
    return this.http
      .patch<TResponse>(this.buildUrl(path), body, {
        params: this.buildParams(options?.params),
        headers: options?.headers,
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  delete<TResponse>(path: string, options?: ApiRequestOptions): Observable<TResponse> {
    return this.http
      .delete<TResponse>(this.buildUrl(path), {
        params: this.buildParams(options?.params),
        headers: options?.headers,
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  getBlob(path: string, options?: ApiRequestOptions): Observable<Blob> {
    return this.http
      .get(this.buildUrl(path), {
        params: this.buildParams(options?.params),
        headers: options?.headers,
        responseType: 'blob',
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  private buildUrl(path: string): string {
    if (/^https?:\/\//i.test(path)) {
      return path;
    }
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.baseUrl}${normalizedPath}`;
  }

  private buildParams(params?: Record<string, QueryParamValue>): HttpParams {
    let httpParams = new HttpParams();
    if (!params) {
      return httpParams;
    }
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    }
    return httpParams;
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    return throwError(() => this.normalizeError(error));
  }

  private normalizeError(error: HttpErrorResponse): ApiErrorEnvelope {
    const payload =
      typeof error.error === 'object' && error.error !== null
        ? (error.error as Partial<ApiErrorEnvelope>)
        : null;

    return {
      status: error.status,
      code: payload?.code ?? `HTTP_${error.status || 0}`,
      message:
        payload?.message ??
        (error.status === 0
          ? 'Unable to reach BuildZync governance API.'
          : error.message || 'An unexpected administrative API error occurred.'),
      correlationId: payload?.correlationId ?? error.headers?.get('X-Correlation-Id') ?? undefined,
      details: payload?.details,
    };
  }
}
