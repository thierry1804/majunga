import { Save } from 'lucide-react';
import { FormEvent, useState } from 'react'
import { ApiUser, updateUser } from '../../api/madabookingApi'
import { useAuth } from '../../contexts/AuthContext'
import Button from '../ui/Button'
import Sheet from './ui/Sheet'
import { useToast } from './ui/Toast'
import { RoleOptions, roleOf } from './roles'

export default function UserSheet({ user, onSaved, onClose }: { user: ApiUser; onSaved: () => void; onClose: () => void }) {
  const toast = useToast()
  // Sur son propre compte, on ne peut pas se retirer les droits
  const isSelf = useAuth().profile?.email === user.email
  const [email, setEmail] = useState(user.email)
  const [role, setRole] = useState(roleOf(user.roles))
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async (e: FormEvent, close: () => void) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await updateUser(String(user.id), { email, role, password })
      toast({ message: 'Utilisateur enregistré' })
      onSaved()
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Non enregistré. Réessayez.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet title="Modifier l'utilisateur" onClose={onClose}>
      {(close) => (
        <form onSubmit={(e) => save(e, close)} className="space-y-4">
          {error && (
            <p role="alert" className="rounded-lg bg-terracotta-50 p-3 text-sm text-ink">
              {error}
            </p>
          )}
          <label className="field-label">
            E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="admin-field mt-1" autoComplete="off" required />
          </label>
          {isSelf && email !== user.email && (
            <p className="text-sm text-ink-muted">C'est votre compte : vous devrez vous reconnecter avec la nouvelle adresse.</p>
          )}
          <label className="field-label">
            Rôle
            <select value={role} onChange={(e) => setRole(e.target.value)} className="admin-field mt-1" disabled={isSelf}>
              <RoleOptions />
            </select>
          </label>
          <label className="field-label">
            Nouveau mot de passe
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="admin-field mt-1" autoComplete="new-password" />
          </label>
          <p className="text-sm text-ink-muted">Laissez vide pour garder le mot de passe actuel.</p>
          <Button leftIcon={<Save className="h-4 w-4 shrink-0" aria-hidden="true" />} type="submit" size="lg" fullWidth isLoading={saving}>
            Enregistrer
          </Button>
        </form>
      )}
    </Sheet>
  )
}
