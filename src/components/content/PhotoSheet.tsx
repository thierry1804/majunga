import { ChangeEvent, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { FIELDS, photoProblem } from '../../content/content'
import { currentValues, isCustomised, resetField, saveField } from '../../content/contentStore'
import { preparePhoto } from '../../content/preparePhoto'
import { deleteImage, uploadImage } from '../../api/madabookingApi'
import { useSiteImages } from '../../hooks/useSiteImages'
import Button from '../ui/Button'
import Sheet from '../admin/ui/Sheet'
import { useToast } from '../admin/ui/Toast'

/** Nettoyage d'un fichier devenu inutile : sans conséquence si le serveur refuse. */
const discard = (file?: string) => file && deleteImage(file).catch((err) => console.warn('Photo non supprimée:', err))

export default function PhotoSheet({ name, onClose }: { name: string; onClose: () => void }) {
  const field = FIELDS[name]
  const toast = useToast()
  const { images } = useSiteImages()
  const shown = images[field.photo!]
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async (action: () => Promise<void>, close: () => void, done: string) => {
    setError('')
    setBusy(true)
    try {
      await action()
      toast({ message: done })
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Non enregistré. Réessayez.')
    } finally {
      setBusy(false)
    }
  }

  const replace = async (e: ChangeEvent<HTMLInputElement>, close: () => void) => {
    const input = e.target
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const problem = photoProblem(file)
    if (problem) return setError(problem)

    await run(
      async () => {
        const previous = currentValues(name)['*']
        const { filename } = await uploadImage(await preparePhoto(file))
        try {
          await saveField(name, { '*': filename })
        } catch (err) {
          await discard(filename)
          throw err
        }
        await discard(previous)
      },
      close,
      'Photo en ligne sur le site',
    )
  }

  const reset = async () => {
    const previous = currentValues(name)['*']
    await resetField(name)
    await discard(previous)
  }

  return (
    <Sheet title={field.label} onClose={onClose}>
      {(close) => (
        <div className="space-y-4">
          {error && (
            <p role="alert" className="rounded-lg bg-terracotta-50 p-3 text-sm text-ink">
              {error}
            </p>
          )}
          <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-sand-300 bg-sand-100">
            {shown ? (
              <img src={shown} alt="Photo actuelle" className="h-full w-full object-cover" />
            ) : (
              <p className="px-4 text-center text-sm text-ink-muted">Pas de photo : le site affiche son illustration.</p>
            )}
          </div>
          {field.help && <p className="text-sm text-ink-muted">{field.help}</p>}
          <label
            className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-ocean-600 px-4 font-medium text-sand-50 focus-within:ring-2 focus-within:ring-ocean-500 focus-within:ring-offset-2 ${
              busy ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
            {busy ? 'Envoi en cours…' : shown ? 'Remplacer' : 'Choisir une photo'}
            <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => replace(e, close)} />
          </label>
          {isCustomised(name) && (
            <Button
              variant="ghost"
              size="lg"
              fullWidth
              type="button"
              disabled={busy}
              onClick={() => run(reset, close, 'Photo d’origine remise')}
            >
              Remettre la photo d’origine
            </Button>
          )}
        </div>
      )}
    </Sheet>
  )
}
