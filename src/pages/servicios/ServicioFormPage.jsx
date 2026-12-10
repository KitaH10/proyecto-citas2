import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, Upload } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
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

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón (alineación horizontal garantizada sin asChild)
const btnGhost =
    'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-all hover:bg-white/80 hover:text-slate-900 active:scale-[0.98]';
const btnSecundario =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

export function ServicioFormPage() {
    // Determina si el formulario está en modo edición (con ID en la URL) o creación
    const { id } = useParams();
    const esEdicion = Boolean(id);
    const navigate = useNavigate();
    const { token } = useAuth();

    // Estados para el catálogo de especialidades, archivo de imagen y control de carga/guardado
    const [especialidades, setEspecialidades] = useState([]);
    const [archivoImagen, setArchivoImagen] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    // Estado principal con los campos del servicio
    const [form, setForm] = useState({
        nombre: '',
        descripcion: '',
        precioBase: '',
        duracionMinutos: '30',
        especialidadId: '',
        imagen: '',
    });

    // Carga las especialidades disponibles y, si es edición, rellena los datos actuales del servicio
    useEffect(() => {
        const inicializar = async () => {
            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const resEsp = await fetch(`${API_URL}/especialidades`, { headers });
                const dataEsp = await resEsp.json();
                setEspecialidades(dataEsp.data || []);

                if (esEdicion) {
                    const resSrv = await fetch(`${API_URL}/servicios/${id}`, { headers });
                    const dataSrv = await resSrv.json();
                    if (!resSrv.ok || dataSrv.success === false) {
                        throw new Error(dataSrv.message || 'No se pudo cargar el servicio');
                    }
                    const srv = dataSrv.data;
                    setForm({
                        nombre: srv.nombre || '',
                        descripcion: srv.descripcion || '',
                        precioBase: String(srv.precioBase ?? ''),
                        duracionMinutos: String(srv.duracionMinutos ?? '30'),
                        especialidadId: String(srv.especialidadId ?? ''),
                        imagen: srv.imagen || '',
                    });
                }
            } catch (error) {
                toast.error(error.message);
            } finally {
                setCargando(false);
            }
        };

        inicializar();
    }, [id, esEdicion, token]);

    // Actualiza el estado del formulario conforme el usuario escribe en los inputs
    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    // Sube la imagen (si se seleccionó una nueva) y envía los datos del servicio a la API
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.especialidadId) {
            toast.error('Debes seleccionar una especialidad');
            return;
        }

        setGuardando(true);
        try {
            let nombreArchivoFinal = form.imagen;

            // 1. Si el usuario eligió una imagen nueva, la subimos primero a POST /images/upload
            if (archivoImagen) {
                const formData = new FormData();
                formData.append('image', archivoImagen);
                if (esEdicion && form.imagen && !form.imagen.startsWith('http')) {
                    formData.append('previousFileName', form.imagen);
                }

                const resUpload = await fetch(`${API_URL}/images/upload`, {
                    method: 'POST',
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                    body: formData,
                });
                const dataUpload = await resUpload.json();

                if (!resUpload.ok || dataUpload.success === false) {
                    throw new Error(dataUpload.message || 'Error al subir la imagen');
                }

                nombreArchivoFinal = dataUpload.fileName;
            }

            // 2. Guardamos o actualizamos el servicio en formato JSON
            const payload = {
                nombre: form.nombre.trim(),
                descripcion: form.descripcion.trim(),
                precioBase: Number(form.precioBase),
                duracionMinutos: Number(form.duracionMinutos),
                especialidadId: Number(form.especialidadId),
                ...(nombreArchivoFinal ? { imagen: nombreArchivoFinal } : {}),
            };

            const url = esEdicion ? `${API_URL}/servicios/${id}` : `${API_URL}/servicios`;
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
                throw new Error(detalle || 'No se pudo guardar el servicio');
            }

            toast.success(
                esEdicion ? 'Servicio actualizado correctamente' : 'Servicio creado correctamente'
            );
            navigate('/servicios');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setGuardando(false);
        }
    };
    if (cargando) return <LoadingSpinner mensaje="Preparando formulario..." />;

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Botón superior para regresar al listado de servicios */}
            <Link to="/servicios" className={btnGhost}>
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Volver a Servicios</span>
            </Link>

            <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-xl font-bold text-slate-900">
                        {esEdicion ? 'Editar Servicio' : 'Nuevo Servicio'}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Campo de nombre obligatorio */}
                        <div className="space-y-2">
                            <Label htmlFor="nombre">Nombre del servicio *</Label>
                            <Input
                                id="nombre"
                                name="nombre"
                                value={form.nombre}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        {/* Campo de descripción opcional */}
                        <div className="space-y-2">
                            <Label htmlFor="descripcion">Descripción</Label>
                            <Textarea
                                id="descripcion"
                                name="descripcion"
                                rows={3}
                                value={form.descripcion}
                                onChange={handleChange}
                            />
                        </div>

                        {/* Fila de tarifa base y duración estimada */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="precioBase">Precio Base (₡) *</Label>
                                <Input
                                    id="precioBase"
                                    name="precioBase"
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={form.precioBase}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="duracionMinutos">Duración (minutos) *</Label>
                                <Input
                                    id="duracionMinutos"
                                    name="duracionMinutos"
                                    type="number"
                                    min="5"
                                    step="5"
                                    value={form.duracionMinutos}
                                    onChange={handleChange}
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

                        {/* Carga de archivo de imagen */}
                        <div className="space-y-2">
                            <Label htmlFor="imagenArchivo">Imagen del servicio</Label>
                            <div className="flex items-center gap-3">
                                <Input
                                    id="imagenArchivo"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setArchivoImagen(e.target.files?.[0] || null)}
                                    className="bg-white cursor-pointer"
                                />
                                <Upload className="h-5 w-5 text-slate-400 shrink-0" />
                            </div>
                            {form.imagen && !archivoImagen && (
                                <p className="text-xs text-slate-500">Archivo actual: {form.imagen}</p>
                            )}
                        </div>

                        {/* Botones de acción al pie del formulario */}
                        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                            <Link to="/servicios" className={btnSecundario}>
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
                                    ? 'Actualizar Servicio'
                                    : 'Crear Servicio'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
