import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { LogIn } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function LoginPage() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [correo, setCorreo] = useState('');
    const [password, setPassword] = useState('');
    const [cargando, setCargando] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setCargando(true);

        try {
            await login(correo.trim(), password);
            toast.success('¡Bienvenido de nuevo!');
            navigate('/dashboard', { replace: true });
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
                        <LogIn className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-2xl font-bold">Iniciar Sesión</CardTitle>
                    <CardDescription>
                        Ingresa tus credenciales para acceder al sistema
                    </CardDescription>
                </CardHeader>


                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="correo">Correo electrónico</Label>
                            <Input
                                id="correo"
                                type="email"
                                placeholder="maria@example.com"
                                value={correo}
                                onChange={(e) => setCorreo(e.target.value)}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="password">Contraseña</Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        <Button type="submit" className="w-full" disabled={cargando}>
                            {cargando ? 'Ingresando...' : 'Ingresar'}
                        </Button>
                    </form>

                    <p className="mt-4 text-center text-sm text-slate-600">
                        ¿No tienes una cuenta?{' '}
                        <Link to="/register" className="font-semibold text-slate-900 hover:underline">
                            Regístrate aquí
                        </Link>
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
