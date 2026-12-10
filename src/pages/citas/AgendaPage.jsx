import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Calendar, Clock, Eye, Plus, User, Scissors } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDate, formatFullName, formatTime } from '@/utils/formatters';
import { CitaStatusBadge } from '@/components/common/CitaStatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { DatePicker } from '@/components/common/DatePicker';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón
const btnPrimario =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-slate-800 hover:shadow active:scale-[0.98]';
const btnSecundarioSm =
    'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

// Devuelve la fecha actual local en formato YYYY-MM-DD para el estado inicial
function obtenerFechaHoyISO() {
    const hoy = new Date();
    const y = hoy.getFullYear();
    const m = String(hoy.getMonth() + 1).padStart(2, '0');
    const d = String(hoy.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function AgendaPage() {
    // Extrae datos del usuario, token y roles activos
    const { user, token, esAdmin, esEmpleado } = useAuth();

    // Estados para la fecha seleccionada, listado de citas del día y control de carga
    const [fecha, setFecha] = useState(obtenerFechaHoyISO());
    const [citas, setCitas] = useState([]);
    const [cargando, setCargando] = useState(true);

    // Consulta las citas del empleado o generales y filtra por la fecha seleccionada
    useEffect(() => {
        let ignore = false;

        const cargarAgenda = async () => {
            if (!user || !fecha) return;
            setCargando(true);

            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const endpoint =
                    esEmpleado && user.empleado?.id
                        ? `/citas/empleado/${user.empleado.id}`
                        : '/citas';

                const response = await fetch(`${API_URL}${endpoint}`, { headers });
                const result = await response.json();

                if (!response.ok || result.success === false) {
                    throw new Error(result.message || 'Error al cargar la agenda del día');
                }

                let lista = Array.isArray(result.data) ? result.data : result.data?.citas || [];

                // Si es empleado pero no tiene el objeto empleado en sesión, filtra por usuarioId
                if (esEmpleado && !user.empleado?.id) {
                    lista = lista.filter((c) => c.empleado?.usuarioId === user.id);
                }

                // Filtra por la fecha exacta y ordena cronológicamente por hora de inicio
                const delDia = lista
                    .filter((c) => String(c.fecha || '').split('T')[0] === fecha)
                    .sort((a, b) =>
                        String(formatTime(a.horaInicio)).localeCompare(String(formatTime(b.horaInicio)))
                    );

                if (!ignore) {
                    setCitas(delDia);
                }
            } catch (error) {
                if (!ignore) toast.error(error.message);
            } finally {
                if (!ignore) setCargando(false);
            }
        };

        cargarAgenda();
        return () => {
            ignore = true;
        };
    }, [fecha, user, token, esEmpleado]);

    return (
        <div className="space-y-6">
            {/* Encabezado, selector de fecha con DatePicker y botón de creación */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Agenda Diaria</h1>
                    <p className="text-sm text-slate-500">
                        Visualización cronológica de citas para el {formatDate(fecha)}
                    </p>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                    <div className="space-y-1">
                        <Label htmlFor="fechaAgenda" className="text-xs text-slate-600">
                            Seleccionar fecha
                        </Label>
                        <DatePicker
                            id="fechaAgenda"
                            value={fecha}
                            onChange={setFecha}
                            className="w-44"
                        />
                    </div>

                    {(esAdmin || esEmpleado) && (
                        <Link to="/citas/nueva" className={btnPrimario}>
                            <Plus className="h-4 w-4 shrink-0" />
                            <span>Nueva Cita</span>
                        </Link>
                    )}
                </div>
            </div>

            {/* Listado cronológico de citas del día o mensaje vacío */}
            {cargando ? (
                <LoadingSpinner mensaje="Consultando agenda del día..." />
            ) : citas.length === 0 ? (
                <Card className="border-slate-200 shadow-sm">
                    <CardContent className="py-12 text-center space-y-2 text-slate-500">
                        <Calendar className="h-8 w-8 mx-auto text-slate-300" />
                        <p className="font-medium">No hay citas programadas para esta fecha.</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-3">
                    {citas.map((cita) => (
                        <Card
                            key={cita.id}
                            className="border-slate-200 shadow-sm hover:border-slate-300 transition-colors"
                        >
                            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex items-start sm:items-center gap-4">
                                    <div className="px-3 py-2 rounded-lg bg-slate-900 text-white text-center min-w-24 shrink-0">
                                        <div className="text-sm font-bold">{formatTime(cita.horaInicio)}</div>
                                        <div className="text-[11px] text-slate-300">
                                            a {formatTime(cita.horaFin)}
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-semibold text-base text-slate-900">
                                                {cita.servicio?.nombre}
                                            </span>
                                            <CitaStatusBadge
                                                estado={cita.estadoCita?.nombre || cita.estado}
                                            />
                                        </div>

                                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                                            <span className="flex items-center gap-1">
                                                <User className="h-3.5 w-3.5 text-slate-400" />
                                                Cliente: <strong>{formatFullName(cita.cliente)}</strong>
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Scissors className="h-3.5 w-3.5 text-slate-400" />
                                                Especialista: <strong>{formatFullName(cita.empleado?.usuario)}</strong>
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Clock className="h-3.5 w-3.5 text-slate-400" />
                                                Total: <strong>{formatCurrency(cita.costoTotal)}</strong>
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <Link to={`/citas/${cita.id}`} className={btnSecundarioSm}>
                                    <Eye className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                                    <span>Ver Cita</span>
                                </Link>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
