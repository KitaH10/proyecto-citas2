import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatFullName, formatTime } from '@/utils/formatters';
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

// Clases estéticas unificadas para enlaces con apariencia de botón
const btnGhost =
    'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-all hover:bg-white/80 hover:text-slate-900 active:scale-[0.98]';
const btnSecundario =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

export function RestriccionFormPage() {
    // Determina si el formulario está en modo edición o creación
    const { id } = useParams();
    const esEdicion = Boolean(id);
    const navigate = useNavigate();
    const { token } = useAuth();

    // Estados para catálogos de tipos de restricción y empleados, y control de carga/guardado
    const [tipos, setTipos] = useState([]);
    const [empleados, setEmpleados] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    // Estado principal con los campos de la restricción
    const [form, setForm] = useState({
        tipoRestriccionId: '',
        empleadoId: 'TODOS',
        fecha: '',
        todoElDia: true,
        horaInicio: '08:00',
        horaFin: '12:00',
        motivo: '',
    });

    // Carga en paralelo tipos de restricción, empleados y, si es edición, la restricción actual
    useEffect(() => {
        let ignore = false;

        const iniciarCarga = async () => {
            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const peticiones = [
                    fetch(`${API_URL}/tipos-restriccion-horario`, { headers }),
                    fetch(`${API_URL}/empleados`, { headers }),
                ];
                if (esEdicion) {
                    peticiones.push(fetch(`${API_URL}/restricciones-horario/${id}`, { headers }));
                }

                const [resTipos, resEmp, resRest] = await Promise.all(peticiones);
                const dataTipos = await resTipos.json();
                const dataEmp = await resEmp.json();

                let rest = null;
                if (esEdicion && resRest) {
                    const dataRest = await resRest.json();
                    if (!resRest.ok || dataRest.success === false) {
                        throw new Error(dataRest.message || 'No se pudo cargar la restricción');
                    }
                    rest = dataRest.data;
                }

                if (!ignore) {
                    setTipos(dataTipos.data || []);
                    setEmpleados(dataEmp.data || []);

                    if (rest) {
                        setForm({
                            tipoRestriccionId: String(rest.tipoRestriccionId ?? ''),
                            empleadoId: rest.empleadoId ? String(rest.empleadoId) : 'TODOS',
                            fecha: String(rest.fecha || '').split('T')[0],
                            todoElDia: Boolean(rest.todoElDia),
                            horaInicio: rest.horaInicio ? formatTime(rest.horaInicio) : '08:00',
                            horaFin: rest.horaFin ? formatTime(rest.horaFin) : '12:00',
                            motivo: rest.motivo || '',
                        });
                    }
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
    }, [id, esEdicion, token]);

    // Envía la restricción al servidor (POST para crear o PUT para actualizar)
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.tipoRestriccionId) {
            toast.error('Selecciona el tipo de restricción');
            return;
        }
        if (!form.fecha) {
            toast.error('Selecciona la fecha de la restricción');
            return;
        }

        setGuardando(true);
        try {
            const payload = {
                tipoRestriccionId: Number(form.tipoRestriccionId),
                empleadoId: form.empleadoId === 'TODOS' ? null : Number(form.empleadoId),
                fecha: form.fecha,
                todoElDia: Boolean(form.todoElDia),
                horaInicio: form.todoElDia ? null : form.horaInicio,
                horaFin: form.todoElDia ? null : form.horaFin,
                motivo: form.motivo.trim(),
            };

            const url = esEdicion
                ? `${API_URL}/restricciones-horario/${id}`
                : `${API_URL}/restricciones-horario`;
            const method = esEdicion ? 'PUT' : 'POST';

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
                const detalle = result.validationErrors?.[0]?.message || result.message;
                throw new Error(detalle || 'No se pudo guardar la restricción');
            }

            toast.success(
                esEdicion
                    ? 'Restricción actualizada correctamente'
                    : 'Restricción creada correctamente'
            );
            navigate('/restricciones');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setGuardando(false);
        }
    };
    if (cargando) return <LoadingSpinner mensaje="Preparando formulario..." />;

    return (
        <div className="max-w-xl mx-auto space-y-6">
            <Link to="/restricciones" className={btnGhost}>
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Volver a Restricciones</span>
            </Link>

            <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-xl font-bold text-slate-900">
                        {esEdicion ? 'Editar Restricción de Horario' : 'Nueva Restricción de Horario'}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Tipo de restricción *</Label>
                            <Select
                                value={form.tipoRestriccionId}
                                onValueChange={(val) => setForm({ ...form, tipoRestriccionId: val })}
                            >
                                <SelectTrigger className="w-full bg-white">
                                    <SelectValue placeholder="Selecciona un tipo">
                                        {tipos.find(
                                            (t) => String(t.id) === String(form.tipoRestriccionId)
                                        )?.nombre || 'Selecciona un tipo'}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {tipos.map((t) => (
                                        <SelectItem key={t.id} value={String(t.id)}>
                                            {t.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Empleado afectado</Label>
                            <Select
                                value={form.empleadoId}
                                onValueChange={(val) => setForm({ ...form, empleadoId: val })}
                            >
                                <SelectTrigger className="w-full bg-white">
                                    <SelectValue placeholder="Selecciona alcance">
                                        {(() => {
                                            if (form.empleadoId === 'TODOS') {
                                                return 'Todo el establecimiento (General)';
                                            }
                                            const emp = empleados.find(
                                                (e) => String(e.id) === String(form.empleadoId)
                                            );
                                            return emp
                                                ? `${formatFullName(emp.usuario)} (${emp.codigoEmpleado})`
                                                : 'Selecciona alcance';
                                        })()}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="TODOS">Todo el establecimiento (General)</SelectItem>
                                    {empleados.map((emp) => (
                                        <SelectItem key={emp.id} value={String(emp.id)}>
                                            {formatFullName(emp.usuario)} ({emp.codigoEmpleado})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Selector de fecha con calendario Shadcn en español */}
                        <div className="space-y-2">
                            <Label htmlFor="fecha">Fecha *</Label>
                            <DatePicker
                                id="fecha"
                                value={form.fecha}
                                onChange={(nuevaFecha) => setForm({ ...form, fecha: nuevaFecha })}
                            />
                        </div>

                        <div className="flex items-center space-x-2 pt-1">
                            <Checkbox
                                id="todoElDia"
                                checked={form.todoElDia}
                                onCheckedChange={(checked) =>
                                    setForm({ ...form, todoElDia: Boolean(checked) })
                                }
                            />
                            <Label htmlFor="todoElDia" className="cursor-pointer">
                                Bloquear todo el día
                            </Label>
                        </div>

                        {!form.todoElDia && (
                            <div className="grid grid-cols-2 gap-4">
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
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="motivo">Motivo *</Label>
                            <Textarea
                                id="motivo"
                                rows={3}
                                placeholder="Ej. Feriado nacional, capacitación, cita médica..."
                                value={form.motivo}
                                onChange={(e) => setForm({ ...form, motivo: e.target.value })}
                                required
                            />
                        </div>

                        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                            <Link to="/restricciones" className={btnSecundario}>
                                Cancelar
                            </Link>
                            <Button
                                type="submit"
                                disabled={guardando}
                                className="bg-slate-900 hover:bg-slate-800 cursor-pointer shadow-sm"
                            >
                                {guardando
                                    ? 'Guardando...'
                                    : esEdicion
                                    ? 'Actualizar'
                                    : 'Guardar Restricción'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
