const roles = [
  ['ROLE_USER', 'Utilisateur'],
  ['ROLE_EDITOR', 'Éditeur'],
  ['ROLE_ADMIN', 'Admin'],
]

/** Rôle le plus élevé : l'API renvoie aussi ROLE_USER à tout le monde. */
export const roleOf = (list: string[] = []) =>
  list.includes('ROLE_ADMIN') ? 'ROLE_ADMIN' : list.includes('ROLE_EDITOR') ? 'ROLE_EDITOR' : 'ROLE_USER'

export const roleName = (list?: string[]) => roles.find(([value]) => value === roleOf(list))![1]

export const RoleOptions = () => (
  <>
    {roles.map(([value, label]) => (
      <option key={value} value={value}>
        {label}
      </option>
    ))}
  </>
)
