import React, { useEffect, useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { Modal } from './Modal';
import { useAuth } from '../context/AuthContext';
import { useLedger } from '../context/LedgerContext';
import { expenseGroupsApi, expenseTypesApi, transactionsApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import { getCurrencySymbol } from '../utils/format';
import { GROUP_COLOR_SWATCHES } from '../constants/colors';
import type { TransactionType } from '../types/api';

function getLocalDateAndTime(iso?: string): { date: string; time: string } {
  const d = iso ? new Date(iso) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const yyyy = valid.getFullYear();
  const mm = String(valid.getMonth() + 1).padStart(2, '0');
  const dd = String(valid.getDate()).padStart(2, '0');
  const hh = String(valid.getHours()).padStart(2, '0');
  const min = String(valid.getMinutes()).padStart(2, '0');
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${min}` };
}

export function TransactionModal() {
  const { user } = useAuth();
  const {
    txModalOpen,
    editingTransaction,
    closeTransactionModal,
    expenseGroups,
    expenseTypes,
    refreshRefs,
    notifyDataChanged,
  } = useLedger();

  const currency = user?.defaultCurrency || 'USD';
  const symbol = getCurrencySymbol(currency);

  const [transactionType, setTransactionType] = useState<TransactionType>('EXPENSE');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseGroupId, setExpenseGroupId] = useState<string>('');
  const [expenseTypeId, setExpenseTypeId] = useState<string>('');
  const [date, setDate] = useState(() => getLocalDateAndTime().date);
  const [time, setTime] = useState(() => getLocalDateAndTime().time);
  const [description, setDescription] = useState('');

  // Inline quick-create states
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupColor, setNewGroupColor] = useState<string>(GROUP_COLOR_SWATCHES[0].hex);
  const [creatingGroup, setCreatingGroup] = useState(false);

  const [showNewType, setShowNewType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [creatingType, setCreatingType] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!txModalOpen) return;
    setError(null);
    setShowNewGroup(false);
    setShowNewType(false);
    setNewGroupName('');
    setNewTypeName('');

    if (editingTransaction) {
      setTransactionType(editingTransaction.transactionType);
      setName(editingTransaction.name);
      setAmount(String(editingTransaction.amount));
      setExpenseGroupId(String(editingTransaction.expenseGroupId));
      setExpenseTypeId(String(editingTransaction.expenseTypeId));
      const dt = getLocalDateAndTime(editingTransaction.createdAt);
      setDate(dt.date);
      setTime(dt.time);
      setDescription(editingTransaction.description ?? '');
    } else {
      setTransactionType('EXPENSE');
      setName('');
      setAmount('');
      setExpenseGroupId(expenseGroups[0] ? String(expenseGroups[0].id) : '');
      setExpenseTypeId(expenseTypes[0] ? String(expenseTypes[0].id) : '');
      const dt = getLocalDateAndTime();
      setDate(dt.date);
      setTime(dt.time);
      setDescription('');
    }
  }, [txModalOpen, editingTransaction, expenseGroups, expenseTypes]);

  const handleQuickAddGroup = async () => {
    const trimmed = newGroupName.trim();
    if (!trimmed) return;
    setCreatingGroup(true);
    setError(null);
    try {
      const created = await expenseGroupsApi.create({
        groupName: trimmed,
        colour: newGroupColor,
      });
      await refreshRefs();
      setExpenseGroupId(String(created.id));
      setNewGroupName('');
      setShowNewGroup(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create expense group.'));
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleQuickAddType = async () => {
    const trimmed = newTypeName.trim();
    if (!trimmed) return;
    setCreatingType(true);
    setError(null);
    try {
      const created = await expenseTypesApi.create({ tagName: trimmed });
      await refreshRefs();
      setExpenseTypeId(String(created.id));
      setNewTypeName('');
      setShowNewType(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create expense type.'));
    } finally {
      setCreatingType(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const parsedAmount = Number(amount);
    const groupId = Number(expenseGroupId);
    const typeId = Number(expenseTypeId);

    if (!trimmedName) {
      setError('Transaction name is required.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }
    if (!groupId) {
      setError('Please select or create an expense group.');
      return;
    }
    if (!typeId) {
      setError('Please select or create an expense type.');
      return;
    }

    setSubmitting(true);
    try {
      const createdAt =
        date && time ? new Date(`${date}T${time}`).toISOString() : undefined;
      const payload = {
        name: trimmedName,
        description: description.trim() || undefined,
        amount: parsedAmount,
        transactionType,
        expenseGroupId: groupId,
        expenseTypeId: typeId,
        createdAt,
      };

      if (editingTransaction) {
        await transactionsApi.update(editingTransaction.id, payload);
      } else {
        await transactionsApi.create(payload);
      }
      notifyDataChanged();
      closeTransactionModal();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save transaction.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={txModalOpen}
      onClose={closeTransactionModal}
      title={editingTransaction ? 'Edit Transaction' : 'Log Transaction'}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Segmented Type Toggle */}
        <div>
          <label className="block text-xs font-medium text-[#71717A] mb-1.5">
            Transaction Type
          </label>
          <div
            role="radiogroup"
            aria-label="Transaction Type"
            className="grid grid-cols-2 p-1 rounded-full bg-[#FAFAFA] border border-[#E4E4E7]"
          >
            <button
              type="button"
              onClick={() => setTransactionType('INCOME')}
              className={`py-2 px-4 rounded-full text-xs font-semibold tracking-wider transition-all duration-150 active:scale-[0.98] ${
                transactionType === 'INCOME'
                  ? 'bg-white text-[#15803D] border border-[#E4E4E7]'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              INCOME
            </button>
            <button
              type="button"
              onClick={() => setTransactionType('EXPENSE')}
              className={`py-2 px-4 rounded-full text-xs font-semibold tracking-wider transition-all duration-150 active:scale-[0.98] ${
                transactionType === 'EXPENSE'
                  ? 'bg-white text-[#B91C1C] border border-[#E4E4E7]'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              EXPENSE
            </button>
          </div>
        </div>

        {/* Name */}
        <div>
          <label htmlFor="tx-name" className="block text-xs font-medium text-[#18181B] mb-1.5">
            Transaction Name <span className="text-[#B91C1C]">*</span>
          </label>
          <input
            id="tx-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Weekly Groceries or Monthly Salary"
            required
            className="w-full h-10 px-4 rounded-full bg-white border border-[#E4E4E7] text-sm text-[#18181B] placeholder:text-[#71717A]/70 focus:outline-none focus:border-[#18181B] transition-colors"
          />
        </div>

        {/* Amount */}
        <div>
          <label htmlFor="tx-amount" className="block text-xs font-medium text-[#18181B] mb-1.5">
            Amount ({currency}) <span className="text-[#B91C1C]">*</span>
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-4 text-sm text-[#71717A] tabular-nums select-none pointer-events-none">
              {symbol}
            </span>
            <input
              id="tx-amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
              className="w-full h-10 pl-9 pr-4 rounded-full bg-white border border-[#E4E4E7] text-sm text-[#18181B] tabular-nums placeholder:text-[#71717A]/70 focus:outline-none focus:border-[#18181B] transition-colors"
            />
          </div>
        </div>

        {/* Group & Type */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="tx-group" className="text-xs font-medium text-[#18181B]">
                {transactionType === 'INCOME' ? 'Income Group' : 'Expense Group'}{' '}
                <span className="text-[#B91C1C]">*</span>
              </label>
              <button
                type="button"
                onClick={() => setShowNewGroup((v) => !v)}
                className="inline-flex items-center gap-0.5 text-xs font-medium text-[#71717A] hover:text-[#18181B] transition-colors"
              >
                <Plus className="w-3 h-3" />
                {showNewGroup ? 'Cancel' : 'New Group'}
              </button>
            </div>
            <div className="relative">
              <select
                id="tx-group"
                value={expenseGroupId}
                onChange={(e) => setExpenseGroupId(e.target.value)}
                required
                className="w-full h-10 pl-4 pr-9 rounded-full bg-white border border-[#E4E4E7] text-sm text-[#18181B] appearance-none focus:outline-none focus:border-[#18181B] transition-colors cursor-pointer"
              >
                <option value="" disabled>
                  {expenseGroups.length === 0 ? 'No groups yet' : 'Select group'}
                </option>
                {expenseGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.groupName}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#71717A] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
            {showNewGroup && (
              <div className="mt-2 p-3 rounded-2xl bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="Group name"
                    className="flex-1 min-w-0 h-8 px-3 rounded-full bg-white border border-[#E4E4E7] text-xs text-[#18181B] focus:outline-none focus:border-[#18181B]"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddGroup}
                    disabled={creatingGroup || !newGroupName.trim()}
                    className="h-8 px-3 rounded-full bg-[#18181B] text-white text-xs font-medium disabled:opacity-50"
                  >
                    {creatingGroup ? '...' : 'Add'}
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  {GROUP_COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      aria-label={swatch.label}
                      onClick={() => setNewGroupColor(swatch.hex)}
                      className={`w-4 h-4 rounded-full transition-transform ${
                        newGroupColor === swatch.hex ? 'ring-2 ring-offset-1 ring-[#18181B]' : ''
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="tx-type" className="text-xs font-medium text-[#18181B]">
                {transactionType === 'INCOME' ? 'Income Tag' : 'Expense Tag'}{' '}
                <span className="text-[#B91C1C]">*</span>
              </label>
              <button
                type="button"
                onClick={() => setShowNewType((v) => !v)}
                className="inline-flex items-center gap-0.5 text-xs font-medium text-[#71717A] hover:text-[#18181B] transition-colors"
              >
                <Plus className="w-3 h-3" />
                {showNewType ? 'Cancel' : 'New Type'}
              </button>
            </div>
            <div className="relative">
              <select
                id="tx-type"
                value={expenseTypeId}
                onChange={(e) => setExpenseTypeId(e.target.value)}
                required
                className="w-full h-10 pl-4 pr-9 rounded-full bg-white border border-[#E4E4E7] text-sm text-[#18181B] appearance-none focus:outline-none focus:border-[#18181B] transition-colors cursor-pointer"
              >
                <option value="" disabled>
                  {expenseTypes.length === 0 ? 'No types yet' : 'Select type'}
                </option>
                {expenseTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tagName}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#71717A] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
            {showNewType && (
              <div className="mt-2 p-3 rounded-2xl bg-[#FAFAFA] border border-[#E4E4E7]">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newTypeName}
                    onChange={(e) => setNewTypeName(e.target.value)}
                    placeholder="Tag name"
                    className="flex-1 min-w-0 h-8 px-3 rounded-full bg-white border border-[#E4E4E7] text-xs text-[#18181B] focus:outline-none focus:border-[#18181B]"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddType}
                    disabled={creatingType || !newTypeName.trim()}
                    className="h-8 px-3 rounded-full bg-[#18181B] text-white text-xs font-medium disabled:opacity-50"
                  >
                    {creatingType ? '...' : 'Add'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Date & Time */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="tx-date" className="block text-xs font-medium text-[#18181B] mb-1.5">
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full h-10 px-4 rounded-full bg-white border border-[#E4E4E7] text-sm text-[#18181B] tabular-nums focus:outline-none focus:border-[#18181B] transition-colors"
            />
          </div>
          <div>
            <label htmlFor="tx-time" className="block text-xs font-medium text-[#18181B] mb-1.5">
              Time
            </label>
            <input
              id="tx-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
              className="w-full h-10 px-4 rounded-full bg-white border border-[#E4E4E7] text-sm text-[#18181B] tabular-nums focus:outline-none focus:border-[#18181B] transition-colors"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="tx-desc" className="block text-xs font-medium text-[#18181B] mb-1.5">
            Description (Optional)
          </label>
          <textarea
            id="tx-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add notes or split details..."
            className="w-full px-4 py-2.5 rounded-2xl bg-white border border-[#E4E4E7] text-sm text-[#18181B] placeholder:text-[#71717A]/70 focus:outline-none focus:border-[#18181B] transition-colors resize-none"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-2xl px-3.5 py-2.5"
          >
            {error}
          </p>
        )}

        <div className="pt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={closeTransactionModal}
            disabled={submitting}
            className="px-5 py-2.5 rounded-full bg-white border border-[#E4E4E7] text-xs font-medium text-[#18181B] hover:bg-[#FAFAFA] transition-all duration-150 active:scale-[0.98]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-full bg-[#18181B] text-white text-xs font-medium hover:opacity-90 transition-all duration-150 active:scale-[0.98] disabled:opacity-50"
          >
            {submitting
              ? 'Saving...'
              : editingTransaction
              ? 'Update Transaction'
              : 'Save Transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
