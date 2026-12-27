import type { MouseEvent } from 'react'

/**
 * Page affichée dans l'admin : les liens qui feraient la quitter sont retenus, ainsi que les boutons
 * de compte (`data-account`) — se déconnecter ici couperait la session de l'éditeur.
 */
export function keepHere(e: MouseEvent) {
  const element = (e.target as HTMLElement).closest('a, [data-account]')
  if (!element) return
  if (element.hasAttribute('data-account')) {
    e.preventDefault()
    e.stopPropagation()
  } else if (!element.getAttribute('href')?.startsWith('#')) {
    e.preventDefault()
  }
}
