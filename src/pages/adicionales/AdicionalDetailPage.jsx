import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, Calendar, DollarSign, Pencil, Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón (sin asChild)
const btnGhost =
    'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-all hover:bg-white/80 hover:text-slate-900 active:scale-[0.98]';
const btnGhostSm =
    'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 transition-all hover:bg-slate-100 hover:text-slate-900 active:scale-[0.98]';
const btnSecundario =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

export function AdicionalDetailPage() {
    // Extrae el ID de la URL y el token de autenticación
    const { id } = useParams();
    const { token } = useAuth();

    // Estados para almacenar los datos del servicio adicional y control de carga
    const [adicional, setAdicional] = useState(null);
    const [cargando, setCargando] = useState(true);

    // Consulta al backend el detalle del servicio adicional y sus citas asociadas
    useEffect(() => {
        let ignore = false;

        const cargarDetalle = async () => {
            try {
                const response = await fetch(`${API_URL}/servicios-adicionales/${id}`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                const result = await response.json();

                if (!response.ok || result.success === false) {
                    throw new Error(result.message || 'No se encontró el servicio adicional');
                }

                if (!ignore) {
                    setAdicional(result.data);
                }
            } catch (error) {
                if (!ignore) {
                    toast.error(error.message);
                }
            } finally {
                if (!ignore) {
                    setCargando(false);
                }
            }
        };

        cargarDetalle();
        return () => {
            ignore = true;
        };
    }, [id, token]);
    if (cargando) return <LoadingSpinner mensaje="Cargando detalle del adicional..." />;

    if (!adicional) {
        return (
            <div className="text-center py-12 space-y-4">
                <p className="text-slate-600">El servicio adicional solicitado no existe.</p>
                <Link to="/adicionales" className={btnSecundario}>
                    <ArrowLeft className="h-4 w-4 shrink-0" />
                    <span>Volver a Adicionales</span>
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            {/* Barra superior de navegación y edición */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link to="/adicionales" className={btnGhost}>
                    <ArrowLeft className="h-4 w-4 shrink-0" />
                    <span>Volver a Adicionales</span>
                </Link>

                <Link to={`/adicionales/${adicional.id}/editar`} className={btnSecundario}>
                    <Pencil className="h-4 w-4 shrink-0 text-slate-600" />
                    <span>Editar</span>
                </Link>
            </div>

            {/* Tarjeta principal con detalles del servicio adicional */}
            <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5">
                            <Sparkles className="h-5 w-5 text-slate-700 shrink-0" />
                            <CardTitle className="text-2xl font-bold text-slate-900">
                                {adicional.nombre}
                            </CardTitle>
                        </div>
                        <StatusBadge activo={adicional.activo} />
                    </div>
                </CardHeader>

                <CardContent className="space-y-6">
                    <p className="text-slate-600 leading-relaxed">
                        {adicional.descripcion || 'Sin descripción registrada.'}
                    </p>

                    {/* Tarjetas métricas con precio y fechas de auditoría */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <DollarSign className="h-5 w-5 text-slate-700 shrink-0" />
                            <div>
                                <p className="text-xs text-slate-500">Precio</p>
                                <p className="font-bold text-slate-900">{formatCurrency(adicional.precio)}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <Calendar className="h-5 w-5 text-slate-700 shrink-0" />
                            <div>
                                <p className="text-xs text-slate-500">Creado el</p>
                                <p className="font-bold text-slate-900">{formatDate(adicional.creadoEn)}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <Calendar className="h-5 w-5 text-slate-700 shrink-0" />
                            <div>
                                <p className="text-xs text-slate-500">Última actualización</p>
                                <p className="font-bold text-slate-900">{formatDate(adicional.actualizadoEn)}</p>
                            </div>
                        </div>
                    </div>

                    {/* Listado de citas donde se ha utilizado este adicional */}
                    <div className="pt-4 border-t border-slate-100 space-y-3">
                        <h3 className="text-sm font-semibold text-slate-900">
                            Citas asociadas ({adicional.citas?.length || 0})
                        </h3>
                        {!adicional.citas || adicional.citas.length === 0 ? (
                            <p className="text-sm text-slate-500">
                                Este servicio adicional aún no se ha utilizado en ninguna cita.
                            </p>
                        ) : (
                            <div className="divide-y rounded-xl border border-slate-200 overflow-hidden">
                                {adicional.citas.map((cita) => (
                                    <div
                                        key={cita.id}
                                        className="flex items-center justify-between p-3 text-sm bg-white hover:bg-slate-50/60 transition-colors"
                                    >
                                        <div>
                                            <span className="font-medium text-slate-900">Cita #{cita.id}</span>
                                            {cita.fecha && (
                                                <span className="text-slate-500 ml-2">({formatDate(cita.fecha)})</span>
                                            )}
                                        </div>
                                        <Link to={`/citas/${cita.id}`} className={btnGhostSm}>
                                            Ver cita
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
