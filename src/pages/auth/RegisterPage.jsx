import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

export function RegisterPage() {
    const navigate = useNavigate();
    const [cargando, setCargando] = useState(false);
    const [form, setForm] = useState({
        nombre: '',
        primerApellido: '',
        segundoApellido: '',
        correo: '',
        telefono: '',
        password: '',
        confirmarPassword: '',
    });

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (form.password !== form.confirmarPassword) {
            toast.error('Las contraseñas no coinciden');
            return;
        }

        setCargando(true);
        try {
            const payload = {
                nombre: form.nombre.trim(),
                primerApellido: form.primerApellido.trim(),
                segundoApellido: form.segundoApellido.trim() || null,
                correo: form.correo.trim(),
                telefono: form.telefono.trim() || null,
                password: form.password,
            };

            const response = await fetch(`${API_URL}/usuarios/registro`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            const result = await response.json();
            if (!response.ok || result.success === false) {
                const detalle = result.validationErrors?.[0]?.message || result.message;
                throw new Error(detalle || 'No se pudo completar el registro');
            }

            toast.success('Cuenta creada correctamente. Ahora puedes iniciar sesión.');
            navigate('/login');
        } catch (error) {
            toast.error(error.message);
        } finally {
            setCargando(false);
        }
    };

    return (
        <div
            className="min-h-screen flex items-center justify-center bg-cover bg-center bg-no-repeat relative px-4"
            style={{ backgroundImage: "url('/images/fondo-login.webp')" }}
        >
            <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px]" />

            <Card className="relative z-10 w-full max-w-md shadow-2xl border-slate-200/80">
                <CardHeader className="space-y-1 text-center">
                    <div className="mx-auto w-11 h-11 rounded-full bg-slate-900 text-white flex items-center justify-center mb-2">
                        <UserPlus className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-2xl font-bold">Crear Cuenta</CardTitle>
                    <CardDescription>
                        Regístrate como cliente para agendar tus citas
                    </CardDescription>
                </CardHeader>


                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-3.5">
                        <div className="space-y-1.5">
                            <Label htmlFor="nombre">Nombre *</Label>
                            <Input
                                id="nombre"
                                placeholder="María"
                                value={form.nombre}
                                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="primerApellido">Primer Apellido *</Label>
                                <Input
                                    id="primerApellido"
                                    placeholder="López"
                                    value={form.primerApellido}
                                    onChange={(e) => setForm({ ...form, primerApellido: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="segundoApellido">Segundo Apellido</Label>
                                <Input
                                    id="segundoApellido"
                                    placeholder="Mora"
                                    value={form.segundoApellido}
                                    onChange={(e) => setForm({ ...form, segundoApellido: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="correo">Correo electrónico *</Label>
                            <Input
                                id="correo"
                                type="email"
                                placeholder="maria@example.com"
                                value={form.correo}
                                onChange={(e) => setForm({ ...form, correo: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="telefono">Teléfono</Label>
                            <Input
                                id="telefono"
                                type="tel"
                                placeholder="8888-8888"
                                value={form.telefono}
                                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="password">Contraseña *</Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="Mín. 8 caracteres, Mayúscula, minúscula y número"
                                value={form.password}
                                onChange={(e) => setForm({ ...form, password: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="confirmarPassword">Confirmar contraseña *</Label>
                            <Input
                                id="confirmarPassword"
                                type="password"
                                placeholder="••••••••"
                                value={form.confirmarPassword}
                                onChange={(e) =>
                                    setForm({ ...form, confirmarPassword: e.target.value })
                                }
                                required
                            />
                        </div>

                        <Button type="submit" className="w-full" disabled={cargando}>
                            {cargando ? 'Creando cuenta...' : 'Registrarse'}
                        </Button>
                    </form>

                    <p className="mt-4 text-center text-sm text-slate-600">
                        ¿Ya tienes una cuenta?{' '}
                        <Link to="/login" className="font-semibold text-slate-900 hover:underline">
                            Inicia sesión aquí
                        </Link>
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
