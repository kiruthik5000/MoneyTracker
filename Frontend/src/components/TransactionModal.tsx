import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';
import { LedgerInput, LedgerSelect, LedgerTextarea } from './LedgerFields';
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
  const [selectedGroupId, setExpenseGroupId] = useState<string | null>(null);
  const [selectedTypeId, setExpenseTypeId] = useState<string | null>(null);
  const expenseGroupId = selectedGroupId ?? (expenseGroups[0] ? String(expenseGroups[0].id) : '');
  const expenseTypeId = selectedTypeId ?? (expenseTypes[0] ? String(expenseTypes[0].id) : '');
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
      setExpenseGroupId(null);
      setExpenseTypeId(null);
      const dt = getLocalDateAndTime();
      setDate(dt.date);
      setTime(dt.time);
      setDescription('');
    }
  }, [txModalOpen, editingTransaction]);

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
    if (submitting || creatingGroup || creatingType) return;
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

  const isBusy = submitting || creatingGroup || creatingType;
  const groupLabel = transactionType === 'INCOME' ? 'Income Group' : 'Expense Group';
  const typeLabel = transactionType === 'INCOME' ? 'Income Tag' : 'Expense Tag';

  return (
    <GlassDialog
      open={txModalOpen}
      dismissible={!isBusy}
      onOpenChange={(open) => {
        if (!open) closeTransactionModal();
      }}
    >
      <GlassDialogContent className="w-[min(36rem,calc(100%-1.5rem))]!">
        <GlassDialogTitle>{editingTransaction ? 'Edit Transaction' : 'Log Transaction'}</GlassDialogTitle>
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-col" noValidate>
          <div className="-mx-1 min-h-0 space-y-4 overflow-y-auto overscroll-contain px-1 pb-2">
            <GlassTabs
              aria-label="Transaction Type"
              value={transactionType}
              onValueChange={(value) => setTransactionType(value as TransactionType)}
              options={[
                { value: 'INCOME', label: 'Income' },
                { value: 'EXPENSE', label: 'Expense' },
              ]}
              className="w-full [&_button]:flex-1"
            />

            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,10rem)]">
              <div className="min-w-0">
                <label htmlFor="tx-name" className="mb-1.5 block text-xs font-medium">
                  Transaction Name <span aria-hidden="true">*</span>
                </label>
                <LedgerInput
                  id="tx-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g., Weekly Groceries"
                  required
                  className="w-full"
                />
              </div>

              <div>
                <label htmlFor="tx-amount" className="mb-1.5 block text-xs font-medium">
                  Amount ({currency}) <span aria-hidden="true">*</span>
                </label>
                <LedgerInput
                  id="tx-amount"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="0.00"
                  prefix={symbol}
                  required
                  className="w-full tabular-nums"
                />
              </div>
            </div>

            <div className="grid items-start gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <div className="flex items-end gap-2">
                  <LedgerSelect
                    label={<span className="text-xs">{groupLabel} <span aria-hidden="true">*</span></span>}
                    value={expenseGroupId}
                    onValueChange={setExpenseGroupId}
                    options={expenseGroups.map(({ id, groupName }) => ({ value: String(id), label: groupName }))}
                    placeholder={expenseGroups.length === 0 ? 'No groups yet' : 'Select group'}
                    className="min-w-0 flex-1"
                  />
                  <GlassButton
                    type="button"
                    size="lg"
                    icon={showNewGroup ? <X /> : <Plus />}
                    aria-label={showNewGroup ? 'Cancel new group' : 'New Group'}
                    aria-expanded={showNewGroup}
                    disabled={isBusy}
                    onClick={() => setShowNewGroup((value) => !value)}
                    material="tinted"
                    className="w-12 shrink-0 border border-border bg-surface !px-0 text-ink"
                  />
                </div>

                {showNewGroup && (
                  <div className="mt-2 space-y-2 rounded-2xl border border-border bg-canvas p-3">
                    <div className="flex items-center gap-2">
                      <LedgerInput
                        type="text"
                        aria-label="New group name"
                        value={newGroupName}
                        onChange={(event) => setNewGroupName(event.target.value)}
                        placeholder="Group name"
                        className="min-w-0 flex-1"
                      />
                      <GlassButton
                        type="button"
                        onClick={handleQuickAddGroup}
                        disabled={isBusy || !newGroupName.trim()}
                        material="tinted"
                        className="bg-ink text-white"
                      >
                        {creatingGroup ? 'Adding…' : 'Add'}
                      </GlassButton>
                    </div>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Group color">
                      {GROUP_COLOR_SWATCHES.map((swatch) => (
                        <GlassButton
                          key={swatch.hex}
                          type="button"
                          size="sm"
                          aria-label={swatch.label}
                          aria-pressed={newGroupColor === swatch.hex}
                          onClick={() => setNewGroupColor(swatch.hex)}
                          className="w-8 px-0! aria-pressed:ring-1 aria-pressed:ring-ink"
                        >
                          <span
                            aria-hidden="true"
                            className="size-2 rounded-full"
                            style={{ backgroundColor: swatch.hex }}
                          />
                        </GlassButton>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-end gap-2">
                  <LedgerSelect
                    label={<span className="text-xs">{typeLabel} <span aria-hidden="true">*</span></span>}
                    value={expenseTypeId}
                    onValueChange={setExpenseTypeId}
                    options={expenseTypes.map(({ id, tagName }) => ({ value: String(id), label: tagName }))}
                    placeholder={expenseTypes.length === 0 ? 'No types yet' : 'Select type'}
                    className="min-w-0 flex-1"
                  />
                  <GlassButton
                    type="button"
                    size="lg"
                    icon={showNewType ? <X /> : <Plus />}
                    aria-label={showNewType ? 'Cancel new type' : 'New Type'}
                    aria-expanded={showNewType}
                    disabled={isBusy}
                    onClick={() => setShowNewType((value) => !value)}
                    material="tinted"
                    className="w-12 shrink-0 border border-border bg-surface !px-0 text-ink"
                  />
                </div>

                {showNewType && (
                  <div className="mt-2 flex items-center gap-2 rounded-2xl border border-border bg-canvas p-3">
                    <LedgerInput
                      type="text"
                      aria-label="New type name"
                      value={newTypeName}
                      onChange={(event) => setNewTypeName(event.target.value)}
                      placeholder="Type name"
                      className="min-w-0 flex-1"
                    />
                    <GlassButton
                      type="button"
                      onClick={handleQuickAddType}
                      disabled={isBusy || !newTypeName.trim()}
                      material="tinted"
                      className="bg-ink text-white"
                    >
                      {creatingType ? 'Adding…' : 'Add'}
                    </GlassButton>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <label htmlFor="tx-date" className="mb-1.5 block text-xs font-medium">Date</label>
                <LedgerInput
                  id="tx-date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                  className="w-full tabular-nums"
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="tx-time" className="mb-1.5 block text-xs font-medium">Time</label>
                <LedgerInput
                  id="tx-time"
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  required
                  className="w-full tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="tx-desc" className="mb-1.5 block text-xs font-medium">
                Description (Optional)
              </label>
              <LedgerTextarea
                id="tx-desc"
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Add notes or split details"
              />
            </div>
          </div>

          {error && <p role="alert" className="mt-2 rounded-2xl border border-border bg-canvas px-4 py-3 text-sm">{error}</p>}
          <GlassDialogFooter>
            <GlassDialogClose disabled={isBusy}>Cancel</GlassDialogClose>
            <GlassDialogClose type="submit" variant="solid" className="bg-ink!" disabled={isBusy}>
              {submitting ? 'Saving…' : editingTransaction ? 'Update Transaction' : 'Save Transaction'}
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  );
}
