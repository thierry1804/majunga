import { Trash2, Undo2 } from 'lucide-react';
import Sheet from './Sheet'
import Button from '../../ui/Button'

/** Confirmation d'une suppression définitive, à la place de window.confirm. */
export default function ConfirmDelete({
  title,
  message,
  onConfirm,
  onClose,
}: {
  title: string
  message: string
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Sheet title={title} onClose={onClose}>
      {(close) => (
        <div className="space-y-4">
          <p className="text-ink">{message}</p>
          <div className="flex flex-col gap-2">
            <Button leftIcon={<Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
              variant="secondary"
              size="lg"
              fullWidth
              onClick={() => {
                onConfirm()
                close()
              }}
            >
              Supprimer définitivement
            </Button>
            <Button leftIcon={<Undo2 className="h-4 w-4 shrink-0" aria-hidden="true" />} variant="ghost" size="lg" fullWidth onClick={close}>
              Garder
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
