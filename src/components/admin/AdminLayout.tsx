import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bus, Calendar, ChevronRight, Home, LogOut, LayoutTemplate, MapPin, Menu, PenLine, Settings, Sun, Users } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import Sheet from './ui/Sheet'
import { ToastProvider, useToast } from './ui/Toast'

/** Les trois premiers sont dans la barre du bas sur téléphone, le reste sous « Plus ». */
const daily = [
  { name: "Aujourd'hui", href: '/admin', icon: Sun },
  { name: 'Réservations', href: '/admin/bookings', icon: Calendar },
  { name: 'Navettes', href: '/admin/shuttles', icon: Bus },
]
const others = [
  { name: 'Circuits', href: '/admin/tours', icon: MapPin, adminOnly: false },
  { name: 'Modifier le site', href: '/admin/contenu', icon: PenLine, adminOnly: false },
  { name: 'Composer l’accueil', href: '/admin/accueil', icon: LayoutTemplate, adminOnly: false },
  { name: 'Utilisateurs', href: '/admin/users', icon: Users, adminOnly: true },
  { name: 'Paramètres', href: '/admin/settings', icon: Settings, adminOnly: true },
]

const roleNames: Record<string, string> = { admin: 'Admin', editor: 'Éditeur', user: 'Utilisateur' }

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <Shell>{children}</Shell>
    </ToastProvider>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  const { profile, signOut, isAdmin } = useAuth()
  const { pathname } = useLocation()
  const toast = useToast()
  const [more, setMore] = useState(false)
  const secondary = others.filter((item) => !item.adminOnly || isAdmin())
  const inMore = secondary.some((item) => item.href === pathname)

  const handleSignOut = async () => {
    const { error } = await signOut()
    if (error) {
      toast({ tone: 'error', message: 'Déconnexion impossible. Réessayez.' })
      return
    }
    window.location.href = '/'
  }

  const account = (
    <>
      <p className="truncate text-sm font-medium text-ink">{profile?.email}</p>
      <p className="text-xs text-ink-muted">{roleNames[profile?.role ?? ''] ?? ''}</p>
    </>
  )

  const rowClass = (active: boolean) =>
    `flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium ${
      active ? 'bg-ocean-50 text-ocean-700' : 'text-ink-muted hover:bg-sand-100'
    }`

  const links = (items: typeof daily, onNavigate?: () => void) =>
    items.map(({ name, href, icon: Icon }) => (
      <Link
        key={href}
        to={href}
        onClick={onNavigate}
        aria-current={pathname === href ? 'page' : undefined}
        className={rowClass(pathname === href)}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
        <span className="flex-1">{name}</span>
        {onNavigate && <ChevronRight className="h-4 w-4" aria-hidden="true" />}
      </Link>
    ))

  const exits = (
    <>
      <Link to="/" className={rowClass(false)}>
        <Home className="h-5 w-5" aria-hidden="true" /> Retour au site
      </Link>
      <button type="button" onClick={handleSignOut} className={rowClass(false)}>
        <LogOut className="h-5 w-5" aria-hidden="true" /> Déconnexion
      </button>
    </>
  )

  return (
    <div className="admin min-h-screen bg-sand-50">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-sand-200 lg:bg-white">
        <p className="px-5 py-5 text-lg font-bold text-ink">MadaBooking</p>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Navigation de l'admin">
          {links(daily)}
          {links(secondary)}
        </nav>
        <div className="space-y-1 border-t border-sand-200 p-3">
          {exits}
          <div className="px-3 pt-2">{account}</div>
        </div>
      </aside>

      <main className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-10 lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-sand-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Navigation de l'admin"
      >
        {daily.map(({ name, href, icon: Icon }) => (
          <Link
            key={href}
            to={href}
            aria-current={pathname === href ? 'page' : undefined}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${
              pathname === href ? 'text-ocean-700' : 'text-ink-muted'
            }`}
          >
            <Icon className="h-6 w-6" strokeWidth={pathname === href ? 2.5 : 2} aria-hidden="true" />
            {name}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => setMore(true)}
          aria-haspopup="dialog"
          className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${
            inMore ? 'text-ocean-700' : 'text-ink-muted'
          }`}
        >
          <Menu className="h-6 w-6" strokeWidth={inMore ? 2.5 : 2} aria-hidden="true" />
          Plus
        </button>
      </nav>

      {more && (
        <Sheet title="Plus" onClose={() => setMore(false)}>
          {(close) => (
            <div className="space-y-1">
              {links(secondary, close)}
              <div className="my-2 border-t border-sand-200" />
              {exits}
              <div className="px-3 pt-2">{account}</div>
            </div>
          )}
        </Sheet>
      )}
    </div>
  )
}
