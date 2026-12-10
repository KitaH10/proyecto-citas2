import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Pencil, Power, Clock, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatTime } from '@/utils/formatters';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

export function HorariosListPage() {
    // Extrae el token de sesión del usuario autenticado
    const { token } = useAuth();

    // Estados para listado de horarios, catálogo de días, carga y envío
    const [horarios, setHorarios] = useState([]);
    const [diasSemana, setDiasSemana] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    // Estados del formulario rápido (creación o edición en línea)
    const [editandoId, setEditandoId] = useState(null);
    const [form, setForm] = useState({
        diaSemanaId: '',
        horaInicio: '08:00',
        horaFin: '17:00',
    });

    // Estados para el modal de confirmación de activación/desactivación
    const [seleccionado, setSeleccionado] = useState(null);
    const [procesandoEstado, setProcesandoEstado] = useState(false);

    // Vuelve a consultar la tabla de horarios tras guardar o cambiar estado
    const recargarHorarios = async () => {
        try {
            const response = await fetch(`${API_URL}/horarios-atencion`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const result = await response.json();
            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'Error al cargar horarios');
            }
            setHorarios(result.data || []);
        } catch (error) {
            toast.error(error.message);
        }
    };

    // Carga inicial en paralelo de horarios configurados y días de la semana
    useEffect(() => {
        let ignore = false;

        const iniciarCarga = async () => {
            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const [resHor, resDias] = await Promise.all([
                    fetch(`${API_URL}/horarios-atencion`, { headers }),
                    fetch(`${API_URL}/dias-semana`, { headers }),
                ]);

                const dataHor = await resHor.json();
                const dataDias = await resDias.json();

                if (!resHor.ok || dataHor.success === false) {
                    throw new Error(dataHor.message || 'Error al cargar horarios de atención');
                }

                if (!ignore) {
                    setHorarios(dataHor.data || []);
                    setDiasSemana(dataDias.data || []);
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

    // Carga los datos de un horario existente en el formulario superior para editarlo
    const iniciarEdicion = (horario) => {
        setEditandoId(horario.id);
        setForm({
            diaSemanaId: String(horario.diaSemanaId),
            horaInicio: formatTime(horario.horaInicio),
            horaFin: formatTime(horario.horaFin),
        });
    };

    // Limpia el formulario y sale del modo edición
    const cancelarEdicion = () => {
        setEditandoId(null);
        setForm({ diaSemanaId: '', horaInicio: '08:00', horaFin: '17:00' });
    };

    // Crea o actualiza una franja horaria de atención en el backend
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.diaSemanaId) {
            toast.error('Selecciona un día de la semana');
            return;
        }

        setGuardando(true);
        try {
            const payload = {
                diaSemanaId: Number(form.diaSemanaId),
                horaInicio: form.horaInicio,
                horaFin: form.horaFin,
            };

            const url = editandoId
                ? `${API_URL}/horarios-atencion/${editandoId}`
                : `${API_URL}/horarios-atencion`;
            const method = editandoId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();
            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'Error al guardar el horario');
            }

            toast.success(
                editandoId
                    ? 'Horario de atención actualizado correctamente'
                    : 'Horario de atención creado correctamente'
            );
            cancelarEdicion();
            await recargarHorarios();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setGuardando(false);
        }
    };

    // Activa o desactiva el horario seleccionado mediante PATCH
    const handleConfirmarEstado = async () => {
        if (!seleccionado) return;
        setProcesandoEstado(true);

        try {
            const nuevoEstado = !seleccionado.activo;
            const response = await fetch(
                `${API_URL}/horarios-atencion/${seleccionado.id}/estado`,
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
                nuevoEstado ? 'Horario activado correctamente' : 'Horario desactivado correctamente'
            );
            setSeleccionado(null);
            await recargarHorarios();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setProcesandoEstado(false);
        }
    };

    if (cargando) return <LoadingSpinner mensaje="Cargando horarios de atención..." />;

    // Ordena los horarios cronológicamente según el orden del día de la semana
    const horariosOrdenados = [...horarios].sort(
        (a, b) =>
            (a.diaSemana?.numeroOrden || a.diaSemanaId) -
            (b.diaSemana?.numeroOrden || b.diaSemanaId)
    );

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Horarios de Atención
                </h1>
                <p className="text-sm text-slate-500">
                    Configura las franjas horarias en las que el establecimiento atiende citas
                </p>
            </div>

            {/* Formulario rápido para crear o editar horarios */}
            <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2 text-slate-900">
                        <Clock className="h-4 w-4 shrink-0" />
                        <span>
                            {editandoId ? 'Editar Horario de Atención' : 'Agregar Horario de Atención'}
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <form
                        onSubmit={handleSubmit}
                        className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
                    >
                        {/* Selector de día de la semana (muestra nombre en lugar del ID numérico) */}
                        <div className="space-y-2">
                            <Label>Día de la semana *</Label>
                            <Select
                                value={form.diaSemanaId}
                                onValueChange={(val) => setForm({ ...form, diaSemanaId: val })}
                            >
                                <SelectTrigger className="w-full bg-white">
                                    <SelectValue placeholder="Seleccionar día">
                                        {diasSemana.find(
                                            (dia) => String(dia.id) === String(form.diaSemanaId)
                                        )?.nombre || 'Seleccionar día'}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {diasSemana.map((dia) => (
                                        <SelectItem key={dia.id} value={String(dia.id)}>
                                            {dia.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="horaInicio">Hora Inicio *</Label>
                            <Input
                                id="horaInicio"
                                type="time"
                                value={form.horaInicio}
                                onChange={(e) => setForm({ ...form, horaInicio: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="horaFin">Hora Fin *</Label>
                            <Input
                                id="horaFin"
                                type="time"
                                value={form.horaFin}
                                onChange={(e) => setForm({ ...form, horaFin: e.target.value })}
                                required
                            />
                        </div>

                        <div className="flex gap-2">
                            <Button
                                type="submit"
                                disabled={guardando}
                                className="flex-1 bg-slate-900 hover:bg-slate-800 cursor-pointer shadow-sm"
                            >
                                <Plus className="h-4 w-4 mr-1 shrink-0" />
                                {guardando ? 'Guardando...' : editandoId ? 'Actualizar' : 'Agregar'}
                            </Button>
                            {editandoId && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={cancelarEdicion}
                                    title="Cancelar"
                                    className="cursor-pointer bg-white"
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </form>
                </CardContent>
            </Card>

            {/* Tabla principal con los horarios configurados */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50/80">
                        <TableRow>
                            <TableHead>Día</TableHead>
                            <TableHead>Hora Inicio</TableHead>
                            <TableHead>Hora Fin</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {horariosOrdenados.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                                    No hay horarios de atención configurados.
                                </TableCell>
                            </TableRow>
                        ) : (
                            horariosOrdenados.map((item) => (
                                <TableRow key={item.id} className="hover:bg-slate-50/60 transition-colors">
                                    <TableCell className="font-medium text-slate-900">
                                        {item.diaSemana?.nombre || `Día #${item.diaSemanaId}`}
                                    </TableCell>
                                    <TableCell className="text-slate-700">{formatTime(item.horaInicio)}</TableCell>
                                    <TableCell className="text-slate-700">{formatTime(item.horaFin)}</TableCell>
                                    <TableCell>
                                        <StatusBadge activo={item.activo} />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="inline-flex items-center justify-end gap-2">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => iniciarEdicion(item)}
                                                title="Editar"
                                                className="h-8 w-8 bg-white cursor-pointer"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Button>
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

            {/* Modal de confirmación para activar o desactivar franja horaria */}
            <ConfirmDialog
                open={Boolean(seleccionado)}
                onOpenChange={(open) => !open && setSeleccionado(null)}
                title={seleccionado?.activo ? 'Desactivar Horario' : 'Activar Horario'}
                description={`¿Deseas ${
                    seleccionado?.activo ? 'desactivar' : 'activar'
                } el horario del ${seleccionado?.diaSemana?.nombre || 'día seleccionado'}?`}
                confirmText={seleccionado?.activo ? 'Desactivar' : 'Activar'}
                variant={seleccionado?.activo ? 'destructive' : 'default'}
                loading={procesandoEstado}
                onConfirm={handleConfirmarEstado}
            />
        </div>
    );
}

