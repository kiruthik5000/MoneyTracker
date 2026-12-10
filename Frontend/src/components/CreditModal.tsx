import React, { useEffect, useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { Modal } from './Modal';
import { useAuth } from '../context/AuthContext';
import { useLedger } from '../context/LedgerContext';
import { creditsApi, peopleApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import { getCurrencySymbol } from '../utils/format';
import type { CreditType } from '../types/api';

export function CreditModal() {
  const { user } = useAuth();
  const {
    creditModalOpen,
    editingCredit,
    closeCreditModal,
    people,
    refreshRefs,
    notifyDataChanged,
  } = useLedger();

  const currency = user?.defaultCurrency || 'USD';
  const symbol = getCurrencySymbol(currency);

  const [creditType, setCreditType] = useState<CreditType>('TORECIVE');
  const [personId, setPersonId] = useState<string>('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [settled, setSettled] = useState(false);

  // Inline "+ Add New Person"
  const [showNewPerson, setShowNewPerson] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');
  const [creatingPerson, setCreatingPerson] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!creditModalOpen) return;
    setError(null);
    setShowNewPerson(false);
    setNewPersonName('');

    if (editingCredit) {
      setCreditType(editingCredit.creditType);
      setPersonId(String(editingCredit.personId));
      setAmount(String(editingCredit.amount));
      setDescription(editingCredit.description ?? '');
      setSettled(editingCredit.settled);
    } else {
      setCreditType('TORECIVE');
      setPersonId(people[0] ? String(people[0].id) : '');
      setAmount('');
      setDescription('');
      setSettled(false);
    }
  }, [creditModalOpen, editingCredit, people]);

  const handleQuickAddPerson = async () => {
    const trimmed = newPersonName.trim();
    if (!trimmed) return;
    setCreatingPerson(true);
    setError(null);
    try {
      const created = await peopleApi.create({ person: trimmed });
      await refreshRefs();
      setPersonId(String(created.id));
      setNewPersonName('');
      setShowNewPerson(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to add person.'));
    } finally {
      setCreatingPerson(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPersonId = Number(personId);
    const parsedAmount = Number(amount);

    if (!parsedPersonId) {
      setError('Please select or add a person.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        creditType,
        amount: parsedAmount,
        description: description.trim() || undefined,
        personId: parsedPersonId,
        settled,
      };

      if (editingCredit) {
        await creditsApi.update(editingCredit.id, payload);
      } else {
        await creditsApi.create(payload);
      }
      notifyDataChanged();
      closeCreditModal();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save credit.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={creditModalOpen}
      onClose={closeCreditModal}
      title={editingCredit ? 'Edit Credit' : 'Record Credit'}
      maxWidthClass="max-w-[440px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Direction Toggle */}
        <div>
          <div
            role="radiogroup"
            aria-label="Credit Direction"
            className="grid grid-cols-2 p-1 rounded-full bg-[#FAFAFA] border border-[#E4E4E7]"
          >
            <button
              type="button"
              onClick={() => setCreditType('TORECIVE')}
              className={`py-2 px-4 rounded-full text-xs font-semibold tracking-wider transition-all duration-150 active:scale-[0.98] ${
                creditType === 'TORECIVE'
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              TO RECEIVE
            </button>
            <button
              type="button"
              onClick={() => setCreditType('TOPAY')}
              className={`py-2 px-4 rounded-full text-xs font-semibold tracking-wider transition-all duration-150 active:scale-[0.98] ${
                creditType === 'TOPAY'
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              TO PAY
            </button>
          </div>
        </div>

        {/* Person Selector + Inline Add New Person */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="credit-person" className="text-xs font-medium text-[#18181B]">
              Person <span className="text-[#B91C1C]">*</span>
            </label>
            <button
              type="button"
              onClick={() => setShowNewPerson((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#18181B] hover:underline"
            >
              <Plus className="w-3 h-3" />
              {showNewPerson ? 'Cancel' : 'Add New Person'}
            </button>
          </div>
          <div className="relative">
            <select
              id="credit-person"
              value={personId}
              onChange={(e) => setPersonId(e.target.value)}
              required
              className="w-full h-10 pl-4 pr-10 rounded-full bg-white border border-[#E4E4E7] text-sm text-[#18181B] appearance-none focus:outline-none focus:border-[#18181B] transition-colors cursor-pointer"
            >
              <option value="" disabled>
                {people.length === 0 ? 'No people added yet' : 'Select person'}
              </option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.person}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-[#71717A] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
          </div>

          {showNewPerson && (
            <div className="mt-2 p-3 rounded-2xl bg-[#FAFAFA] border border-[#E4E4E7]">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newPersonName}
                  onChange={(e) => setNewPersonName(e.target.value)}
                  placeholder="Enter person name (e.g., Bob)"
                  className="flex-1 min-w-0 h-9 px-3.5 rounded-full bg-white border border-[#E4E4E7] text-xs text-[#18181B] focus:outline-none focus:border-[#18181B]"
                />
                <button
                  type="button"
                  onClick={handleQuickAddPerson}
                  disabled={creatingPerson || !newPersonName.trim()}
                  className="h-9 px-4 rounded-full bg-[#18181B] text-white text-xs font-medium hover:opacity-90 disabled:opacity-50"
                >
                  {creatingPerson ? 'Adding...' : 'Add'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Amount */}
        <div>
          <label htmlFor="credit-amount" className="block text-xs font-medium text-[#18181B] mb-1.5">
            Amount ({currency}) <span className="text-[#B91C1C]">*</span>
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-4 text-sm text-[#71717A] tabular-nums select-none pointer-events-none">
              {symbol}
            </span>
            <input
              id="credit-amount"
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

        {/* Description */}
        <div>
          <label htmlFor="credit-desc" className="block text-xs font-medium text-[#18181B] mb-1.5">
            Description (Optional)
          </label>
          <textarea
            id="credit-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., Split dinner bill, Shared cab..."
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

        <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
          <input
            type="checkbox"
            checked={settled}
            onChange={(e) => setSettled(e.target.checked)}
            className="w-4 h-4 rounded border-[#E4E4E7] accent-[#18181B] cursor-pointer"
          />
          <span className="text-xs font-medium text-[#18181B]">Mark as settled</span>
        </label>

        <div className="pt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={closeCreditModal}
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
            {submitting ? 'Saving...' : editingCredit ? 'Update Credit' : 'Save Credit'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
