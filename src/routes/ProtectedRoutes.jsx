import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

export function ProtectedRoute({ rolesPermitidos }) {
    const { autenticado, usuario } = useAuth();

    if (!autenticado) {
        return <Navigate to="/login" replace />;
    }

    if (rolesPermitidos && rolesPermitidos.length > 0) {
        const rolId = Number(usuario?.rolId);
        if (!rolesPermitidos.includes(rolId)) {
            return <Navigate to="/citas" replace />;
        }
    }

    return <Outlet />;
}
