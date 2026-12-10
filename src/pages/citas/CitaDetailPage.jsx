import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, Calendar, Clock, User, Scissors, RefreshCw, XCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDate, formatFullName, formatTime } from '@/utils/formatters';
import { CitaStatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { DatePicker } from '@/components/common/DatePicker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón (sin asChild)
const btnGhost =
    'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-all hover:bg-white/80 hover:text-slate-900 active:scale-[0.98]';
const btnSecundario =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

// Calcula la hora de finalización sumando la duración en minutos a la nueva hora de inicio
function sumarMinutosAHora(horaInicio, minutosASumar) {
    if (!horaInicio || !minutosASumar) return '';
    const [horas, minutos] = horaInicio.split(':').map(Number);
    const totalMinutos = horas * 60 + minutos + Number(minutosASumar);
    const hFin = Math.floor(totalMinutos / 60) % 24;
    const mFin = totalMinutos % 60;
    return `${String(hFin).padStart(2, '0')}:${String(mFin).padStart(2, '0')}`;
}

export function CitaDetailPage() {
    // Obtiene el ID de la cita desde la URL y los permisos del usuario en sesión
    const { id } = useParams();
    const { token, esAdmin, esEmpleado, esCliente } = useAuth();

    // Estados principales de la cita, catálogo de estados y bloqueo de botones
    const [cita, setCita] = useState(null);
    const [estadosCita, setEstadosCita] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [nuevoEstadoId, setNuevoEstadoId] = useState('');
    const [procesando, setProcesando] = useState(false);

    // Estados para el modal de reprogramación (fecha y hora nueva)
    const [openReprogramar, setOpenReprogramar] = useState(false);
    const [fechaNueva, setFechaNueva] = useState('');
    const [horaNueva, setHoraNueva] = useState('');

    // Estados para el modal de cancelación (motivo obligatorio)
    const [openCancelar, setOpenCancelar] = useState(false);
    const [motivoCancelacion, setMotivoCancelacion] = useState('');

    // Vuelve a consultar la cita después de cambiar estado, reprogramar o cancelar
    const recargarCita = async () => {
        try {
            const response = await fetch(`${API_URL}/citas/${id}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const result = await response.json();
            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'Error al refrescar cita');
            }
            setCita(result.data);
            setNuevoEstadoId(String(result.data.estadoCitaId || ''));
        } catch (error) {
            toast.error(error.message);
        }
    };

    // Carga en paralelo los datos de la cita y el catálogo de estados disponibles
    useEffect(() => {
        let ignore = false;

        const cargarDetalle = async () => {
            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const [resCita, resEstados] = await Promise.all([
                    fetch(`${API_URL}/citas/${id}`, { headers }),
                    fetch(`${API_URL}/estados-cita`, { headers }),
                ]);

                const dataCita = await resCita.json();
                const dataEstados = await resEstados.json();

                if (!resCita.ok || dataCita.success === false) {
                    throw new Error(dataCita.message || 'No se encontró la cita');
                }

                if (!ignore) {
                    setCita(dataCita.data);
                    setNuevoEstadoId(String(dataCita.data.estadoCitaId || ''));
                    setEstadosCita(dataEstados.data || []);
                }
            } catch (error) {
                if (!ignore) toast.error(error.message);
            } finally {
                if (!ignore) setCargando(false);
            }
        };

        cargarDetalle();
        return () => {
            ignore = true;
        };
    }, [id, token]);
    // Envía el nuevo estado seleccionado (Confirmada, En Proceso, Completada, etc.)
    const handleActualizarEstado = async () => {
        if (!nuevoEstadoId || String(nuevoEstadoId) === String(cita.estadoCitaId)) return;
        setProcesando(true);
        try {
            const response = await fetch(`${API_URL}/citas/${id}/estado`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({ estadoCitaId: Number(nuevoEstadoId) }),
            });

            const result = await response.json();
            if (!response.ok || result.success === false) {
                const detalle = result.validationErrors?.[0]?.message || result.message;
                throw new Error(detalle || 'No se pudo cambiar el estado');
            }

            toast.success('Estado de la cita actualizado');
            await recargarCita();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setProcesando(false);
        }
    };

    // Actualiza la fecha y horario de la cita manteniendo sus servicios y costos actuales
    const handleReprogramar = async (e) => {
        e.preventDefault();
        if (!fechaNueva || !horaNueva) {
            toast.error('Selecciona la nueva fecha y hora de inicio');
            return;
        }
        setProcesando(true);
        try {
            const duracion = Number(cita.duracionMinutos || cita.servicio?.duracionMinutos || 30);
            const horaFinNueva = sumarMinutosAHora(horaNueva, duracion);
            const adicionalIdsActuales = (cita.adicionales || []).map((ad) =>
                Number(ad.servicioAdicionalId || ad.servicioAdicional?.id || ad.id)
            );

            const payload = {
                clienteId: Number(cita.clienteId),
                empleadoId: Number(cita.empleadoId),
                servicioId: Number(cita.servicioId),
                fecha: fechaNueva,
                horaInicio: horaNueva,
                horaFin: horaFinNueva,
                duracionMinutos: duracion,
                precioServicio: Number(cita.precioServicio ?? cita.costoBase ?? 0),
                costoAdicionales: Number(cita.costoAdicionales ?? 0),
                costoTotal: Number(cita.costoTotal ?? 0),
                observaciones: cita.observaciones || null,
                adicionalIds: adicionalIdsActuales,
            };

            const response = await fetch(`${API_URL}/citas/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();
            if (!response.ok || result.success === false) {
                const detalle = result.validationErrors?.[0]?.message || result.message;
                throw new Error(detalle || 'No se pudo reprogramar la cita');
            }

            toast.success('Cita reprogramada correctamente');
            setOpenReprogramar(false);
            await recargarCita();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setProcesando(false);
        }
    };

    // Cancela la cita registrando el motivo ingresado por el usuario
    const handleCancelar = async (e) => {
        e.preventDefault();
        if (motivoCancelacion.trim().length < 5) {
            toast.error('El motivo de cancelación debe tener al menos 5 caracteres');
            return;
        }

        setProcesando(true);
        try {
            const response = await fetch(`${API_URL}/citas/${id}/cancelar`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({ motivoCancelacion: motivoCancelacion.trim() }),
            });

            const result = await response.json();
            if (!response.ok || result.success === false) {
                const detalle = result.validationErrors?.[0]?.message || result.message;
                throw new Error(detalle || 'No se pudo cancelar la cita');
            }

            toast.success('Cita cancelada correctamente');
            setOpenCancelar(false);
            await recargarCita();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setProcesando(false);
        }
    };
    // Muestra el spinner de carga o mensaje si la cita no existe
    if (cargando) return <LoadingSpinner mensaje="Cargando detalles de la cita..." />;
    if (!cita) {
        return (
            <div className="text-center py-12 space-y-4">
                <p className="text-slate-600">La cita solicitada no existe.</p>
                <Link to="/citas" className={btnSecundario}>
                    Volver a Citas
                </Link>
            </div>
        );
    }

    // Normaliza el nombre del estado para determinar si la cita ya cerró su ciclo
    const nombreEstadoActual = cita.estadoCita?.nombre || cita.estado || '';
    const estadoNormalizado = nombreEstadoActual.toUpperCase();
    const esFinalizadaOCancelada = ['COMPLETADA', 'CANCELADA', 'NO ASISTIO', 'NO_ASISTIO'].includes(
        estadoNormalizado
    );

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            {/* Barra superior: regreso al listado e insignia de estado */}
            <div className="flex items-center justify-between">
                <Link to="/citas" className={btnGhost}>
                    <ArrowLeft className="h-4 w-4 shrink-0" />
                    <span>Volver a Citas</span>
                </Link>
                <CitaStatusBadge estado={nombreEstadoActual} />
            </div>

            <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-xl flex items-center justify-between gap-4">
                        <span>
                            Cita #{cita.id} — {cita.servicio?.nombre}
                        </span>
                        <span className="text-2xl font-bold text-slate-900 whitespace-nowrap">
                            {formatCurrency(cita.costoTotal)}
                        </span>
                    </CardTitle>
                </CardHeader>

                <CardContent className="space-y-6">
                    {/* Cuadrícula de datos clave: fecha, horario, cliente y especialista */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <Calendar className="h-5 w-5 text-slate-700 shrink-0" />
                            <div>
                                <p className="text-xs text-slate-500">Fecha</p>
                                <p className="font-semibold text-slate-900">{formatDate(cita.fecha)}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <Clock className="h-5 w-5 text-slate-700 shrink-0" />
                            <div>
                                <p className="text-xs text-slate-500">Horario</p>
                                <p className="font-semibold text-slate-900">
                                    {formatTime(cita.horaInicio)} - {formatTime(cita.horaFin)}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <User className="h-5 w-5 text-slate-700 shrink-0" />
                            <div>
                                <p className="text-xs text-slate-500">Cliente</p>
                                <p className="font-semibold text-slate-900">{formatFullName(cita.cliente)}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <Scissors className="h-5 w-5 text-slate-700 shrink-0" />
                            <div>
                                <p className="text-xs text-slate-500">Especialista</p>
                                <p className="font-semibold text-slate-900">
                                    {formatFullName(cita.empleado?.usuario)}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Desglose financiero del servicio base y adicionales */}
                    <div className="border-t pt-4 space-y-2 text-sm">
                        <h3 className="font-semibold text-slate-900">Desglose de Servicios</h3>
                        <div className="flex justify-between py-1">
                            <span>{cita.servicio?.nombre} (Servicio base)</span>
                            <span className="font-medium">
                                {formatCurrency(cita.precioServicio ?? cita.costoBase)}
                            </span>
                        </div>

                        {cita.adicionales && cita.adicionales.length > 0 && (
                            <div className="space-y-1 pl-3 border-l-2 border-slate-200">
                                {cita.adicionales.map((ad) => (
                                    <div key={ad.id} className="flex justify-between text-slate-600">
                                        <span>+ {ad.servicioAdicional?.nombre || ad.nombre}</span>
                                        <span>{formatCurrency(ad.precioAplicado ?? ad.precio)}</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="flex justify-between pt-2 border-t font-bold text-base text-slate-900">
                            <span>Total a pagar</span>
                            <span>{formatCurrency(cita.costoTotal)}</span>
                        </div>
                    </div>

                    {/* Notas opcionales y motivo de cancelación si existen */}
                    {(cita.observaciones || cita.notas) && (
                        <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-sm">
                            <span className="font-semibold">Observaciones: </span>
                            {cita.observaciones || cita.notas}
                        </div>
                    )}

                    {cita.motivoCancelacion && (
                        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
                            <span className="font-semibold">Motivo de cancelación: </span>
                            {cita.motivoCancelacion}
                        </div>
                    )}
                    {/* Controles de acción disponibles solo si la cita sigue activa */}
                    {!esFinalizadaOCancelada && (
                        <div className="pt-4 border-t flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                            {/* Cambio de estado exclusivo para Administrador y Empleado */}
                            {(esAdmin || esEmpleado) && estadosCita.length > 0 && (
                                <div className="flex items-center gap-2">
                                    <Select value={nuevoEstadoId} onValueChange={setNuevoEstadoId}>
                                        <SelectTrigger className="w-48 bg-white">
                                            <SelectValue placeholder="Estado">
                                                {estadosCita.find((est) => String(est.id) === String(nuevoEstadoId))?.nombre ||
                                                    'Selecciona estado'}
                                            </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent>
                                            {estadosCita.map((est) => (
                                                <SelectItem key={est.id} value={String(est.id)}>
                                                    {est.nombre}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Button
                                        onClick={handleActualizarEstado}
                                        disabled={procesando || String(nuevoEstadoId) === String(cita.estadoCitaId)}
                                        className="cursor-pointer"
                                    >
                                        Cambiar Estado
                                    </Button>
                                </div>
                            )}

                            {/* Botones de reprogramar y cancelar (Admin, Empleado o Cliente) */}
                            {(esAdmin || esEmpleado || esCliente) && (
                                <div className="flex items-center gap-2.5 ml-auto">
                                    <Button
                                        variant="outline"
                                        onClick={() => {
                                            setFechaNueva(String(cita.fecha).split('T')[0]);
                                            setHoraNueva(formatTime(cita.horaInicio));
                                            setOpenReprogramar(true);
                                        }}
                                        className="cursor-pointer"
                                    >
                                        <RefreshCw className="h-4 w-4 mr-2" />
                                        Reprogramar
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        onClick={() => setOpenCancelar(true)}
                                        className="cursor-pointer"
                                    >
                                        <XCircle className="h-4 w-4 mr-2" />
                                        Cancelar Cita
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Modal para seleccionar nueva fecha (DatePicker en español) y hora */}
            <Dialog open={openReprogramar} onOpenChange={setOpenReprogramar}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Reprogramar Cita #{cita.id}</DialogTitle>
                        <DialogDescription>
                            Elige la nueva fecha y hora de inicio para tu reserva.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleReprogramar} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="fechaNueva">Nueva Fecha *</Label>
                            <DatePicker
                                id="fechaNueva"
                                value={fechaNueva}
                                onChange={setFechaNueva}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="horaNueva">Nueva Hora de Inicio *</Label>
                            <Input
                                id="horaNueva"
                                type="time"
                                value={horaNueva}
                                onChange={(e) => setHoraNueva(e.target.value)}
                                required
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setOpenReprogramar(false)}
                                className="cursor-pointer"
                            >
                                Cerrar
                            </Button>
                            <Button type="submit" disabled={procesando} className="cursor-pointer">
                                {procesando ? 'Guardando...' : 'Confirmar Cambio'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal para ingresar el motivo de cancelación */}
            <Dialog open={openCancelar} onOpenChange={setOpenCancelar}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Cancelar Cita #{cita.id}</DialogTitle>
                        <DialogDescription>
                            Indica el motivo por el cual deseas cancelar esta cita (mínimo 5 caracteres).
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCancelar} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="motivo">Motivo de cancelación *</Label>
                            <Textarea
                                id="motivo"
                                rows={3}
                                placeholder="Ej. Contratiempo personal..."
                                value={motivoCancelacion}
                                onChange={(e) => setMotivoCancelacion(e.target.value)}
                                required
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setOpenCancelar(false)}
                                className="cursor-pointer"
                            >
                                Volver
                            </Button>
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={procesando}
                                className="cursor-pointer"
                            >
                                {procesando ? 'Cancelando...' : 'Confirmar Cancelación'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
