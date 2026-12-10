import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDuration } from '@/utils/formatters';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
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

// Clases estéticas unificadas para enlaces con apariencia de botón (sin asChild)
const btnGhost =
    'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-all hover:bg-white/80 hover:text-slate-900 active:scale-[0.98]';
const btnSecundario =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

export function EmpleadoFormPage() {
    // Determina si el formulario está en modo edición o creación
    const { id } = useParams();
    const esEdicion = Boolean(id);
    const navigate = useNavigate();
    const { token } = useAuth();

    // Estados para catálogos de especialidades y servicios, y control de carga/guardado
    const [especialidades, setEspecialidades] = useState([]);
    const [servicios, setServicios] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    // Estado principal con los campos del empleado
    const [form, setForm] = useState({
        usuarioId: '',
        especialidadId: '',
        codigoEmpleado: '',
        descripcion: '',
        servicioIds: [],
    });

    // Carga especialidades, servicios y, si es edición, los datos actuales del empleado
    useEffect(() => {
        let ignore = false;

        const iniciarCarga = async () => {
            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const peticiones = [
                    fetch(`${API_URL}/especialidades`, { headers }),
                    fetch(`${API_URL}/servicios`, { headers }),
                ];
                if (esEdicion) {
                    peticiones.push(fetch(`${API_URL}/empleados/${id}`, { headers }));
                }

                const [resEsp, resSrv, resEmp] = await Promise.all(peticiones);
                const dataEsp = await resEsp.json();
                const dataSrv = await resSrv.json();

                let emp = null;
                if (esEdicion && resEmp) {
                    const dataEmp = await resEmp.json();
                    if (!resEmp.ok || dataEmp.success === false) {
                        throw new Error(dataEmp.message || 'No se pudo cargar el empleado');
                    }
                    emp = dataEmp.data;
                }

                if (!ignore) {
                    setEspecialidades(dataEsp.data || []);
                    setServicios(dataSrv.data || []);

                    if (emp) {
                        setForm({
                            usuarioId: String(emp.usuarioId ?? ''),
                            especialidadId: String(emp.especialidadId ?? ''),
                            codigoEmpleado: emp.codigoEmpleado || '',
                            descripcion: emp.descripcion || '',
                            servicioIds: (emp.servicios || []).map((s) => Number(s.id)),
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

    // Marca o desmarca un servicio dentro de las competencias asignadas al empleado
    const toggleServicio = (servicioId) => {
        const numId = Number(servicioId);
        setForm((prev) => ({
            ...prev,
            servicioIds: prev.servicioIds.includes(numId)
                ? prev.servicioIds.filter((item) => item !== numId)
                : [...prev.servicioIds, numId],
        }));
    };

    // Envía los datos del empleado al servidor (POST para crear o PUT para actualizar)
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.especialidadId) {
            toast.error('Debes seleccionar una especialidad');
            return;
        }

        setGuardando(true);
        try {
            const payload = {
                usuarioId: Number(form.usuarioId),
                especialidadId: Number(form.especialidadId),
                codigoEmpleado: form.codigoEmpleado.trim(),
                descripcion: form.descripcion.trim(),
                servicioIds: form.servicioIds,
            };

            const url = esEdicion ? `${API_URL}/empleados/${id}` : `${API_URL}/empleados`;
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
                throw new Error(detalle || 'No se pudo guardar el empleado');
            }

            toast.success(
                esEdicion ? 'Empleado actualizado correctamente' : 'Empleado creado correctamente'
            );
            navigate('/empleados');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setGuardando(false);
        }
    };
    if (cargando) return <LoadingSpinner mensaje="Preparando formulario de empleado..." />;

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Botón superior para regresar al listado de empleados */}
            <Link to="/empleados" className={btnGhost}>
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Volver a Empleados</span>
            </Link>

            <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-xl font-bold text-slate-900">
                        {esEdicion ? 'Editar Empleado' : 'Nuevo Empleado'}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Fila con ID de Usuario y Código de Empleado */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="usuarioId">ID de Usuario *</Label>
                                <Input
                                    id="usuarioId"
                                    type="number"
                                    min="1"
                                    value={form.usuarioId}
                                    onChange={(e) => setForm({ ...form, usuarioId: e.target.value })}
                                    required
                                    disabled={esEdicion}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="codigoEmpleado">Código de Empleado *</Label>
                                <Input
                                    id="codigoEmpleado"
                                    placeholder="EMP-001"
                                    value={form.codigoEmpleado}
                                    onChange={(e) => setForm({ ...form, codigoEmpleado: e.target.value })}
                                    required
                                />
                            </div>
                        </div>

                        {/* Selector de especialidad (muestra el nombre en lugar del ID numérico) */}
                        <div className="space-y-2">
                            <Label>Especialidad *</Label>
                            <Select
                                value={form.especialidadId}
                                onValueChange={(val) => setForm({ ...form, especialidadId: val })}
                            >
                                <SelectTrigger className="w-full bg-white">
                                    <SelectValue placeholder="Selecciona una especialidad">
                                        {especialidades.find(
                                            (esp) => String(esp.id) === String(form.especialidadId)
                                        )?.nombre || 'Selecciona una especialidad'}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {especialidades.map((esp) => (
                                        <SelectItem key={esp.id} value={String(esp.id)}>
                                            {esp.nombre}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Perfil profesional */}
                        <div className="space-y-2">
                            <Label htmlFor="descripcion">Descripción / Perfil profesional</Label>
                            <Textarea
                                id="descripcion"
                                rows={3}
                                value={form.descripcion}
                                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                            />
                        </div>

                        {/* Cuadrícula de checkboxes para asignar servicios */}
                        <div className="space-y-3 pt-2">
                            <Label>Servicios que puede atender</Label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 border rounded-xl p-3 bg-slate-50/70 max-h-60 overflow-y-auto">
                                {servicios.map((srv) => {
                                    const checked = form.servicioIds.includes(Number(srv.id));
                                    return (
                                        <label
                                            key={srv.id}
                                            className="flex items-start gap-2.5 p-2.5 rounded-lg bg-white border border-slate-200 cursor-pointer hover:border-slate-300 hover:bg-slate-50 transition-colors"
                                        >
                                            <Checkbox
                                                checked={checked}
                                                onCheckedChange={() => toggleServicio(srv.id)}
                                                className="mt-0.5"
                                            />
                                            <div className="text-sm leading-tight">
                                                <div className="font-medium text-slate-900">{srv.nombre}</div>
                                                <div className="text-xs text-slate-500">
                                                    {formatCurrency(srv.precioBase)} • {formatDuration(srv.duracionMinutos)}
                                                </div>
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Botones de acción al pie del formulario */}
                        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                            <Link to="/empleados" className={btnSecundario}>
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
                                    ? 'Actualizar Empleado'
                                    : 'Crear Empleado'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
