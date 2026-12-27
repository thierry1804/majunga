import { Values } from './content'

/** Un long texte ne doit pas disparaître : panneau fermé par erreur, session expirée, page rechargée. */
const key = (name: string) => `mb.draft.${name}`

export function readDraft(name: string): Values {
  try {
    return JSON.parse(localStorage.getItem(key(name)) ?? '{}') as Values
  } catch {
    return {}
  }
}

export function writeDraft(name: string, values: Values) {
  try {
    if (Object.keys(values).length) localStorage.setItem(key(name), JSON.stringify(values))
    else localStorage.removeItem(key(name))
  } catch {
    /* stockage plein ou interdit : pas de brouillon */
  }
}
