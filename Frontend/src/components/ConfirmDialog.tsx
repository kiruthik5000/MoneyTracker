import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  isLoading?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Delete',
  isLoading = false,
  error = null,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <GlassDialog
      alert
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isLoading) onCancel();
      }}
    >
      <GlassDialogContent>
        <GlassDialogTitle>{title}</GlassDialogTitle>
        <GlassDialogDescription>{message}</GlassDialogDescription>
        {error && (
          <p role="alert" className="text-sm text-ink">
            {error}
          </p>
        )}
        <form onSubmit={(event) => {
          event.preventDefault();
          if (!isLoading) onConfirm();
        }}>
          <GlassDialogFooter>
            <GlassDialogClose disabled={isLoading}>Cancel</GlassDialogClose>
            <GlassDialogClose type="submit" variant="solid" className="bg-ink!" disabled={isLoading}>
              {isLoading ? 'Deleting...' : confirmLabel}
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  );
}
