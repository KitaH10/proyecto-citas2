import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Plus, Pencil, Power } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatDate, formatFullName, formatTime } from '@/utils/formatters';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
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

// Clases estéticas unificadas para enlaces con apariencia de botón (sin asChild)
const btnPrimario =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-slate-800 hover:shadow active:scale-[0.98]';
const btnIcono =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

export function RestriccionesListPage() {
    // Extrae el token de sesión del usuario
    const { token } = useAuth();

    // Estados para listado de restricciones, carga y modal de confirmación
    const [restricciones, setRestricciones] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [seleccionado, setSeleccionado] = useState(null);
    const [procesando, setProcesando] = useState(false);

    // Vuelve a consultar las restricciones tras activar o desactivar una
    const recargarRestricciones = async () => {
        try {
            const response = await fetch(`${API_URL}/restricciones-horario`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const result = await response.json();
            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'Error al cargar restricciones');
            }
            setRestricciones(result.data || []);
        } catch (error) {
            toast.error(error.message);
        }
    };

    // Carga inicial de restricciones de horario
    useEffect(() => {
        let ignore = false;

        const iniciarCarga = async () => {
            try {
                const response = await fetch(`${API_URL}/restricciones-horario`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                const result = await response.json();

                if (!response.ok || result.success === false) {
                    throw new Error(result.message || 'Error al cargar restricciones de horario');
                }

                if (!ignore) {
                    setRestricciones(result.data || []);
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

    // Envía la petición PATCH para activar o desactivar la restricción seleccionada
    const handleConfirmarEstado = async () => {
        if (!seleccionado) return;
        setProcesando(true);

        try {
            const nuevoEstado = !seleccionado.activo;
            const response = await fetch(
                `${API_URL}/restricciones-horario/${seleccionado.id}/estado`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify({ activo: nuevoEstado }),
                }
            );

            const result = await response.json();
            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'No se pudo cambiar el estado');
            }

            toast.success(
                nuevoEstado
                    ? 'Restricción activada correctamente'
                    : 'Restricción desactivada correctamente'
            );
            setSeleccionado(null);
            await recargarRestricciones();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setProcesando(false);
        }
    };
    if (cargando) return <LoadingSpinner mensaje="Cargando restricciones de horario..." />;

    return (
        <div className="space-y-6">
            {/* Encabezado y botón para crear nueva restricción */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Restricciones de Horario
                    </h1>
                    <p className="text-sm text-slate-500">
                        Bloqueos por feriados, capacitaciones o ausencias de empleados
                    </p>
                </div>

                <Link to="/restricciones/nueva" className={btnPrimario}>
                    <Plus className="h-4 w-4 shrink-0" />
                    <span>Nueva Restricción</span>
                </Link>
            </div>

            {/* Tabla principal de restricciones */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50/80">
                        <TableRow>
                            <TableHead>Fecha</TableHead>
                            <TableHead>Tipo</TableHead>
                            <TableHead>Aplica a</TableHead>
                            <TableHead>Horario</TableHead>
                            <TableHead>Motivo</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {restricciones.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                                    No hay restricciones de horario registradas.
                                </TableCell>
                            </TableRow>
                        ) : (
                            restricciones.map((item) => (
                                <TableRow key={item.id} className="hover:bg-slate-50/60 transition-colors">
                                    <TableCell className="font-medium text-slate-900">
                                        {formatDate(item.fecha)}
                                    </TableCell>
                                    <TableCell className="text-slate-700">
                                        {item.tipoRestriccion?.nombre || `Tipo #${item.tipoRestriccionId}`}
                                    </TableCell>
                                    <TableCell>
                                        {item.empleado ? (
                                            <span className="text-slate-800">
                                                {formatFullName(item.empleado.usuario)}
                                            </span>
                                        ) : (
                                            <span className="text-slate-500 italic">Todo el establecimiento</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-slate-700">
                                        {item.todoElDia
                                            ? 'Todo el día'
                                            : `${formatTime(item.horaInicio)} - ${formatTime(item.horaFin)}`}
                                    </TableCell>
                                    <TableCell className="max-w-xs truncate text-slate-600">
                                        {item.motivo}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge activo={item.activo} />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="inline-flex items-center justify-end gap-2">
                                            <Link
                                                to={`/restricciones/${item.id}/editar`}
                                                title="Editar"
                                                className={btnIcono}
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Link>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => setSeleccionado(item)}
                                                title={item.activo ? 'Desactivar' : 'Activar'}
                                                className={`h-8 w-8 bg-white cursor-pointer ${
                                                    item.activo ? 'text-red-600' : 'text-emerald-600'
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

            {/* Modal de confirmación para activar o desactivar restricción */}
            <ConfirmDialog
                open={Boolean(seleccionado)}
                onOpenChange={(open) => !open && setSeleccionado(null)}
                title={seleccionado?.activo ? 'Desactivar Restricción' : 'Activar Restricción'}
                description={`¿Deseas ${
                    seleccionado?.activo ? 'desactivar' : 'activar'
                } la restricción del ${formatDate(seleccionado?.fecha)}?`}
                confirmText={seleccionado?.activo ? 'Desactivar' : 'Activar'}
                variant={seleccionado?.activo ? 'destructive' : 'default'}
                loading={procesando}
                onConfirm={handleConfirmarEstado}
            />
        </div>
    );
}
