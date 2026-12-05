export interface ListEnvelope<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorEnvelope {
  status: number;
  code: string;
  message: string;
  correlationId?: string;
  details?: Record<string, string[]>;
}

export interface CommandReceipt {
  id: string;
  status: string;
  version?: number;
  timestamp: string;
  message?: string;
}

export type QueryParamValue = string | number | boolean | null | undefined;

export interface PagedQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  [key: string]: QueryParamValue;
}
