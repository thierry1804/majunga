/**
 * Envois de statut, partagés par tous les écrans de l'admin : ils survivent au changement d'écran.
 * L'écran change tout de suite ; un refus ne revient en arrière que s'il concerne le dernier choix,
 * et revient à ce que le serveur a réellement accepté.
 */
import type { BookingStatus } from './bookingData'

export function createStatusSync(send: (id: string, status: BookingStatus) => Promise<unknown>) {
  const queue = new Map<string, Promise<unknown>>()
  const latest = new Map<string, { status: BookingStatus; version: number }>()
  const accepted = new Map<string, BookingStatus>()
  const pending = new Map<string, number>()
  const listeners = new Set<(id: string, status: BookingStatus) => void>()
  let version = 0

  const show = (id: string, status: BookingStatus) => {
    latest.set(id, { status, version: ++version })
    listeners.forEach((listener) => listener(id, status))
    return version
  }

  return {
    change(id: string, from: BookingStatus, to: BookingStatus): Promise<void> {
      if (!pending.get(id)) accepted.set(id, from)
      pending.set(id, (pending.get(id) ?? 0) + 1)
      const mine = show(id, to)

      const sent = (queue.get(id) ?? Promise.resolve())
        .then(() => send(id, to))
        .then(
          () => {
            accepted.set(id, to)
            pending.set(id, pending.get(id)! - 1)
          },
          (error) => {
            pending.set(id, pending.get(id)! - 1)
            // Un choix plus récent existe : c'est lui qui décidera
            if (latest.get(id)?.version !== mine) return
            show(id, accepted.get(id)!)
            throw error
          },
        )
      queue.set(
        id,
        sent.catch(() => {}),
      )
      return sent
    },
    subscribe(listener: (id: string, status: BookingStatus) => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    /** À attendre avant de recharger la liste. */
    settled: () => Promise.all(queue.values()),
    /** Repère à prendre juste avant une lecture du serveur… */
    mark: () => version,
    /** …pour y reporter les choix faits pendant qu'elle était en route. */
    since<T extends { id: string; status: BookingStatus }>(mark: number, list: T[]): T[] {
      return list.map((item) => {
        const change = latest.get(item.id)
        return change && (change.version > mark || pending.get(item.id)) ? { ...item, status: change.status } : item
      })
    },
  }
}

/** Ignore un second appui trop rapproché : la carte suivante vient de glisser sous le doigt. */
export function createTapGuard(delay: number, now: () => number = Date.now) {
  let last = -Infinity
  return () => {
    if (now() - last < delay) return false
    last = now()
    return true
  }
}
