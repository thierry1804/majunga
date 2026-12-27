import { Draft } from './content'

/** Un long texte ne doit pas disparaître : panneau fermé par erreur, session expirée, page rechargée. */
const key = (name: string) => `mb.draft.${name}`

export function readDraft(name: string): Draft {
  try {
    return JSON.parse(localStorage.getItem(key(name)) ?? '{}') as Draft
  } catch {
    return {}
  }
}

export function writeDraft(name: string, draft: Draft) {
  try {
    if (Object.keys(draft).length) localStorage.setItem(key(name), JSON.stringify(draft))
    else localStorage.removeItem(key(name))
  } catch {
    /* stockage plein ou interdit : pas de brouillon */
  }
}
