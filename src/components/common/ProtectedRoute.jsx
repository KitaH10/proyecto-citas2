import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

export function ProtectedRoute({ children, rolesPermitidos }) {
    const { isAuthenticated, rolNormalizado, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <LoadingSpinner mensaje="Verificando sesión..." />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (rolesPermitidos && rolesPermitidos.length > 0) {
        if (!rolesPermitidos.includes(rolNormalizado)) {
            return <Navigate to="/unauthorized" replace />;
        }
    }

    return children;
}
