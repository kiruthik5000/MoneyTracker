export type TransactionType = 'INCOME' | 'EXPENSE';

export type CreditType = 'TOPAY' | 'TORECIVE';

export interface StandardErrorResponse {
  timestamp?: string;
  status: number;
  error?: string;
  message: string;
  details?: Record<string, string>;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  defaultCurrency?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  userId: number;
  name: string;
  email: string;
  defaultCurrency: string;
}

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  defaultCurrency: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserRequest {
  name: string;
  defaultCurrency?: string;
}

export interface PersonRequest {
  person: string;
}

export interface PersonResponse {
  id: number;
  person: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseGroupRequest {
  groupName: string;
  colour?: string;
}

export interface ExpenseGroupResponse {
  id: number;
  groupName: string;
  colour?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseTypeRequest {
  tagName: string;
}

export interface ExpenseTypeResponse {
  id: number;
  tagName: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionRequest {
  name: string;
  description?: string;
  amount: number;
  transactionType: TransactionType;
  expenseTypeId: number;
  expenseGroupId: number;
  createdAt?: string;
}

export interface TransactionResponse {
  id: number;
  name: string;
  description?: string | null;
  amount: number;
  transactionType: TransactionType;
  expenseTypeId: number;
  expenseTypeName: string;
  expenseGroupId: number;
  expenseGroupName: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionSummaryResponse {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export type TransactionSortField = 'createdAt' | 'amount' | 'name';
export type SortDirection = 'asc' | 'desc';

export interface TransactionQueryParams {
  startDate?: string;
  endDate?: string;
  type?: TransactionType;
  tags?: number[];
  search?: string;
  sortBy?: TransactionSortField;
  sortDir?: SortDirection;
  page?: number;
  size?: number;
}

export interface CreditRequest {
  creditType: CreditType;
  amount: number;
  description?: string;
  personId: number;
  settled?: boolean;
}

export interface CreditResponse {
  id: number;
  creditType: CreditType;
  amount: number;
  description?: string | null;
  settled: boolean;
  personId: number;
  personName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreditSummaryResponse {
  totalOwedByYou: number;
  totalOwedToYou: number;
  netBalance: number;
}
