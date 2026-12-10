import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    Calendar,
    Scissors,
    Sparkles,
    Users,
    Clock,
    Ban,
    User,
    LogOut,
    Menu,
    X,
    CalendarDays,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

export function Navbar() {
    const auth = useAuth();
    const usuario = auth?.user || auth?.usuario;
    const { esAdmin, esEmpleado, logout } = auth;
    const navigate = useNavigate();
    const [menuAbierto, setMenuAbierto] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard, visible: true },
        { to: '/citas', label: 'Citas', icon: Calendar, visible: true },
        {
            to: '/agenda',
            label: 'Agenda',
            icon: CalendarDays,
            visible: esAdmin || esEmpleado,
        },
        { to: '/servicios', label: 'Servicios', icon: Scissors, visible: true },
        {
            to: '/adicionales',
            label: 'Adicionales',
            icon: Sparkles,
            visible: esAdmin,
        },
        { to: '/empleados', label: 'Empleados', icon: Users, visible: esAdmin },
        { to: '/horarios', label: 'Horarios', icon: Clock, visible: esAdmin },
        {
            to: '/restricciones',
            label: 'Restricciones',
            icon: Ban,
            visible: esAdmin,
        },
    ].filter((item) => item.visible);

    const linkClass = ({ isActive }) =>
        `flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
            isActive
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-200 hover:bg-white/15 hover:text-white'
        }`;
    return (
        <header
            className="sticky top-0 z-40 w-full border-b border-slate-800 bg-cover bg-center text-white"
            style={{ backgroundImage: `url('${import.meta.env.BASE_URL}images/fondo-navbar.webp')` }}
        >
            {/* Capa oscura para garantizar legibilidad y contraste WCAG */}
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" />

            <div className="relative z-10 container mx-auto flex h-16 items-center justify-between px-4">
                {/* Logo */}
                <Link to="/dashboard" className="flex items-center gap-2 font-bold text-lg text-white">
                    <Calendar className="h-5 w-5 text-white" />
                    <span>Gestión Citas</span>
                </Link>

                {/* Navegación Desktop */}
                <nav className="hidden lg:flex items-center gap-1">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink key={item.to} to={item.to} className={linkClass}>
                                <Icon className="h-4 w-4" />
                                {item.label}
                            </NavLink>
                        );
                    })}
                </nav>

                {/* Usuario y Logout Desktop */}
                <div className="hidden lg:flex items-center gap-3">
                    <Link
                        to="/perfil"
                        className="flex items-center gap-2 text-sm text-slate-200 hover:text-white px-2.5 py-1.5 rounded-md hover:bg-white/15 transition-colors"
                    >
                        <User className="h-4 w-4" />
                        <span className="font-medium">{usuario?.nombre}</span>
                        <span className="text-xs bg-white/15 text-slate-100 px-2 py-0.5 rounded-full">
                            {usuario?.rol?.nombre || 'Usuario'}
                        </span>
                    </Link>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleLogout}
                        className="text-red-300 hover:text-white hover:bg-red-500/20"
                    >
                        <LogOut className="h-4 w-4 mr-1" />
                        Salir
                    </Button>
                </div>

                {/* Botón menú móvil */}
                <button
                    type="button"
                    className="lg:hidden p-2 rounded-md text-slate-200 hover:bg-white/15 hover:text-white"
                    onClick={() => setMenuAbierto(!menuAbierto)}
                    aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
                    aria-expanded={menuAbierto}
                >
                    {menuAbierto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>
            </div>
            {/* Menú desplegable móvil */}
            {menuAbierto && (
                <div className="relative z-10 lg:hidden border-t border-slate-800 bg-slate-950/95 px-4 py-3 space-y-1">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                className={linkClass}
                                onClick={() => setMenuAbierto(false)}
                            >
                                <Icon className="h-4 w-4" />
                                {item.label}
                            </NavLink>
                        );
                    })}
                    <div className="pt-3 mt-2 border-t border-slate-800 flex items-center justify-between">
                        <Link
                            to="/perfil"
                            onClick={() => setMenuAbierto(false)}
                            className="flex items-center gap-2 text-sm font-medium text-slate-200 hover:text-white"
                        >
                            <User className="h-4 w-4" />
                            {usuario?.nombre} ({usuario?.rol?.nombre})
                        </Link>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleLogout}
                            className="text-red-300 hover:text-white hover:bg-red-500/20"
                        >
                            <LogOut className="h-4 w-4 mr-1" />
                            Salir
                        </Button>
                    </div>
                </div>
            )}
        </header>
    );
}
