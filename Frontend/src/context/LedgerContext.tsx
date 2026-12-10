import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { expenseGroupsApi, expenseTypesApi, peopleApi } from '../api/endpoints';
import { useAuth } from './AuthContext';
import type {
  CreditResponse,
  ExpenseGroupResponse,
  ExpenseTypeResponse,
  PersonResponse,
  TransactionResponse,
} from '../types/api';

interface LedgerContextValue {
  people: PersonResponse[];
  expenseGroups: ExpenseGroupResponse[];
  expenseTypes: ExpenseTypeResponse[];
  refsLoading: boolean;
  refreshVersion: number;
  notifyDataChanged: () => void;
  refreshRefs: () => Promise<void>;
  txModalOpen: boolean;
  editingTransaction: TransactionResponse | null;
  openTransactionModal: (tx?: TransactionResponse | null) => void;
  closeTransactionModal: () => void;
  creditModalOpen: boolean;
  editingCredit: CreditResponse | null;
  openCreditModal: (credit?: CreditResponse | null) => void;
  closeCreditModal: () => void;
}

const LedgerContext = createContext<LedgerContextValue | undefined>(undefined);

export function LedgerProvider({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuth();
  const [people, setPeople] = useState<PersonResponse[]>([]);
  const [expenseGroups, setExpenseGroups] = useState<ExpenseGroupResponse[]>([]);
  const [expenseTypes, setExpenseTypes] = useState<ExpenseTypeResponse[]>([]);
  const [refsLoading, setRefsLoading] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<TransactionResponse | null>(null);

  const [creditModalOpen, setCreditModalOpen] = useState(false);
  const [editingCredit, setEditingCredit] = useState<CreditResponse | null>(null);

  const refreshRefs = useCallback(async () => {
    if (!token) return;
    setRefsLoading(true);
    try {
      const [ppl, groups, types] = await Promise.all([
        peopleApi.list(),
        expenseGroupsApi.list(),
        expenseTypesApi.list(),
      ]);
      setPeople(ppl);
      setExpenseGroups(groups);
      setExpenseTypes(types);
    } catch {
      // Individual pages show detailed errors if needed
    } finally {
      setRefsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (user && token) {
      refreshRefs();
    } else {
      setPeople([]);
      setExpenseGroups([]);
      setExpenseTypes([]);
    }
  }, [user, token, refreshRefs]);

  const notifyDataChanged = useCallback(() => {
    setRefreshVersion((v) => v + 1);
  }, []);

  const openTransactionModal = useCallback((tx: TransactionResponse | null = null) => {
    setEditingTransaction(tx);
    setTxModalOpen(true);
  }, []);

  const closeTransactionModal = useCallback(() => {
    setTxModalOpen(false);
    setEditingTransaction(null);
  }, []);

  const openCreditModal = useCallback((credit: CreditResponse | null = null) => {
    setEditingCredit(credit);
    setCreditModalOpen(true);
  }, []);

  const closeCreditModal = useCallback(() => {
    setCreditModalOpen(false);
    setEditingCredit(null);
  }, []);

  return (
    <LedgerContext.Provider
      value={{
        people,
        expenseGroups,
        expenseTypes,
        refsLoading,
        refreshVersion,
        notifyDataChanged,
        refreshRefs,
        txModalOpen,
        editingTransaction,
        openTransactionModal,
        closeTransactionModal,
        creditModalOpen,
        editingCredit,
        openCreditModal,
        closeCreditModal,
      }}
    >
      {children}
    </LedgerContext.Provider>
  );
}

export function useLedger(): LedgerContextValue {
  const ctx = useContext(LedgerContext);
  if (!ctx) {
    throw new Error('useLedger must be used within a LedgerProvider');
  }
  return ctx;
}
