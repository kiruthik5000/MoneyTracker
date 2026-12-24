import React, { useState } from 'react';
import { Check, Folder, Pencil, Tag, Trash2, User, X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass/glass-button-group';
import { LedgerInput } from '@/components/LedgerFields';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { useLedger } from '../context/LedgerContext';
import { expenseGroupsApi, expenseTypesApi, peopleApi } from '../api/endpoints';
import { getErrorMessage } from '../api/client';
import { GROUP_COLOR_SWATCHES } from '../constants/colors';
import { getInitials } from '../utils/format';
import { ConfirmDialog } from '../components/ConfirmDialog';

type DeleteTarget =
  | { kind: 'group'; id: number; label: string }
  | { kind: 'type'; id: number; label: string }
  | { kind: 'person'; id: number; label: string };

function GroupColorSelect({ value, onValueChange }: {
  value: string;
  onValueChange: (value: string) => void;
}) {
  const swatches = GROUP_COLOR_SWATCHES.some((swatch) => swatch.hex === value)
    ? GROUP_COLOR_SWATCHES
    : [...GROUP_COLOR_SWATCHES, { label: 'Custom', hex: value }];

  return (
    <GlassSelect
      label="Group color"
      className="w-full"
      value={value}
      onValueChange={(color) => {
        if (color) onValueChange(color);
      }}
      options={swatches.map(({ hex, label }) => ({
        value: hex,
        label: (
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: hex }} />
            {label}
          </span>
        ),
      }))}
    />
  );
}

