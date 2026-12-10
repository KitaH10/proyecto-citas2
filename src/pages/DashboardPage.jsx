import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
    Calendar,
    Clock,
    Scissors,
    Plus,
    CalendarDays,
    CheckCircle2,
    AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDate, formatFullName, formatTime } from '@/utils/formatters';
import { CitaStatusBadge } from '@/components/common/CitaStatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón
const btnBannerBlanco =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900 shadow-sm transition-all hover:bg-slate-100 active:scale-[0.98]';
const btnBannerGlass =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-xs transition-all hover:bg-white/20 active:scale-[0.98]';
const btnGhostSm =
    'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 transition-all hover:bg-slate-100 hover:text-slate-900 active:scale-[0.98]';
const btnSecundarioSm =
    'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

// Obtiene el nombre normalizado del estado ya sea que venga en cita.estadoCita.nombre o cita.estado
function obtenerEstadoNormalizado(cita) {
    return String(cita.estadoCita?.nombre || cita.estado || '')
        .trim()
        .toUpperCase()
        .replace(/\s+/g, '_');
}

export function DashboardPage() {
    // Extrae datos del usuario (compatible con user o usuario), token y roles activos
    const auth = useAuth();
    const usuario = auth?.user || auth?.usuario;
    const { token, esAdmin, esEmpleado, esCliente } = auth;

    // Estados para listado de citas, contadores de catálogos y estado de carga
    const [citas, setCitas] = useState([]);
    const [resumenCatalogos, setResumenCatalogos] = useState({
        servicios: 0,
        empleados: 0,
    });
    const [cargando, setCargando] = useState(true);

    // Carga las citas según el rol y los totales activos si es administrador
    useEffect(() => {
        let ignore = false;

        const cargarDatosDashboard = async () => {
            if (!usuario) return;
            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                let endpointCitas = '/citas';

                if (esCliente) {
                    endpointCitas = `/citas/cliente/${usuario.id}`;
                } else if (esEmpleado && usuario.empleado?.id) {
                    endpointCitas = `/citas/empleado/${usuario.empleado.id}`;
                }

                const peticiones = [fetch(`${API_URL}${endpointCitas}`, { headers })];
                if (esAdmin) {
                    peticiones.push(fetch(`${API_URL}/servicios`, { headers }));
                    peticiones.push(fetch(`${API_URL}/empleados`, { headers }));
                }

                const [resCitas, resSrv, resEmp] = await Promise.all(peticiones);
                const dataCitas = await resCitas.json();

                let listaCitas = dataCitas.data || [];
                if (esEmpleado && !usuario.empleado?.id) {
                    listaCitas = listaCitas.filter((c) => c.empleado?.usuarioId === usuario.id);
                }

                let totalServicios = 0;
                let totalEmpleados = 0;

                if (esAdmin && resSrv && resEmp) {
                    const dataSrv = await resSrv.json().catch(() => ({}));
                    const dataEmp = await resEmp.json().catch(() => ({}));
                    totalServicios = (dataSrv.data || []).filter((s) => s.activo).length;
                    totalEmpleados = (dataEmp.data || []).filter((e) => e.activo).length;
                }

                if (!ignore) {
                    setCitas(listaCitas);
                    setResumenCatalogos({
                        servicios: totalServicios,
                        empleados: totalEmpleados,
                    });
                }
            } catch (error) {
                if (!ignore) toast.error(error.message || 'Error al cargar el panel principal');
            } finally {
                if (!ignore) setCargando(false);
            }
        };

        cargarDatosDashboard();
        return () => {
            ignore = true;
        };
    }, [usuario, token, esAdmin, esEmpleado, esCliente]);
    if (cargando) return <LoadingSpinner mensaje="Cargando resumen..." />;

    // Cálculo de indicadores clave usando el estado normalizado
    const pendientes = citas.filter((c) => obtenerEstadoNormalizado(c) === 'PENDIENTE').length;
    const confirmadas = citas.filter((c) => obtenerEstadoNormalizado(c) === 'CONFIRMADA').length;
    const completadas = citas.filter((c) => obtenerEstadoNormalizado(c) === 'COMPLETADA').length;

    // Filtra las próximas 5 citas activas
    const proximasCitas = [...citas]
        .filter((c) => ['PENDIENTE', 'CONFIRMADA', 'EN_PROCESO'].includes(obtenerEstadoNormalizado(c)))
        .slice(0, 5);

    return (
        <div className="space-y-6">
            {/* Encabezado de bienvenida con imagen de fondo compatible con GitHub Pages */}
            <div
                className="relative overflow-hidden rounded-xl bg-cover bg-center text-white shadow-md"
                style={{ backgroundImage: `url('${import.meta.env.BASE_URL}images/fondo-dashboard.webp')` }}
            >
                <div className="absolute inset-0 bg-linear-to-r from-slate-950/85 via-slate-900/75 to-slate-900/50" />

                <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            ¡Hola, {usuario?.nombre || 'Bienvenido'}!
                        </h1>
                        <p className="text-sm text-slate-200 mt-0.5">
                            {esAdmin && 'Panel general de administración del sistema de citas'}
                            {esEmpleado && 'Resumen de tus citas y agenda de atención'}
                            {esCliente && 'Gestiona tus reservas y descubre nuestros servicios'}
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                        {(esAdmin || esCliente) && (
                            <Link to="/citas/nueva" className={btnBannerBlanco}>
                                <Plus className="h-4 w-4 shrink-0" />
                                <span>Agendar Cita</span>
                            </Link>
                        )}
                        {(esAdmin || esEmpleado) && (
                            <Link to="/agenda" className={btnBannerGlass}>
                                <CalendarDays className="h-4 w-4 shrink-0" />
                                <span>Ver Agenda Diaria</span>
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            {/* Tarjetas de métricas principales */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-slate-500">
                            {esCliente ? 'Mis Citas Totales' : 'Total de Citas'}
                        </CardTitle>
                        <Calendar className="h-4 w-4 text-slate-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900">{citas.length}</div>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-slate-500">Pendientes</CardTitle>
                        <AlertCircle className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-amber-600">{pendientes}</div>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-slate-500">Confirmadas</CardTitle>
                        <Clock className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-600">{confirmadas}</div>
                    </CardContent>
                </Card>

                {esAdmin ? (
                    <Card className="border-slate-200 shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-slate-500">
                                Servicios / Equipo Activo
                            </CardTitle>
                            <Scissors className="h-4 w-4 text-slate-400" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-slate-900">
                                {resumenCatalogos.servicios}{' '}
                                <span className="text-sm font-normal text-slate-500">serv.</span> /{' '}
                                {resumenCatalogos.empleados}{' '}
                                <span className="text-sm font-normal text-slate-500">emp.</span>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <Card className="border-slate-200 shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-slate-500">Completadas</CardTitle>
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-emerald-600">{completadas}</div>
                        </CardContent>
                    </Card>
                )}
            </div>
            {/* Listado resumido de próximas citas activas */}
            <Card className="border-slate-200 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg font-bold text-slate-900">
                        Próximas Citas Activas
                    </CardTitle>
                    <Link to="/citas" className={btnGhostSm}>
                        Ver todas
                    </Link>
                </CardHeader>
                <CardContent>
                    {proximasCitas.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-sm">
                            No tienes citas próximas pendientes o confirmadas.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {proximasCitas.map((cita) => (
                                <div
                                    key={cita.id}
                                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-semibold text-sm text-slate-900">
                                                {cita.servicio?.nombre}
                                            </span>
                                            <CitaStatusBadge
                                                estado={cita.estadoCita?.nombre || cita.estado}
                                            />
                                        </div>
                                        <p className="text-xs text-slate-500">
                                            {formatDate(cita.fecha)} • {formatTime(cita.horaInicio)} -{' '}
                                            {formatTime(cita.horaFin)} • Especialista:{' '}
                                            <strong className="text-slate-700">
                                                {formatFullName(cita.empleado?.usuario)}
                                            </strong>
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span className="text-sm font-semibold text-slate-900">
                                            {formatCurrency(cita.costoTotal)}
                                        </span>
                                        <Link to={`/citas/${cita.id}`} className={btnSecundarioSm}>
                                            Ver
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
