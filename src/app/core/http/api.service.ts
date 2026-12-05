import {
  HttpClient,
  HttpContext,
  HttpErrorResponse,
  HttpHeaders,
  HttpParams,
} from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiErrorEnvelope, QueryParamValue } from '../../data/models';

export interface ApiRequestOptions {
  params?: Record<string, QueryParamValue>;
  headers?: HttpHeaders | Record<string, string | string[]>;
  context?: HttpContext;
}

interface BackendFieldError {
  field?: string;
  code?: string;
  message?: string | null;
}

interface ProblemDetailsPayload {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errorCode?: string;
  traceId?: string;
  fieldErrors?: BackendFieldError[];
  errors?: Record<string, string[]>;
  // Legacy / custom envelope compatibility
  code?: string;
  message?: string;
  correlationId?: string;
  details?: Record<string, string[]>;
}

/**
 * Base typed HTTP client for BuildZync Platform Admin.
 * Wraps Angular HttpClient with environment.apiBaseUrl, clean query param serialization,
 * and normalized RFC 7807 ProblemDetails -> ApiErrorEnvelope error responses.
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
        context: options?.context,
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
        context: options?.context,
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
        context: options?.context,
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
        context: options?.context,
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  delete<TResponse>(path: string, options?: ApiRequestOptions): Observable<TResponse> {
    return this.http
      .delete<TResponse>(this.buildUrl(path), {
        params: this.buildParams(options?.params),
        headers: options?.headers,
        context: options?.context,
      })
      .pipe(catchError((err: HttpErrorResponse) => this.handleError(err)));
  }

  getBlob(path: string, options?: ApiRequestOptions): Observable<Blob> {
    return this.http
      .get(this.buildUrl(path), {
        params: this.buildParams(options?.params),
        headers: options?.headers,
        context: options?.context,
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

  private handleError(error: unknown): Observable<never> {
    if (error instanceof HttpErrorResponse) {
      return throwError(() => this.normalizeError(error));
    }
    return throwError(() => error);
  }

  private normalizeError(error: HttpErrorResponse): ApiErrorEnvelope {
    const payload = this.extractPayload(error.error);
    const details = this.extractFieldDetails(payload);
    const firstFieldError = this.extractFirstFieldMessage(details);

    let message =
      payload?.detail ??
      payload?.message ??
      payload?.title ??
      (error.status === 0
        ? 'Unable to reach BuildZync governance API.'
        : error.message || 'An unexpected administrative API error occurred.');

    if (
      firstFieldError &&
      message === 'One or more request fields failed validation.'
    ) {
      message = `${message} (${firstFieldError})`;
    } else if (firstFieldError && !payload?.detail && !payload?.message) {
      message = firstFieldError;
    }

    return {
      status: payload?.status ?? error.status,
      code: payload?.errorCode ?? payload?.code ?? `HTTP_${error.status || 0}`,
      message,
      correlationId:
        payload?.traceId ??
        payload?.correlationId ??
        error.headers?.get('X-Correlation-Id') ??
        undefined,
      details,
    };
  }

  private extractPayload(rawError: unknown): ProblemDetailsPayload | null {
    if (typeof rawError === 'object' && rawError !== null) {
      return rawError as ProblemDetailsPayload;
    }
    if (typeof rawError === 'string' && rawError.trim().startsWith('{')) {
      try {
        return JSON.parse(rawError) as ProblemDetailsPayload;
      } catch {
        return null;
      }
    }
    return null;
  }

  private extractFieldDetails(
    payload: ProblemDetailsPayload | null,
  ): Record<string, string[]> | undefined {
    if (!payload) {
      return undefined;
    }

    if (Array.isArray(payload.fieldErrors) && payload.fieldErrors.length > 0) {
      const grouped: Record<string, string[]> = {};
      for (const fe of payload.fieldErrors) {
        const key = fe.field?.trim() || '_general';
        const msg = fe.message?.trim() || fe.code?.trim() || 'Invalid field value.';
        if (!grouped[key]) {
          grouped[key] = [];
        }
        grouped[key].push(msg);
      }
      return grouped;
    }

    if (payload.errors && Object.keys(payload.errors).length > 0) {
      return payload.errors;
    }

    if (payload.details && Object.keys(payload.details).length > 0) {
      return payload.details;
    }

    return undefined;
  }

  private extractFirstFieldMessage(details?: Record<string, string[]>): string | null {
    if (!details) {
      return null;
    }
    for (const [field, messages] of Object.entries(details)) {
      if (messages && messages.length > 0) {
        return field === '_general' ? messages[0] : `${field}: ${messages[0]}`;
      }
    }
    return null;
  }
}
