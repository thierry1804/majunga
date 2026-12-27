import { useEffect, useState } from 'react';
import { createUser, deleteUser, getUsers, ApiUser } from '../../api/madabookingApi';
import Button from '../ui/Button';
import ConfirmDelete from './ui/ConfirmDelete';
import { Empty, Loading, PageHeader } from './ui/Page';
import { Edit, Trash2, UserPlus } from 'lucide-react';
import UserSheet from './UserSheet';
import { RoleOptions, roleName } from './roles';

export default function UsersManagement() {
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('ROLE_USER');
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<ApiUser | null>(null);
  const [toEdit, setToEdit] = useState<ApiUser | null>(null);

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
        <label className="field-label !mb-0">
          E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="admin-field mt-1" autoComplete="off" required />
        </label>
        <label className="field-label !mb-0">
          Mot de passe
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="admin-field mt-1" autoComplete="new-password" required />
        </label>
        <label className="field-label !mb-0">
          Rôle
          <select value={role} onChange={(e) => setRole(e.target.value)} className="admin-field mt-1">
            <RoleOptions />
          </select>
        </label>
        <Button leftIcon={<UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />} type="submit" variant="primary" className="min-h-11" isLoading={creating}>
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
              <Button
                variant="outline"
                className="min-h-11"
                leftIcon={<Edit className="h-4 w-4" />}
                aria-label={`Modifier ${user.email}`}
                onClick={() => setToEdit(user)}
              >
                Modifier
              </Button>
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

      {toEdit && <UserSheet user={toEdit} onSaved={loadUsers} onClose={() => setToEdit(null)} />}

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
