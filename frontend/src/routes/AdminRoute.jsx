import RoleRoute from './RoleRoute';

export default function AdminRoute({ children }) {
  return <RoleRoute allowedRoles={['ADMIN']}>{children}</RoleRoute>;
}