export function CategoriesPeoplePage() {
  const { expenseGroups, expenseTypes, people, refreshRefs, notifyDataChanged } = useLedger();

  // Add forms
  const [groupName, setGroupName] = useState('');
  const [groupColor, setGroupColor] = useState<string>(GROUP_COLOR_SWATCHES[0].hex);
  const [addingGroup, setAddingGroup] = useState(false);

  const [tagName, setTagName] = useState('');
  const [addingTag, setAddingTag] = useState(false);

  const [personName, setPersonName] = useState('');
  const [addingPerson, setAddingPerson] = useState(false);

  // Inline editing states
  const [editingGroupId, setEditingGroupId] = useState<number | null>(null);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupColor, setEditGroupColor] = useState<string>(GROUP_COLOR_SWATCHES[0].hex);

  const [editingTypeId, setEditingTypeId] = useState<number | null>(null);
  const [editTypeName, setEditTypeName] = useState('');

  const [editingPersonId, setEditingPersonId] = useState<number | null>(null);
  const [editPersonName, setEditPersonName] = useState('');

  const [savingEdit, setSavingEdit] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleAddGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = groupName.trim();
    if (!trimmed) return;
    setAddingGroup(true);
    setPageError(null);
    try {
      await expenseGroupsApi.create({ groupName: trimmed, colour: groupColor });
      setGroupName('');
      await refreshRefs();
      notifyDataChanged();
    } catch (err) {
      setPageError(getErrorMessage(err, 'Failed to add expense group.'));
    } finally {
      setAddingGroup(false);
    }
  };

  const handleSaveGroupEdit = async (id: number) => {
    const trimmed = editGroupName.trim();
    if (!trimmed) return;
    setSavingEdit(true);
    setPageError(null);
    try {
      await expenseGroupsApi.update(id, { groupName: trimmed, colour: editGroupColor });
      setEditingGroupId(null);
      await refreshRefs();
      notifyDataChanged();
    } catch (err) {
      setPageError(getErrorMessage(err, 'Failed to update expense group.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tagName.trim();
    if (!trimmed) return;
    setAddingTag(true);
    setPageError(null);
    try {
      await expenseTypesApi.create({ tagName: trimmed });
      setTagName('');
      await refreshRefs();
      notifyDataChanged();
    } catch (err) {
      setPageError(getErrorMessage(err, 'Failed to add expense type.'));
    } finally {
      setAddingTag(false);
    }
  };

  const handleSaveTypeEdit = async (id: number) => {
    const trimmed = editTypeName.trim();
    if (!trimmed) return;
    setSavingEdit(true);
    setPageError(null);
    try {
      await expenseTypesApi.update(id, { tagName: trimmed });
      setEditingTypeId(null);
      await refreshRefs();
      notifyDataChanged();
    } catch (err) {
      setPageError(getErrorMessage(err, 'Failed to update expense type.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = personName.trim();
    if (!trimmed) return;
    setAddingPerson(true);
    setPageError(null);
    try {
      await peopleApi.create({ person: trimmed });
      setPersonName('');
      await refreshRefs();
      notifyDataChanged();
    } catch (err) {
      setPageError(getErrorMessage(err, 'Failed to add person.'));
    } finally {
      setAddingPerson(false);
    }
  };

  const handleSavePersonEdit = async (id: number) => {
    const trimmed = editPersonName.trim();
    if (!trimmed) return;
    setSavingEdit(true);
    setPageError(null);
    try {
      await peopleApi.update(id, { person: trimmed });
      setEditingPersonId(null);
      await refreshRefs();
      notifyDataChanged();
    } catch (err) {
      setPageError(getErrorMessage(err, 'Failed to update person.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      if (deleteTarget.kind === 'group') {
        await expenseGroupsApi.delete(deleteTarget.id);
      } else if (deleteTarget.kind === 'type') {
        await expenseTypesApi.delete(deleteTarget.id);
      } else {
        await peopleApi.delete(deleteTarget.id);
      }
      setDeleteTarget(null);
      await refreshRefs();
      notifyDataChanged();
    } catch (err) {
      setDeleteError(
        getErrorMessage(
          err,
          `Cannot delete "${deleteTarget.label}". It may be linked to existing records.`
        )
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-[#71717A]">
          Organize your expense groups, transaction tags, and contacts for credits and splits.
        </p>
      </div>

      {pageError && (
        <div
          role="alert"
          className="rounded-2xl border border-border bg-white px-4 py-3 text-xs text-ink"
        >
          {pageError}
        </div>
      )}

      {/* 3-Column Management Panels */}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* Panel 1: Expense Groups */}
        <section
          className="animate-fade-in-up bg-white border border-[#E4E4E7] rounded-3xl p-4 sm:p-6 flex min-w-0 flex-col gap-5"
          style={{ animationDelay: '40ms' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Folder className="w-[18px] h-[18px] text-[#71717A]" />
              <h2 className="text-sm font-semibold text-[#18181B]">Expense Groups</h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-xs font-medium text-[#71717A] tabular-nums">
              {expenseGroups.length}
            </span>
          </div>

          <form onSubmit={handleAddGroup} className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <LedgerInput
                aria-label="Expense group name"
                size="md"
                value={groupName}
                onValueChange={setGroupName}
                placeholder="e.g., Food & Dining"
                required
                className="w-auto min-w-0 flex-1"
              />
              <GlassButton
                type="submit"
                disabled={addingGroup || !groupName.trim()}
                material="tinted"
                className="shrink-0 bg-[#18181B] text-white"
              >
                {addingGroup ? 'Adding...' : 'Add'}
              </GlassButton>
            </div>
            <GroupColorSelect value={groupColor} onValueChange={setGroupColor} />
          </form>

          {expenseGroups.length === 0 ? (
            <p className="text-xs text-[#71717A] py-4 text-center border-t border-[#E4E4E7]">
              No expense groups yet. Add one above.
            </p>
          ) : (
            <ul className="divide-y divide-[#E4E4E7] border-t border-[#E4E4E7]">
              {expenseGroups.map((group) => (
                <li
                  key={group.id}
                  className="group py-3 px-2 -mx-2 rounded-2xl hover:bg-[#FAFAFA] transition-colors"
                >
                  {editingGroupId === group.id ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <LedgerInput
                          aria-label="Edit expense group name"
                          size="sm"
                          value={editGroupName}
                          onValueChange={setEditGroupName}
                          className="w-auto min-w-0 flex-1"
                        />
                        <GlassButton
                          type="button"
                          disabled={savingEdit || !editGroupName.trim()}
                          onClick={() => handleSaveGroupEdit(group.id)}
                          aria-label="Save group"
                          size="sm"
                          material="tinted"
                          className="w-8 !px-0 bg-[#18181B] text-white"
                          icon={<Check />}
                        />
                        <GlassButton
                          type="button"
                          onClick={() => setEditingGroupId(null)}
                          aria-label="Cancel editing"
                          size="sm"
                          material="tinted"
                          className="w-8 !px-0"
                          icon={<X />}
                        />
                      </div>
                      <GroupColorSelect value={editGroupColor} onValueChange={setEditGroupColor} />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: group.colour || '#18181B' }}
                        />
                        <span className="text-sm text-[#18181B] truncate">{group.groupName}</span>
                      </div>
                      <GlassButtonGroup aria-label={`Actions for ${group.groupName}`} size="sm" material="tinted" className="shrink-0">
                        <GlassButtonGroupItem
                          type="button"
                          aria-label={`Edit ${group.groupName}`}
                          onClick={() => {
                            setEditingGroupId(group.id);
                            setEditGroupName(group.groupName);
                            setEditGroupColor(group.colour || GROUP_COLOR_SWATCHES[0].hex);
                          }}
                          className="px-0"
                        >
                          <Pencil />
                        </GlassButtonGroupItem>
                        <GlassButtonGroupItem
                          type="button"
                          aria-label={`Delete ${group.groupName}`}
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget({
                              kind: 'group',
                              id: group.id,
                              label: group.groupName,
                            });
                          }}
                          className="px-0"
                        >
                          <Trash2 />
                        </GlassButtonGroupItem>
                      </GlassButtonGroup>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Panel 2: Expense Types (Tags) */}
        <section
          className="animate-fade-in-up bg-white border border-[#E4E4E7] rounded-3xl p-4 sm:p-6 flex min-w-0 flex-col gap-5"
          style={{ animationDelay: '100ms' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Tag className="w-[18px] h-[18px] text-[#71717A]" />
              <h2 className="text-sm font-semibold text-[#18181B]">Expense Types (Tags)</h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-xs font-medium text-[#71717A] tabular-nums">
              {expenseTypes.length}
            </span>
          </div>

          <form onSubmit={handleAddTag} className="flex items-center gap-2">
            <LedgerInput
              aria-label="Expense type name"
              size="md"
              value={tagName}
              onValueChange={setTagName}
              placeholder="e.g., Groceries"
              required
              className="w-auto min-w-0 flex-1"
            />
            <GlassButton
              type="submit"
              disabled={addingTag || !tagName.trim()}
              material="tinted"
              className="shrink-0 bg-[#18181B] text-white"
            >
              {addingTag ? 'Adding...' : 'Add'}
            </GlassButton>
          </form>

          {expenseTypes.length === 0 ? (
            <p className="text-xs text-[#71717A] py-4 text-center border-t border-[#E4E4E7]">
              No expense types yet. Add one above.
            </p>
          ) : (
            <ul className="divide-y divide-[#E4E4E7] border-t border-[#E4E4E7]">
              {expenseTypes.map((type) => (
                <li
                  key={type.id}
                  className="group py-3 px-2 -mx-2 rounded-2xl hover:bg-[#FAFAFA] transition-colors"
                >
                  {editingTypeId === type.id ? (
                    <div className="flex items-center gap-2">
                      <LedgerInput
                        aria-label="Edit expense type name"
                        size="sm"
                        value={editTypeName}
                        onValueChange={setEditTypeName}
                        className="w-auto min-w-0 flex-1"
                      />
                      <GlassButton
                        type="button"
                        disabled={savingEdit || !editTypeName.trim()}
                        onClick={() => handleSaveTypeEdit(type.id)}
                        aria-label="Save type"
                        size="sm"
                        material="tinted"
                        className="w-8 !px-0 bg-[#18181B] text-white"
                        icon={<Check />}
                      />
                      <GlassButton
                        type="button"
                        onClick={() => setEditingTypeId(null)}
                        aria-label="Cancel editing"
                        size="sm"
                        material="tinted"
                        className="w-8 !px-0"
                        icon={<X />}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-xs font-medium text-[#18181B] truncate">
                        {type.tagName}
                      </span>
                      <GlassButtonGroup aria-label={`Actions for ${type.tagName}`} size="sm" material="tinted" className="shrink-0">
                        <GlassButtonGroupItem
                          type="button"
                          aria-label={`Edit ${type.tagName}`}
                          onClick={() => {
                            setEditingTypeId(type.id);
                            setEditTypeName(type.tagName);
                          }}
                          className="px-0"
                        >
                          <Pencil />
                        </GlassButtonGroupItem>
                        <GlassButtonGroupItem
                          type="button"
                          aria-label={`Delete ${type.tagName}`}
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget({
                              kind: 'type',
                              id: type.id,
                              label: type.tagName,
                            });
                          }}
                          className="px-0"
                        >
                          <Trash2 />
                        </GlassButtonGroupItem>
                      </GlassButtonGroup>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Panel 3: People */}
        <section
          className="animate-fade-in-up bg-white border border-[#E4E4E7] rounded-3xl p-4 sm:p-6 flex min-w-0 flex-col gap-5"
          style={{ animationDelay: '160ms' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <User className="w-[18px] h-[18px] text-[#71717A]" />
              <h2 className="text-sm font-semibold text-[#18181B]">People</h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-xs font-medium text-[#71717A] tabular-nums">
              {people.length}
            </span>
          </div>

          <form onSubmit={handleAddPerson} className="flex items-center gap-2">
            <LedgerInput
              aria-label="Contact name"
              size="md"
              value={personName}
              onValueChange={setPersonName}
              placeholder="e.g., Bob"
              required
              className="w-auto min-w-0 flex-1"
            />
            <GlassButton
              type="submit"
              disabled={addingPerson || !personName.trim()}
              material="tinted"
              className="shrink-0 bg-[#18181B] text-white"
            >
              {addingPerson ? 'Adding...' : 'Add'}
            </GlassButton>
          </form>

          {people.length === 0 ? (
            <p className="text-xs text-[#71717A] py-4 text-center border-t border-[#E4E4E7]">
              No contacts added yet. Add someone above.
            </p>
          ) : (
            <ul className="divide-y divide-[#E4E4E7] border-t border-[#E4E4E7]">
              {people.map((person) => (
                <li
                  key={person.id}
                  className="group py-3 px-2 -mx-2 rounded-2xl hover:bg-[#FAFAFA] transition-colors"
                >
                  {editingPersonId === person.id ? (
                    <div className="flex items-center gap-2">
                      <LedgerInput
                        aria-label="Edit contact name"
                        size="sm"
                        value={editPersonName}
                        onValueChange={setEditPersonName}
                        className="w-auto min-w-0 flex-1"
                      />
                      <GlassButton
                        type="button"
                        disabled={savingEdit || !editPersonName.trim()}
                        onClick={() => handleSavePersonEdit(person.id)}
                        aria-label="Save contact"
                        size="sm"
                        material="tinted"
                        className="w-8 !px-0 bg-[#18181B] text-white"
                        icon={<Check />}
                      />
                      <GlassButton
                        type="button"
                        onClick={() => setEditingPersonId(null)}
                        aria-label="Cancel editing"
                        size="sm"
                        material="tinted"
                        className="w-8 !px-0"
                        icon={<X />}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-[#FAFAFA] border border-[#E4E4E7] text-[#71717A] flex items-center justify-center text-[11px] font-semibold shrink-0">
                          {getInitials(person.person)}
                        </span>
                        <span className="text-sm text-[#18181B] truncate">{person.person}</span>
                      </div>
                      <GlassButtonGroup aria-label={`Actions for ${person.person}`} size="sm" material="tinted" className="shrink-0">
                        <GlassButtonGroupItem
                          type="button"
                          aria-label={`Edit ${person.person}`}
                          onClick={() => {
                            setEditingPersonId(person.id);
                            setEditPersonName(person.person);
                          }}
                          className="px-0"
                        >
                          <Pencil />
                        </GlassButtonGroupItem>
                        <GlassButtonGroupItem
                          type="button"
                          aria-label={`Delete ${person.person}`}
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget({
                              kind: 'person',
                              id: person.id,
                              label: person.person,
                            });
                          }}
                          className="px-0"
                        >
                          <Trash2 />
                        </GlassButtonGroupItem>
                      </GlassButtonGroup>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Record"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.label}" from your ledger?`
            : ''
        }
        isLoading={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
