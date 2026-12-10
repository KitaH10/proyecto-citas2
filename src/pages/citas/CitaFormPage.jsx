import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, CalendarCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDuration, formatFullName } from '@/utils/formatters';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { DatePicker } from '@/components/common/DatePicker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón (evita errores de asChild)
const btnGhost =
    'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-all hover:bg-white/80 hover:text-slate-900 active:scale-[0.98]';
const btnSecundario =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

// Calcula la hora de finalización sumando la duración en minutos del servicio a la hora de inicio
function sumarMinutosAHora(horaInicio, minutosASumar) {
    if (!horaInicio || !minutosASumar) return '';
    const [horas, minutos] = horaInicio.split(':').map(Number);
    const totalMinutos = horas * 60 + minutos + Number(minutosASumar);
    const hFin = Math.floor(totalMinutos / 60) % 24;
    const mFin = totalMinutos % 60;
    return `${String(hFin).padStart(2, '0')}:${String(mFin).padStart(2, '0')}`;
}

export function CitaFormPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user, token, esAdmin, esEmpleado, esCliente } = useAuth();

    // Catálogos necesarios para construir el formulario de reserva
    const [servicios, setServicios] = useState([]);
    const [adicionales, setAdicionales] = useState([]);
    const [empleados, setEmpleados] = useState([]);
    const [clientes, setClientes] = useState([]);
    const [estadoInicialId, setEstadoInicialId] = useState(1);

    // Estados de carga, guardado y verificación de disponibilidad en tiempo real
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [verificandoDisp, setVerificandoDisp] = useState(false);
    const [disponibilidad, setDisponibilidad] = useState(null);

    // Estado principal del formulario (preselecciona cliente o servicio si vienen por URL/sesión)
    const [form, setForm] = useState({
        clienteId: esCliente && user?.id ? String(user.id) : '',
        servicioId: searchParams.get('servicioId') || '',
        empleadoId: esEmpleado && user?.empleado?.id ? String(user.empleado.id) : '',
        fecha: '',
        horaInicio: '09:00',
        observaciones: '',
        adicionalIds: [],
    });

    // Carga simultánea de servicios activos, adicionales, especialistas, estados y clientes
    useEffect(() => {
        let ignore = false;

        const cargarCatalogos = async () => {
            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const peticiones = [
                    fetch(`${API_URL}/servicios/activos`, { headers }),
                    fetch(`${API_URL}/servicios-adicionales/activos`, { headers }),
                    fetch(`${API_URL}/empleados/activos`, { headers }),
                    fetch(`${API_URL}/estados-cita`, { headers }),
                ];

                // Solo administradores o empleados necesitan listar clientes para seleccionarlos
                if (esAdmin || esEmpleado) {
                    peticiones.push(fetch(`${API_URL}/usuarios?rol=Cliente`, { headers }));
                }

                const [resSrv, resAdi, resEmp, resEst, resCli] = await Promise.all(peticiones);
                const dataSrv = await resSrv.json();
                const dataAdi = await resAdi.json();
                const dataEmp = await resEmp.json();
                const dataEst = await resEst.json();
                const dataCli = resCli ? await resCli.json() : { data: [] };

                const estados = dataEst.data || [];
                const pendiente = estados.find((e) => e.nombre.toLowerCase().includes('pendiente'));

                if (!ignore) {
                    setServicios(dataSrv.data || []);
                    setAdicionales(dataAdi.data || []);
                    setEmpleados(dataEmp.data || []);
                    setClientes(dataCli.data || []);
                    if (pendiente) setEstadoInicialId(pendiente.id);
                    else if (estados[0]) setEstadoInicialId(estados[0].id);
                }
            } catch (error) {
                if (!ignore) toast.error(error.message || 'Error al cargar datos para agendar');
            } finally {
                if (!ignore) setCargando(false);
            }
        };

        cargarCatalogos();
        return () => {
            ignore = true;
        };
    }, [token, esAdmin, esEmpleado]);
    // Servicio actualmente seleccionado y filtro de especialistas capacitados para realizarlo
    const servicioSeleccionado = servicios.find((s) => String(s.id) === String(form.servicioId));

    const empleadosDisponibles = empleados.filter((emp) => {
        if (!form.servicioId) return true;
        if (!emp.servicios || emp.servicios.length === 0) return true;
        return emp.servicios.some((s) => String(s.id) === String(form.servicioId));
    });

    // Cálculos automáticos de duración, hora fin y costos totales
    const duracionMinutos = Number(servicioSeleccionado?.duracionMinutos || 0);
    const horaFinCalculada = servicioSeleccionado
        ? sumarMinutosAHora(form.horaInicio, duracionMinutos)
        : '';

    const precioServicio = Number(servicioSeleccionado?.precioBase || 0);
    const costoAdicionales = adicionales
        .filter((ad) => form.adicionalIds.includes(Number(ad.id)))
        .reduce((acc, ad) => acc + Number(ad.precio || 0), 0);
    const costoTotal = precioServicio + costoAdicionales;

    // Agrega o quita un servicio adicional de la selección actual
    const toggleAdicional = (idAdicional) => {
        const numId = Number(idAdicional);
        setForm((prev) => ({
            ...prev,
            adicionalIds: prev.adicionalIds.includes(numId)
                ? prev.adicionalIds.filter((item) => item !== numId)
                : [...prev.adicionalIds, numId],
        }));
    };

    // Consulta al backend si el especialista está libre en la fecha y franja horaria elegida
    const handleVerificarDisponibilidad = async () => {
        if (!form.empleadoId || !form.servicioId || !form.fecha || !form.horaInicio || !horaFinCalculada) {
            toast.info('Selecciona servicio, especialista, fecha y hora de inicio primero');
            return;
        }

        setVerificandoDisp(true);
        setDisponibilidad(null);

        try {
            const response = await fetch(`${API_URL}/citas/disponibilidad`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    empleadoId: Number(form.empleadoId),
                    servicioId: Number(form.servicioId),
                    fecha: form.fecha,
                    horaInicio: form.horaInicio,
                    horaFin: horaFinCalculada,
                }),
            });

            const result = await response.json();
            if (!response.ok || result.success === false) {
                const detalle = result.validationErrors?.[0]?.message || result.message;
                setDisponibilidad({ disponible: false, mensaje: detalle || 'Horario no disponible' });
            } else {
                const esLibre = result.data?.disponible ?? true;
                setDisponibilidad({
                    disponible: esLibre,
                    mensaje:
                        result.data?.mensaje ||
                        (esLibre ? 'Horario disponible para reservar' : 'El especialista ya tiene una cita o restricción'),
                });
            }
        } catch (error) {
            toast.error(error.message);
        } finally {
            setVerificandoDisp(false);
        }
    };

    // Envía la nueva cita al servidor tras validar campos obligatorios y observaciones
    const handleSubmit = async (e) => {
        e.preventDefault();
        const clienteIdFinal = esCliente ? Number(user?.id) : Number(form.clienteId);

        if (!clienteIdFinal || !form.servicioId || !form.empleadoId || !form.fecha || !form.horaInicio) {
            toast.error('Completa todos los campos obligatorios');
            return;
        }

        const obsLimpia = form.observaciones.trim();
        if (obsLimpia.length > 0 && obsLimpia.length < 3) {
            toast.error('Las observaciones deben tener al menos 3 caracteres o quedar vacías');
            return;
        }

        setGuardando(true);
        try {
            const payload = {
                clienteId: clienteIdFinal,
                empleadoId: Number(form.empleadoId),
                servicioId: Number(form.servicioId),
                estadoCitaId: Number(estadoInicialId),
                creadoPorUsuarioId: Number(user.id),
                fecha: form.fecha,
                horaInicio: form.horaInicio,
                horaFin: horaFinCalculada,
                duracionMinutos,
                precioServicio,
                costoAdicionales,
                costoTotal,
                observaciones: obsLimpia ? obsLimpia : null,
                adicionalIds: form.adicionalIds,
            };

            const response = await fetch(`${API_URL}/citas`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();
            if (!response.ok || result.success === false) {
                const detalle = result.validationErrors?.[0]?.message || result.message;
                throw new Error(detalle || 'No se pudo agendar la cita');
            }

            toast.success('Cita agendada exitosamente');
            navigate('/citas');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setGuardando(false);
        }
    };
    if (cargando) return <LoadingSpinner mensaje="Cargando opciones para agendar..." />;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Botón superior para regresar al listado de citas */}
            <Link to="/citas" className={btnGhost}>
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Volver a Citas</span>
            </Link>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Columna izquierda: Formulario principal de reserva */}
                <Card className="lg:col-span-2 border-slate-200 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl">
                            <CalendarCheck className="h-5 w-5 text-slate-800" />
                            <span>Agendar Nueva Cita</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Selector de cliente (visible para Administrador y Empleado) */}
                            {(esAdmin || esEmpleado) && (
                                <div className="space-y-2">
                                    <Label>Cliente *</Label>
                                    <Select
                                        value={form.clienteId}
                                        onValueChange={(val) => setForm({ ...form, clienteId: val })}
                                    >
                                        <SelectTrigger className="w-full bg-white">
                                            <SelectValue placeholder="Selecciona un cliente">
                                                {(() => {
                                                    const cli = clientes.find(
                                                        (c) => String(c.id) === String(form.clienteId)
                                                    );
                                                    return cli
                                                        ? `${formatFullName(cli)} (${cli.correo})`
                                                        : 'Selecciona un cliente';
                                                })()}
                                            </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent>
                                            {clientes.map((cli) => (
                                                <SelectItem key={cli.id} value={String(cli.id)}>
                                                    {formatFullName(cli)} ({cli.correo})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            {/* Selector de servicio principal */}
                            <div className="space-y-2">
                                <Label>Servicio *</Label>
                                <Select
                                    value={form.servicioId}
                                    onValueChange={(val) => {
                                        setForm({ ...form, servicioId: val, empleadoId: '' });
                                        setDisponibilidad(null);
                                    }}
                                >
                                    <SelectTrigger className="w-full bg-white">
                                        <SelectValue placeholder="Selecciona un servicio">
                                            {(() => {
                                                const srv = servicios.find(
                                                    (s) => String(s.id) === String(form.servicioId)
                                                );
                                                return srv
                                                    ? `${srv.nombre} — ${formatCurrency(srv.precioBase)} (${formatDuration(srv.duracionMinutos)})`
                                                    : 'Selecciona un servicio';
                                            })()}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {servicios.map((srv) => (
                                            <SelectItem key={srv.id} value={String(srv.id)}>
                                                {srv.nombre} — {formatCurrency(srv.precioBase)} ({formatDuration(srv.duracionMinutos)})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Selector de especialista filtrado por el servicio elegido */}
                            <div className="space-y-2">
                                <Label>Especialista *</Label>
                                <Select
                                    value={form.empleadoId}
                                    onValueChange={(val) => {
                                        setForm({ ...form, empleadoId: val });
                                        setDisponibilidad(null);
                                    }}
                                >
                                    <SelectTrigger className="w-full bg-white">
                                        <SelectValue placeholder="Selecciona un especialista">
                                            {(() => {
                                                const emp = empleadosDisponibles.find(
                                                    (e) => String(e.id) === String(form.empleadoId)
                                                );
                                                return emp
                                                    ? `${formatFullName(emp.usuario)} (${emp.especialidad?.nombre || emp.codigoEmpleado})`
                                                    : 'Selecciona un especialista';
                                            })()}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {empleadosDisponibles.map((emp) => (
                                            <SelectItem key={emp.id} value={String(emp.id)}>
                                                {formatFullName(emp.usuario)} ({emp.especialidad?.nombre || emp.codigoEmpleado})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Fecha (DatePicker en español), hora de inicio y hora de fin estimada */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="fecha">Fecha *</Label>
                                    <DatePicker
                                        id="fecha"
                                        value={form.fecha}
                                        onChange={(nuevaFecha) => {
                                            setForm({ ...form, fecha: nuevaFecha });
                                            setDisponibilidad(null);
                                        }}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="horaInicio">Hora Inicio *</Label>
                                    <Input
                                        id="horaInicio"
                                        type="time"
                                        value={form.horaInicio}
                                        onChange={(e) => {
                                            setForm({ ...form, horaInicio: e.target.value });
                                            setDisponibilidad(null);
                                        }}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Hora Fin (Estimada)</Label>
                                    <Input value={horaFinCalculada || '--:--'} disabled className="bg-slate-50" />
                                </div>
                            </div>
                            {/* Botón e indicador de disponibilidad horaria */}
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleVerificarDisponibilidad}
                                    disabled={verificandoDisp}
                                    className="cursor-pointer"
                                >
                                    {verificandoDisp ? 'Verificando...' : 'Verificar disponibilidad'}
                                </Button>

                                {disponibilidad && (
                                    <div
                                        className={`flex items-center gap-1.5 text-sm font-medium ${
                                            disponibilidad.disponible ? 'text-emerald-600' : 'text-red-600'
                                        }`}
                                    >
                                        {disponibilidad.disponible ? (
                                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                                        ) : (
                                            <AlertCircle className="h-4 w-4 shrink-0" />
                                        )}
                                        <span>{disponibilidad.mensaje}</span>
                                    </div>
                                )}
                            </div>

                            {/* Lista de servicios adicionales opcionales */}
                            {adicionales.length > 0 && (
                                <div className="space-y-2 pt-2">
                                    <Label>Servicios Adicionales (Opcionales)</Label>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 border rounded-xl p-3 bg-slate-50/70">
                                        {adicionales.map((ad) => {
                                            const checked = form.adicionalIds.includes(Number(ad.id));
                                            return (
                                                <label
                                                    key={ad.id}
                                                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-white border border-slate-200 cursor-pointer hover:border-slate-300 hover:bg-slate-50 transition-colors"
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <Checkbox
                                                            checked={checked}
                                                            onCheckedChange={() => toggleAdicional(ad.id)}
                                                        />
                                                        <span className="text-sm font-medium text-slate-800 truncate">
                                                            {ad.nombre}
                                                        </span>
                                                    </div>
                                                    <span className="text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0">
                                                        +{formatCurrency(ad.precio)}
                                                    </span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Campo de observaciones opcionales */}
                            <div className="space-y-2">
                                <Label htmlFor="observaciones">Observaciones (Opcional)</Label>
                                <Textarea
                                    id="observaciones"
                                    rows={2}
                                    placeholder="Comentarios o indicaciones para la cita..."
                                    value={form.observaciones}
                                    onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
                                />
                            </div>

                            {/* Botones de acción finales */}
                            <div className="flex justify-end gap-3 pt-4">
                                <Link to="/citas" className={btnSecundario}>
                                    Cancelar
                                </Link>
                                <Button type="submit" disabled={guardando} className="cursor-pointer">
                                    {guardando ? 'Agendando...' : 'Confirmar Reserva'}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                {/* Columna derecha: Resumen de costos y duración en tiempo real */}
                <Card className="h-fit border-slate-200 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-base">Resumen de la Cita</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-slate-500">Servicio base:</span>
                            <span className="font-medium text-slate-900">{formatCurrency(precioServicio)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Adicionales ({form.adicionalIds.length}):</span>
                            <span className="font-medium text-slate-900">{formatCurrency(costoAdicionales)}</span>
                        </div>
                        <div className="border-t pt-3 flex justify-between text-base font-bold text-slate-900">
                            <span>Total estimado:</span>
                            <span>{formatCurrency(costoTotal)}</span>
                        </div>
                        {servicioSeleccionado && (
                            <p className="text-xs text-slate-500 pt-2">
                                Duración total: {formatDuration(duracionMinutos)}
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
