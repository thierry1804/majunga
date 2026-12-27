import { RotateCcw } from 'lucide-react';
import { PALETTE } from '../../layout/layout'

export const choice = (on: boolean) =>
  `min-h-11 flex-1 rounded-lg border px-2 text-sm font-semibold ${on ? 'border-ocean-600 bg-ocean-600 text-sand-50' : 'border-sand-300 bg-white text-ink'}`

/** Couleurs du site d'abord, puis couleur libre. */
export function ColourField({ label, value, onChange }: {
  label: string
  value?: string
  /** `dragging` : couleur libre en cours de choix, à annuler d'un seul coup. */
  onChange: (value?: string, dragging?: boolean) => void
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="field-label mb-1">{label}</p>
      <div className="flex flex-wrap items-center gap-1">
        {Object.entries(PALETTE).map(([name, hex]) => (
          <button
            key={hex}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={value?.toLowerCase() === hex}
            onClick={() => onChange(hex)}
            style={{ backgroundColor: hex }}
            className={`h-11 w-11 rounded-lg border ${value?.toLowerCase() === hex ? 'border-ocean-600 ring-2 ring-ocean-600 ring-offset-1' : 'border-sand-300'}`}
          />
        ))}
        <input
          type="color"
          aria-label={`${label} : autre couleur`}
          title="Autre couleur"
          value={value ?? '#ffffff'}
          onChange={(e) => onChange(e.target.value, true)}
          className="h-11 w-11 cursor-pointer rounded-lg border border-sand-300 bg-white p-1"
        />
      </div>
      <button type="button" disabled={!value} onClick={() => onChange(undefined)} className="min-h-11 text-sm font-medium text-ocean-700 underline disabled:text-ink-muted disabled:no-underline">
        <RotateCcw className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
        {value ? 'Revenir à la couleur d’origine' : 'Couleur d’origine'}
      </button>
    </div>
  )
}

/** Un choix parmi quelques paliers ; la valeur `undefined` est celle d'origine. */
export function Steps<T extends string>({ label, value, options, onChange }: { label: string; value?: T; options: [T | undefined, string][]; onChange: (value?: T) => void }) {
  return (
    <div role="group" aria-label={label}>
      <p className="field-label mb-1">{label}</p>
      <div className="flex flex-wrap gap-1">
        {options.map(([option, text]) => (
          <button key={text} type="button" aria-pressed={value === option} onClick={() => onChange(option)} className={choice(value === option)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

export const Warning = ({ children }: { children: string }) => (
  <p role="status" className="rounded-lg bg-terracotta-50 p-2 text-sm text-ink">
    {children}
  </p>
)
