import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '@/hooks/useAuth';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

export function PerfilPage() {
    // Extrae usuario en sesión, token y función para actualizar datos locales del perfil
    const { usuario, token, updateSessionUser } = useAuth();

    // Estados de carga, guardado y campos editables del perfil
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [form, setForm] = useState({
        nombre: '',
        primerApellido: '',
        segundoApellido: '',
        correo: '',
        telefono: '',
        rolId: 3,
    });

    // Carga los datos actualizados del usuario autenticado desde el servidor
    useEffect(() => {
        if (!usuario?.id) return;

        const cargarPerfil = async () => {
            try {
                const response = await fetch(`${API_URL}/usuarios/${usuario.id}`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                const result = await response.json();

                if (!response.ok || result.success === false) {
                    throw new Error(result.message || 'No se pudo cargar el perfil');
                }

                const data = result.data;
                setForm({
                    nombre: data.nombre || '',
                    primerApellido: data.primerApellido || '',
                    segundoApellido: data.segundoApellido || '',
                    correo: data.correo || '',
                    telefono: data.telefono || '',
                    rolId: data.rolId,
                });
            } catch (error) {
                toast.error(error.message);
            } finally {
                setCargando(false);
            }
        };

        cargarPerfil();
    }, [usuario?.id, token]);

    // Actualiza el estado del formulario al escribir en cualquier campo
    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    // Envía los cambios del perfil al backend y sincroniza la sesión local
    const handleSubmit = async (e) => {
        e.preventDefault();
        setGuardando(true);

        try {
            const response = await fetch(`${API_URL}/usuarios/${usuario.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify(form),
            });

            const result = await response.json();

            if (!response.ok || result.success === false) {
                const detalle = result.validationErrors?.[0]?.message || result.message;
                throw new Error(detalle || 'Error al actualizar el perfil');
            }

            updateSessionUser(result.data || form);
            toast.success('Perfil actualizado correctamente');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setGuardando(false);
        }
    };

    if (cargando) return <LoadingSpinner mensaje="Cargando perfil..." />;

    return (
        <div className="max-w-2xl mx-auto">
            <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-xl font-bold text-slate-900">Mi Perfil</CardTitle>
                    <CardDescription>
                        Rol asignado:{' '}
                        <span className="font-semibold text-slate-900">{usuario?.rol?.nombre}</span>
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                                <Label htmlFor="primerApellido">Primer Apellido *</Label>
                                <Input
                                    id="primerApellido"
                                    name="primerApellido"
                                    value={form.primerApellido}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="segundoApellido">Segundo Apellido</Label>
                                <Input
                                    id="segundoApellido"
                                    name="segundoApellido"
                                    value={form.segundoApellido}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="telefono">Teléfono *</Label>
                                <Input
                                    id="telefono"
                                    name="telefono"
                                    value={form.telefono}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="correo">Correo electrónico *</Label>
                            <Input
                                id="correo"
                                name="correo"
                                type="email"
                                value={form.correo}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="flex justify-end pt-3 border-t border-slate-100">
                            <Button
                                type="submit"
                                disabled={guardando}
                                className="bg-slate-900 hover:bg-slate-800 cursor-pointer shadow-sm"
                            >
                                {guardando ? 'Guardando...' : 'Guardar Cambios'}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}

