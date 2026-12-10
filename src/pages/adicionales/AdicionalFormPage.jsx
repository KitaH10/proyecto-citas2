import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón (sin asChild)
const btnGhost =
    'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-all hover:bg-white/80 hover:text-slate-900 active:scale-[0.98]';
const btnSecundario =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

export function AdicionalFormPage() {
    // Determina si el formulario está editando un registro existente o creando uno nuevo
    const { id } = useParams();
    const esEdicion = Boolean(id);
    const navigate = useNavigate();
    const { token } = useAuth();

    // Estados de carga inicial, envío del formulario y campos del adicional
    const [cargando, setCargando] = useState(esEdicion);
    const [guardando, setGuardando] = useState(false);
    const [form, setForm] = useState({
        nombre: '',
        descripcion: '',
        precio: '',
    });

    // Si es edición, carga los datos actuales del servicio adicional
    useEffect(() => {
        if (!esEdicion) return;

        const cargarAdicional = async () => {
            try {
                const response = await fetch(`${API_URL}/servicios-adicionales/${id}`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                const result = await response.json();

                if (!response.ok || result.success === false) {
                    throw new Error(result.message || 'No se pudo cargar el servicio adicional');
                }

                const data = result.data;
                setForm({
                    nombre: data.nombre || '',
                    descripcion: data.descripcion || '',
                    precio: String(data.precio ?? ''),
                });
            } catch (error) {
                toast.error(error.message);
            } finally {
                setCargando(false);
            }
        };

        cargarAdicional();
    }, [id, esEdicion, token]);

    // Actualiza el estado del formulario al escribir en cualquier campo
    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    // Envía los datos del servicio adicional (POST para crear o PUT para actualizar)
    const handleSubmit = async (e) => {
        e.preventDefault();
        setGuardando(true);

        try {
            const payload = {
                nombre: form.nombre.trim(),
                descripcion: form.descripcion.trim(),
                precio: Number(form.precio),
            };

            const url = esEdicion
                ? `${API_URL}/servicios-adicionales/${id}`
                : `${API_URL}/servicios-adicionales`;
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
                throw new Error(detalle || 'No se pudo guardar el servicio adicional');
            }

            toast.success(
                esEdicion
                    ? 'Servicio adicional actualizado correctamente'
                    : 'Servicio adicional creado correctamente'
            );
            navigate('/adicionales');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setGuardando(false);
        }
    };

    if (cargando) return <LoadingSpinner mensaje="Cargando servicio adicional..." />;

    return (
        <div className="max-w-xl mx-auto space-y-6">
            {/* Botón superior para regresar al listado de adicionales */}
            <Link to="/adicionales" className={btnGhost}>
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Volver a Adicionales</span>
            </Link>

            <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-xl font-bold text-slate-900">
                        {esEdicion ? 'Editar Servicio Adicional' : 'Nuevo Servicio Adicional'}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="nombre">Nombre *</Label>
                            <Input
                                id="nombre"
                                name="nombre"
                                value={form.nombre}
                                onChange={handleChange}
                                required
                            />
                        </div>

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

                        <div className="space-y-2">
                            <Label htmlFor="precio">Precio (₡) *</Label>
                            <Input
                                id="precio"
                                name="precio"
                                type="number"
                                min="0"
                                step="any"
                                value={form.precio}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        {/* Botones de acción al pie del formulario */}
                        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                            <Link to="/adicionales" className={btnSecundario}>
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
                                    ? 'Actualizar Adicional'
                                    : 'Crear Adicional'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
