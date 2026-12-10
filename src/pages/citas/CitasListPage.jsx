import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Plus, Eye, Search, CalendarDays } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDate, formatFullName, formatTime } from '@/utils/formatters';
import { CitaStatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

// URL base de la API obtenida desde las variables de entorno de Vite
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón (evita errores de asChild)
const btnPrimario =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-slate-800 hover:shadow active:scale-[0.98]';
const btnSecundarioSm =
    'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

export function CitasListPage() {
    // Extrae datos de sesión y roles del usuario autenticado
    const { user, token, esEmpleado, esCliente } = useAuth();

    // Estados locales para almacenar citas, catálogo de estados, filtros y carga
    const [citas, setCitas] = useState([]);
    const [estadosCita, setEstadosCita] = useState([]);
    const [filtroEstado, setFiltroEstado] = useState('TODOS');
    const [busqueda, setBusqueda] = useState('');
    const [cargando, setCargando] = useState(true);

    // Efecto inicial: consulta las citas según el rol y los estados disponibles en paralelo
    useEffect(() => {
        let ignore = false;

        const cargarDatos = async () => {
            if (!user) return;
            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};

                // Determina el endpoint adecuado según si es cliente, empleado o administrador
                let endpointCitas = '/citas';
                if (esCliente) {
                    endpointCitas = `/citas/cliente/${user.id}`;
                } else if (esEmpleado && user.empleado?.id) {
                    endpointCitas = `/citas/empleado/${user.empleado.id}`;
                }

                // Ejecuta ambas peticiones simultáneamente para reducir el tiempo de espera
                const [resCitas, resEstados] = await Promise.all([
                    fetch(`${API_URL}${endpointCitas}`, { headers }),
                    fetch(`${API_URL}/estados-cita`, { headers }),
                ]);

                const dataCitas = await resCitas.json();
                const dataEstados = await resEstados.json();

                if (!resCitas.ok || dataCitas.success === false) {
                    throw new Error(dataCitas.message || 'Error al cargar las citas');
                }

                // Respaldo de filtrado si el usuario empleado no trae empleado.id en el objeto user
                let lista = dataCitas.data || [];
                if (esEmpleado && !user.empleado?.id) {
                    lista = lista.filter((c) => c.empleado?.usuarioId === user.id);
                }

                if (!ignore) {
                    setCitas(lista);
                    setEstadosCita(dataEstados.data || []);
                }
            } catch (error) {
                if (!ignore) toast.error(error.message);
            } finally {
                if (!ignore) setCargando(false);
            }
        };

        cargarDatos();
        return () => {
            ignore = true;
        };
    }, [user, token, esCliente, esEmpleado]);

    // Filtra las citas por estado seleccionado y término de búsqueda (cliente, especialista, servicio o ID)
    const citasFiltradas = citas.filter((cita) => {
        if (filtroEstado !== 'TODOS' && String(cita.estadoCitaId) !== String(filtroEstado)) {
            return false;
        }
        if (!busqueda.trim()) return true;

        const q = busqueda.toLowerCase();
        const cliente = formatFullName(cita.cliente).toLowerCase();
        const empleado = formatFullName(cita.empleado?.usuario).toLowerCase();
        const servicio = (cita.servicio?.nombre || '').toLowerCase();
        return (
            cliente.includes(q) ||
            empleado.includes(q) ||
            servicio.includes(q) ||
            String(cita.id).includes(q)
        );
    });
    // Muestra el indicador de carga mientras llegan los datos de la API
    if (cargando) return <LoadingSpinner mensaje="Cargando listado de citas..." />;

    return (
        <div className="space-y-6">
            {/* Encabezado principal y botón de acción para crear cita */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        {esCliente ? 'Mis Citas' : 'Gestión de Citas'}
                    </h1>
                    <p className="text-sm text-slate-500">
                        {esCliente
                            ? 'Historial y próximas reservas agendadas'
                            : 'Control de citas, estados y asignación de especialistas'}
                    </p>
                </div>

                {/* Enlace estilizado como botón primario */}
                <Link to="/citas/nueva" className={btnPrimario}>
                    <Plus className="h-4 w-4 shrink-0" />
                    <span>Agendar Cita</span>
                </Link>
            </div>

            {/* Controles de búsqueda por texto y selector de estado */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Buscar por servicio, cliente o especialista..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        className="pl-9 bg-white shadow-2xs"
                    />
                </div>

                <Select value={filtroEstado} onValueChange={setFiltroEstado}>
                    <SelectTrigger className="w-full sm:w-52 bg-white shadow-2xs">
                        <SelectValue placeholder="Filtrar estado">
                            {filtroEstado === 'TODOS'
                                ? 'Todos los estados'
                                : estadosCita.find((est) => String(est.id) === String(filtroEstado))?.nombre ||
                                'Filtrar estado'}
                        </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="TODOS">Todos los estados</SelectItem>
                        {estadosCita.map((est) => (
                            <SelectItem key={est.id} value={String(est.id)}>
                                {est.nombre}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

            </div>

            {/* Tabla responsiva con el listado de citas */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50/80">
                        <TableRow>
                            <TableHead className="w-16">#</TableHead>
                            <TableHead>Fecha y Hora</TableHead>
                            <TableHead>Servicio</TableHead>
                            {!esCliente && <TableHead>Cliente</TableHead>}
                            <TableHead>Especialista</TableHead>
                            <TableHead>Total</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {citasFiltradas.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={esCliente ? 7 : 8}
                                    className="text-center py-12 text-slate-500"
                                >
                                    <div className="flex flex-col items-center gap-2">
                                        <CalendarDays className="h-7 w-7 text-slate-300" />
                                        <span>No se encontraron citas con los filtros actuales.</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            citasFiltradas.map((cita) => (
                                <TableRow key={cita.id} className="hover:bg-slate-50/60 transition-colors">
                                    <TableCell className="font-mono text-xs text-slate-500">
                                        #{cita.id}
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-medium text-slate-900">
                                            {formatDate(cita.fecha)}
                                        </div>
                                        <div className="text-xs text-slate-500">
                                            {formatTime(cita.horaInicio)} - {formatTime(cita.horaFin)}
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-medium text-slate-800">
                                        {cita.servicio?.nombre}
                                    </TableCell>
                                    {!esCliente && (
                                        <TableCell className="text-slate-700">
                                            {formatFullName(cita.cliente)}
                                        </TableCell>
                                    )}
                                    <TableCell className="text-slate-700">
                                        {formatFullName(cita.empleado?.usuario)}
                                    </TableCell>
                                    <TableCell className="font-semibold text-slate-900">
                                        {formatCurrency(cita.costoTotal)}
                                    </TableCell>
                                    <TableCell>
                                        <CitaStatusBadge estado={cita.estadoCita?.nombre || cita.estado} />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {/* Botón estético para navegar al detalle de la cita */}
                                        <Link to={`/citas/${cita.id}`} className={btnSecundarioSm}>
                                            <Eye className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                                            <span>Detalle</span>
                                        </Link>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
