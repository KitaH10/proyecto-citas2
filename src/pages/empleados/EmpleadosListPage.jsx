import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Plus, Pencil, Power, Search, Users } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatFullName } from '@/utils/formatters';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón (alineación horizontal garantizada sin asChild)
const btnPrimario =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-slate-800 hover:shadow active:scale-[0.98]';
const btnIcono =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

export function EmpleadosListPage() {
    // Extrae el token de sesión del usuario autenticado
    const { token } = useAuth();

    // Estados para listado de empleados, mapa de especialidades, buscador, carga y modal de confirmación
    const [empleados, setEmpleados] = useState([]);
    const [especialidadesMap, setEspecialidadesMap] = useState({});
    const [busqueda, setBusqueda] = useState('');
    const [cargando, setCargando] = useState(true);
    const [seleccionado, setSeleccionado] = useState(null);
    const [procesando, setProcesando] = useState(false);

    // Recarga el listado de empleados tras activar o desactivar uno
    const recargarEmpleados = async () => {
        try {
            const response = await fetch(`${API_URL}/empleados`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const result = await response.json();
            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'Error al cargar empleados');
            }
            setEmpleados(result.data || []);
        } catch (error) {
            toast.error(error.message);
        }
    };

    // Carga inicial en paralelo de empleados y catálogo de especialidades
    useEffect(() => {
        let ignore = false;

        const iniciarCarga = async () => {
            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const [resEmp, resEsp] = await Promise.all([
                    fetch(`${API_URL}/empleados`, { headers }),
                    fetch(`${API_URL}/especialidades`, { headers }),
                ]);

                const dataEmp = await resEmp.json();
                const dataEsp = await resEsp.json().catch(() => ({}));

                if (!resEmp.ok || dataEmp.success === false) {
                    throw new Error(dataEmp.message || 'Error al cargar empleados');
                }

                if (!ignore) {
                    setEmpleados(dataEmp.data || []);
                    const mapa = {};
                    (dataEsp.data || []).forEach((esp) => {
                        mapa[esp.id] = esp.nombre;
                    });
                    setEspecialidadesMap(mapa);
                }
            } catch (error) {
                if (!ignore) toast.error(error.message);
            } finally {
                if (!ignore) setCargando(false);
            }
        };

        iniciarCarga();
        return () => {
            ignore = true;
        };
    }, [token]);

    // Envía la petición PATCH para activar o desactivar al empleado seleccionado
    const handleConfirmarEstado = async () => {
        if (!seleccionado) return;
        setProcesando(true);

        try {
            const nuevoEstado = !seleccionado.activo;
            const response = await fetch(`${API_URL}/empleados/${seleccionado.id}/estado`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({ activo: nuevoEstado }),
            });

            const result = await response.json();
            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'No se pudo actualizar el estado del empleado');
            }

            toast.success(
                nuevoEstado ? 'Empleado activado correctamente' : 'Empleado desactivado correctamente'
            );
            setSeleccionado(null);
            await recargarEmpleados();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setProcesando(false);
        }
    };

    // Filtra los empleados en memoria por nombre completo o código de empleado
    const filtrados = empleados.filter((emp) => {
        const nombreCompleto = formatFullName(emp.usuario).toLowerCase();
        const codigo = (emp.codigoEmpleado || '').toLowerCase();
        const q = busqueda.toLowerCase();
        return nombreCompleto.includes(q) || codigo.includes(q);
    });
    if (cargando) return <LoadingSpinner mensaje="Cargando equipo de empleados..." />;

    return (
        <div className="space-y-6">
            {/* Encabezado y botón para registrar un nuevo empleado */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Empleados</h1>
                    <p className="text-sm text-slate-500">
                        Especialistas registrados y asignación de servicios
                    </p>
                </div>

                <Link to="/empleados/nuevo" className={btnPrimario}>
                    <Plus className="h-4 w-4 shrink-0" />
                    <span>Nuevo Empleado</span>
                </Link>
            </div>

            {/* Barra de búsqueda */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                    placeholder="Buscar por nombre o código (EMP-...)..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="pl-9 bg-white shadow-2xs"
                />
            </div>

            {/* Tabla principal con el listado de empleados */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50/80">
                        <TableRow>
                            <TableHead>Código</TableHead>
                            <TableHead>Empleado</TableHead>
                            <TableHead>Especialidad</TableHead>
                            <TableHead>Servicios</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filtrados.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                                    <div className="flex flex-col items-center gap-2">
                                        <Users className="h-6 w-6 text-slate-300" />
                                        <span>No hay empleados registrados.</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtrados.map((emp) => (
                                <TableRow key={emp.id} className="hover:bg-slate-50/60 transition-colors">
                                    <TableCell className="font-mono text-xs font-semibold text-slate-700">
                                        {emp.codigoEmpleado}
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-medium text-slate-900">
                                            {formatFullName(emp.usuario)}
                                        </div>
                                        <div className="text-xs text-slate-500">{emp.usuario?.correo}</div>
                                    </TableCell>
                                    <TableCell className="text-slate-700">
                                        {emp.especialidad?.nombre ||
                                            especialidadesMap[emp.especialidadId] ||
                                            `ID #${emp.especialidadId}`}
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-xs bg-slate-100 px-2.5 py-1 rounded-full font-medium text-slate-700">
                                            {emp.servicios?.length || 0} asignados
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge activo={emp.activo} />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="inline-flex items-center justify-end gap-2">
                                            <Link
                                                to={`/empleados/${emp.id}/editar`}
                                                title="Editar"
                                                className={btnIcono}
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Link>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => setSeleccionado(emp)}
                                                title={emp.activo ? 'Desactivar' : 'Activar'}
                                                className={`h-8 w-8 bg-white cursor-pointer ${
                                                    emp.activo ? 'text-red-600' : 'text-emerald-600'
                                                }`}
                                            >
                                                <Power className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Modal de confirmación para activar o desactivar empleado */}
            <ConfirmDialog
                open={Boolean(seleccionado)}
                onOpenChange={(open) => !open && setSeleccionado(null)}
                title={seleccionado?.activo ? 'Desactivar Empleado' : 'Activar Empleado'}
                description={`¿Deseas ${
                    seleccionado?.activo ? 'desactivar' : 'activar'
                } al empleado "${formatFullName(seleccionado?.usuario)}"?`}
                confirmText={seleccionado?.activo ? 'Desactivar' : 'Activar'}
                variant={seleccionado?.activo ? 'destructive' : 'default'}
                loading={procesando}
                onConfirm={handleConfirmarEstado}
            />
        </div>
    );
}
