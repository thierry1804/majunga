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
            <Button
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
            <Button variant="ghost" size="lg" fullWidth onClick={close}>
              Garder
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
