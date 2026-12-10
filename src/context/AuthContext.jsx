import { useEffect, useState } from 'react';
import { AuthContext } from './auth-context';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

function normalizarRol(usuario) {
    const raw = usuario?.rol?.nombre || usuario?.rol || '';
    return String(raw)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .trim();
}

export function AuthProvider({ children }) {
    const [token, setToken] = useState(() => localStorage.getItem('token') || null);
    const [user, setUser] = useState(() => {
        try {
            const saved = localStorage.getItem('user');
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    });
    const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')));

    useEffect(() => {
        let ignore = false;

        const verificarSesion = async () => {
            if (!token) {
                if (!ignore) setLoading(false);
                return;
            }

            try {
                const response = await fetch(`${API_URL}/usuarios/perfil`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const result = await response.json();

                if (!response.ok || result.success === false) {
                    throw new Error('Sesión expirada');
                }

                if (!ignore) {
                    setUser(result.data);
                    localStorage.setItem('user', JSON.stringify(result.data));
                }
            } catch {
                if (!ignore) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setToken(null);
                    setUser(null);
                }
            } finally {
                if (!ignore) setLoading(false);
            }
        };

        verificarSesion();
        return () => {
            ignore = true;
        };
    }, [token]);

    const login = async (correo, password) => {
        const resLogin = await fetch(`${API_URL}/usuarios/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ correo, password }),
        });

        const dataLogin = await resLogin.json();
        if (!resLogin.ok || dataLogin.success === false) {
            const detalle = dataLogin.validationErrors?.[0]?.message || dataLogin.message;
            throw new Error(detalle || 'Credenciales incorrectas');
        }

        const nuevoToken = dataLogin.data?.token;
        if (!nuevoToken) {
            throw new Error('El servidor no devolvió un token válido');
        }

        const resPerfil = await fetch(`${API_URL}/usuarios/perfil`, {
            headers: { Authorization: `Bearer ${nuevoToken}` },
        });
        const dataPerfil = await resPerfil.json();

        if (!resPerfil.ok || dataPerfil.success === false) {
            throw new Error('No se pudo obtener el perfil del usuario');
        }

        localStorage.setItem('token', nuevoToken);
        localStorage.setItem('user', JSON.stringify(dataPerfil.data));
        setToken(nuevoToken);
        setUser(dataPerfil.data);
        return dataPerfil.data;
    };

    const updateSessionUser = (datosActualizados) => {
        setUser((prev) => {
            const combinado = { ...prev, ...datosActualizados };
            localStorage.setItem('user', JSON.stringify(combinado));
            return combinado;
        });
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
    };

    const rolNormalizado = normalizarRol(user);
    const esAdmin = rolNormalizado === 'ADMINISTRADOR';
    const esEmpleado = rolNormalizado === 'EMPLEADO';
    const esCliente = rolNormalizado === 'CLIENTE';

    return (
        <AuthContext.Provider
            value={{
                user,
                usuario: user,
                token,
                loading,
                isAuthenticated: Boolean(token && user),
                rolNormalizado,
                esAdmin,
                esEmpleado,
                esCliente,
                login,
                logout,
                updateSessionUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
