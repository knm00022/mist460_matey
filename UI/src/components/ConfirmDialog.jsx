import { AlertDialog } from '@base-ui/react/alert-dialog'

/** A destructive-action confirmation built on Base UI's AlertDialog. */
export function ConfirmDialog({ trigger, triggerLabel, title, description, confirmLabel, onConfirm, busy }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger render={trigger}>{triggerLabel}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="dialog-backdrop" />
        <AlertDialog.Popup className="dialog">
          <AlertDialog.Title className="dialog-title">{title}</AlertDialog.Title>
          <AlertDialog.Description className="dialog-description">{description}</AlertDialog.Description>
          <div className="dialog-actions">
            <AlertDialog.Close className="btn btn-ghost">Keep it</AlertDialog.Close>
            <AlertDialog.Close className="btn btn-danger" onClick={onConfirm} disabled={busy}>
              {confirmLabel}
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
