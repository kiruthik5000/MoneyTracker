import { apiRequest } from './client';
import type {
  AuthResponse,
  CreditRequest,
  CreditResponse,
  CreditSummaryResponse,
  CreditType,
  ExpenseGroupRequest,
  ExpenseGroupResponse,
  ExpenseTypeRequest,
  ExpenseTypeResponse,
  LoginRequest,
  PersonRequest,
  PersonResponse,
  RegisterRequest,
  TransactionQueryParams,
  TransactionRequest,
  TransactionResponse,
  TransactionSummaryResponse,
  TransactionType,
  PageResponse,
  UpdateUserRequest,
  UserResponse,
} from '../types/api';

export const authApi = {
  register: (data: RegisterRequest) =>
    apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: data,
      skipAuth: true,
    }),

  login: (data: LoginRequest) =>
    apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: data,
      skipAuth: true,
    }),
};

export const usersApi = {
  getMe: () => apiRequest<UserResponse>('/api/users/me'),
  updateMe: (data: UpdateUserRequest) =>
    apiRequest<UserResponse>('/api/users/me', {
      method: 'PUT',
      body: data,
    }),
};

export const peopleApi = {
  list: () => apiRequest<PersonResponse[]>('/api/people'),
  get: (id: number) => apiRequest<PersonResponse>(`/api/people/${id}`),
  create: (data: PersonRequest) =>
    apiRequest<PersonResponse>('/api/people', { method: 'POST', body: data }),
  update: (id: number, data: PersonRequest) =>
    apiRequest<PersonResponse>(`/api/people/${id}`, { method: 'PUT', body: data }),
  delete: (id: number) =>
    apiRequest<void>(`/api/people/${id}`, { method: 'DELETE' }),
};

export const expenseGroupsApi = {
  list: () => apiRequest<ExpenseGroupResponse[]>('/api/expense-groups'),
  get: (id: number) => apiRequest<ExpenseGroupResponse>(`/api/expense-groups/${id}`),
  create: (data: ExpenseGroupRequest) =>
    apiRequest<ExpenseGroupResponse>('/api/expense-groups', { method: 'POST', body: data }),
  update: (id: number, data: ExpenseGroupRequest) =>
    apiRequest<ExpenseGroupResponse>(`/api/expense-groups/${id}`, { method: 'PUT', body: data }),
  delete: (id: number) =>
    apiRequest<void>(`/api/expense-groups/${id}`, { method: 'DELETE' }),
};

export const expenseTypesApi = {
  list: () => apiRequest<ExpenseTypeResponse[]>('/api/expense-types'),
  get: (id: number) => apiRequest<ExpenseTypeResponse>(`/api/expense-types/${id}`),
  create: (data: ExpenseTypeRequest) =>
    apiRequest<ExpenseTypeResponse>('/api/expense-types', { method: 'POST', body: data }),
  update: (id: number, data: ExpenseTypeRequest) =>
    apiRequest<ExpenseTypeResponse>(`/api/expense-types/${id}`, { method: 'PUT', body: data }),
  delete: (id: number) =>
    apiRequest<void>(`/api/expense-types/${id}`, { method: 'DELETE' }),
};

export const transactionsApi = {
  list: async (transactionType?: TransactionType): Promise<TransactionResponse[]> => {
    const query = transactionType
      ? `?transactionType=${encodeURIComponent(transactionType)}&size=100`
      : '?size=100';
    const res = await apiRequest<TransactionResponse[] | PageResponse<TransactionResponse>>(
      `/api/transactions${query}`,
    );
    return Array.isArray(res) ? res : (res.content ?? []);
  },
  query: (params: TransactionQueryParams, signal?: AbortSignal) => {
    const searchParams = new URLSearchParams();
    if (params.startDate) searchParams.set('startDate', params.startDate);
    if (params.endDate) searchParams.set('endDate', params.endDate);
    if (params.type) searchParams.set('transactionType', params.type);
    if (params.tags && params.tags.length > 0) {
      searchParams.set('tags', params.tags.join(','));
    }
    if (params.search) searchParams.set('search', params.search);
    if (params.sortBy) searchParams.set('sortBy', params.sortBy);
    if (params.sortDir) searchParams.set('sortDir', params.sortDir);
    if (params.page !== undefined) searchParams.set('page', String(params.page));
    if (params.size !== undefined) searchParams.set('size', String(params.size));
    const qs = searchParams.toString();
    return apiRequest<PageResponse<TransactionResponse>>(
      `/api/transactions${qs ? `?${qs}` : ''}`,
      { signal },
    );
  },
  get: (id: number) => apiRequest<TransactionResponse>(`/api/transactions/${id}`),
  create: (data: TransactionRequest) =>
    apiRequest<TransactionResponse>('/api/transactions', { method: 'POST', body: data }),
  update: (id: number, data: TransactionRequest) =>
    apiRequest<TransactionResponse>(`/api/transactions/${id}`, { method: 'PUT', body: data }),
  delete: (id: number) =>
    apiRequest<void>(`/api/transactions/${id}`, { method: 'DELETE' }),
  summary: () => apiRequest<TransactionSummaryResponse>('/api/transactions/summary'),
};

export const creditsApi = {
  list: async (params?: { creditType?: CreditType; personId?: number }): Promise<CreditResponse[]> => {
    const searchParams = new URLSearchParams();
    if (params?.creditType) searchParams.set('creditType', params.creditType);
    if (params?.personId !== undefined) searchParams.set('personId', String(params.personId));
    searchParams.set('size', '100');
    const qs = searchParams.toString();
    const res = await apiRequest<CreditResponse[] | PageResponse<CreditResponse>>(
      `/api/credits${qs ? `?${qs}` : ''}`,
    );
    return Array.isArray(res) ? res : (res.content ?? []);
  },
  get: (id: number) => apiRequest<CreditResponse>(`/api/credits/${id}`),
  create: (data: CreditRequest) =>
    apiRequest<CreditResponse>('/api/credits', { method: 'POST', body: data }),
  update: (id: number, data: CreditRequest) =>
    apiRequest<CreditResponse>(`/api/credits/${id}`, { method: 'PUT', body: data }),
  settle: (id: number) =>
    apiRequest<CreditResponse>(`/api/credits/${id}/settle`, { method: 'PATCH' }),
  delete: (id: number) =>
    apiRequest<void>(`/api/credits/${id}`, { method: 'DELETE' }),
  summary: () => apiRequest<CreditSummaryResponse>('/api/credits/summary'),
};
