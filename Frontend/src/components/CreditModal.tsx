import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';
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
  const [selectedPersonId, setPersonId] = useState<string | null>(null);
  const personId = selectedPersonId ?? (people[0] ? String(people[0].id) : '');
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
      setPersonId(null);
      setAmount('');
      setDescription('');
      setSettled(false);
    }
  }, [creditModalOpen, editingCredit]);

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
    if (submitting || creatingPerson) return;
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
    <GlassDialog
      open={creditModalOpen}
      dismissible={!submitting && !creatingPerson}
      onOpenChange={(open) => {
        if (!open) closeCreditModal();
      }}
    >
      <GlassDialogContent className="w-[min(30rem,calc(100%-1.5rem))]!">
        <GlassDialogTitle>{editingCredit ? 'Edit Credit' : 'Record Credit'}</GlassDialogTitle>
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-col" noValidate>
          <div className="-mx-1 min-h-0 space-y-4 overflow-y-auto overscroll-contain px-1 pb-2">
            <GlassTabs
              aria-label="Credit Direction"
              value={creditType}
              onValueChange={(value) => setCreditType(value as CreditType)}
              options={[
                { value: 'TORECIVE', label: 'To Receive' },
                { value: 'TOPAY', label: 'To Pay' },
              ]}
              className="w-full [&_button]:flex-1"
            />

            <div>
              <div className="flex items-end gap-2">
                <LedgerSelect
                  label={<span className="text-xs">Person <span aria-hidden="true">*</span></span>}
                  value={personId}
                  onValueChange={setPersonId}
                  placeholder={people.length === 0 ? 'No people added yet' : 'Select person'}
                  options={people.map(({ id, person }) => ({ value: String(id), label: person }))}
                  className="min-w-0 flex-1"
                />
                <GlassButton
                  type="button"
                  size="lg"
                  icon={showNewPerson ? <X /> : <Plus />}
                  aria-label={showNewPerson ? 'Cancel new person' : 'Add New Person'}
                  aria-expanded={showNewPerson}
                  disabled={creatingPerson}
                  onClick={() => setShowNewPerson((value) => !value)}
                  material="tinted"
                  className="w-12 shrink-0 border border-border bg-surface !px-0 text-ink"
                />
              </div>

              {showNewPerson && (
                <div className="mt-2 flex items-center gap-2 rounded-2xl border border-border bg-canvas p-3">
                  <LedgerInput
                    type="text"
                    aria-label="New person name"
                    value={newPersonName}
                    onChange={(event) => setNewPersonName(event.target.value)}
                    placeholder="Person name"
                    className="min-w-0 flex-1"
                  />
                  <GlassButton
                    type="button"
                    onClick={handleQuickAddPerson}
                    disabled={creatingPerson || !newPersonName.trim()}
                    material="tinted"
                    className="bg-ink text-white"
                  >
                    {creatingPerson ? 'Adding…' : 'Add'}
                  </GlassButton>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="credit-amount" className="mb-1.5 block text-xs font-medium">
                Amount ({currency}) <span aria-hidden="true">*</span>
              </label>
              <LedgerInput
                id="credit-amount"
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

            <div>
              <label htmlFor="credit-desc" className="mb-1.5 block text-xs font-medium">
                Description (Optional)
              </label>
              <LedgerTextarea
                id="credit-desc"
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="e.g., Split dinner bill"
              />
            </div>

            <Checkbox checked={settled} onChange={setSettled} label="Mark as settled" color="#18181B" />
          </div>

          {error && <p role="alert" className="mt-2 rounded-2xl border border-border bg-canvas px-4 py-3 text-sm">{error}</p>}
          <GlassDialogFooter>
            <GlassDialogClose disabled={submitting || creatingPerson}>Cancel</GlassDialogClose>
            <GlassDialogClose
              type="submit"
              variant="solid"
              className="bg-ink!"
              disabled={submitting || creatingPerson}
            >
              {submitting ? 'Saving…' : editingCredit ? 'Update Credit' : 'Save Credit'}
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  );
}
