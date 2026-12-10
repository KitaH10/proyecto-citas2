import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function UnauthorizedPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
            <Card className="max-w-md w-full text-center">
                <CardHeader className="space-y-3">
                    <div className="mx-auto w-12 h-12 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                        <ShieldAlert className="h-6 w-6" />
                    </div>
                    <CardTitle className="text-xl">Acceso No Autorizado</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-sm text-slate-600">
                        No tienes los permisos necesarios para acceder a esta sección del sistema.
                    </p>
                    <Button asChild className="w-full">
                        <Link to="/dashboard">
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Volver al Inicio
                        </Link>
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
