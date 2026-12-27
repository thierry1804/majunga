import { useEffect, useState } from 'react';
import { createUser, deleteUser, getUsers, promoteUser, ApiUser } from '../../api/madabookingApi';
import Button from '../ui/Button';
import ConfirmDelete from './ui/ConfirmDelete';
import { Empty, Loading, PageHeader } from './ui/Page';
import { Trash2 } from 'lucide-react';

const roleName = (roles: string[] = []) =>
  roles.includes('ROLE_ADMIN') ? 'Admin' : roles.includes('ROLE_EDITOR') ? 'Éditeur' : 'Utilisateur';

export default function UsersManagement() {
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('ROLE_USER');
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<ApiUser | null>(null);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setUsers(await getUsers());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      await createUser({ email, password, roles: [role] });
      setEmail('');
      setPassword('');
      setRole('ROLE_USER');
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de création');
    } finally {
      setCreating(false);
    }
  };

  const handlePromote = async (id: string, newRole: string) => {
    try {
      await promoteUser(id, newRole);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de promotion');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteUser(id);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de suppression');
    }
  };

  return (
    <div>
      <PageHeader title="Utilisateurs" />

      {error && (
        <p className="mb-4 rounded-lg bg-terracotta-50 p-3 text-sm text-ink" role="alert">
          {error}
        </p>
      )}

      <form onSubmit={handleCreate} className="mb-6 grid gap-3 rounded-xl border border-sand-200 bg-white p-4 md:grid-cols-4 md:items-end">
        <label className="field-label">
          E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="admin-field mt-1" autoComplete="off" required />
        </label>
        <label className="field-label">
          Mot de passe
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="admin-field mt-1" autoComplete="new-password" required />
        </label>
        <label className="field-label">
          Rôle
          <select value={role} onChange={(e) => setRole(e.target.value)} className="admin-field mt-1">
            <option value="ROLE_USER">Utilisateur</option>
            <option value="ROLE_EDITOR">Éditeur</option>
            <option value="ROLE_ADMIN">Admin</option>
          </select>
        </label>
        <Button type="submit" variant="primary" className="min-h-11" isLoading={creating}>
          Créer
        </Button>
      </form>

      {loading ? (
        <Loading />
      ) : users.length === 0 ? (
        <Empty>Aucun utilisateur à afficher.</Empty>
      ) : (
        <ul className="divide-y divide-sand-200 rounded-xl border border-sand-200 bg-white">
          {users.map((user) => (
            <li key={user.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
              <div className="min-w-0 basis-full sm:basis-0 sm:flex-1">
                <p className="break-all font-medium text-ink">{user.email}</p>
                <p className="text-sm text-ink-muted">{roleName(user.roles)}</p>
              </div>
              {!user.roles?.includes('ROLE_ADMIN') && (
                <Button variant="ghost" className="-ml-3 min-h-11 sm:ml-0" onClick={() => user.id && handlePromote(String(user.id), 'ROLE_ADMIN')}>
                  Passer admin
                </Button>
              )}
              <button
                type="button"
                className="admin-icon-button ml-auto text-terracotta-600 sm:ml-0"
                aria-label={`Supprimer ${user.email}`}
                onClick={() => setToDelete(user)}
              >
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {toDelete && (
        <ConfirmDelete
          title="Supprimer l'utilisateur"
          message={`${toDelete.email} ne pourra plus se connecter.`}
          onConfirm={() => handleDelete(String(toDelete.id))}
          onClose={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
