import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, CalendarPlus, Clock, DollarSign, Pencil, Scissors, Tag } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDuration } from '@/utils/formatters';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón (alineación horizontal garantizada sin asChild)
const btnGhost =
    'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-all hover:bg-white/80 hover:text-slate-900 active:scale-[0.98]';
const btnSecundario =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';
const btnPrimario =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-slate-800 hover:shadow active:scale-[0.98]';

export function ServicioDetailPage() {
    // Extrae el ID del servicio desde la ruta y los permisos del usuario
    const { id } = useParams();
    const { esAdmin, token } = useAuth();

    // Estados para los datos del servicio, nombre de su especialidad y estado de carga
    const [servicio, setServicio] = useState(null);
    const [especialidadNombre, setEspecialidadNombre] = useState('');
    const [cargando, setCargando] = useState(true);

    // Consulta en paralelo el detalle del servicio y el catálogo de especialidades
    useEffect(() => {
        const cargarDetalle = async () => {
            try {
                const headers = token ? { Authorization: `Bearer ${token}` } : {};
                const [resServicio, resEsp] = await Promise.all([
                    fetch(`${API_URL}/servicios/${id}`, { headers }),
                    fetch(`${API_URL}/especialidades`, { headers }),
                ]);

                const dataServicio = await resServicio.json();
                if (!resServicio.ok || dataServicio.success === false) {
                    throw new Error(dataServicio.message || 'No se encontró el servicio');
                }

                const srv = dataServicio.data;
                setServicio(srv);

                // Busca el nombre legible de la especialidad asociada al servicio
                const dataEsp = await resEsp.json().catch(() => ({}));
                if (Array.isArray(dataEsp.data)) {
                    const encontrada = dataEsp.data.find(
                        (e) => Number(e.id) === Number(srv.especialidadId)
                    );
                    if (encontrada) setEspecialidadNombre(encontrada.nombre);
                }
            } catch (error) {
                toast.error(error.message);
            } finally {
                setCargando(false);
            }
        };

        cargarDetalle();
    }, [id, token]);
    // Muestra el indicador de carga o un aviso si el servicio no existe
    if (cargando) return <LoadingSpinner mensaje="Cargando detalle del servicio..." />;

    if (!servicio) {
        return (
            <div className="text-center py-12 space-y-4">
                <p className="text-slate-600">El servicio solicitado no existe.</p>
                <Link to="/servicios" className={btnSecundario}>
                    <ArrowLeft className="h-4 w-4 shrink-0" />
                    <span>Volver a Servicios</span>
                </Link>
            </div>
        );
    }

    // Resuelve la ruta de imagen usando el endpoint de descarga local si no es enlace externo
    const imgUrl = servicio.imagen
        ? servicio.imagen.startsWith('http')
            ? servicio.imagen
            : `${API_URL}/images/download/${servicio.imagen}`
        : null;

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            {/* Barra superior de navegación y acciones rápidas */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link to="/servicios" className={btnGhost}>
                    <ArrowLeft className="h-4 w-4 shrink-0" />
                    <span>Volver a Servicios</span>
                </Link>

                <div className="flex flex-wrap items-center gap-2.5">
                    {esAdmin && (
                        <Link to={`/servicios/${servicio.id}/editar`} className={btnSecundario}>
                            <Pencil className="h-4 w-4 shrink-0 text-slate-600" />
                            <span>Editar</span>
                        </Link>
                    )}
                    {servicio.activo && (
                        <Link to={`/citas/nueva?servicioId=${servicio.id}`} className={btnPrimario}>
                            <CalendarPlus className="h-4 w-4 shrink-0" />
                            <span>Agendar este servicio</span>
                        </Link>
                    )}
                </div>
            </div>

            {/* Tarjeta principal con imagen, descripción y métricas del servicio */}
            <Card className="overflow-hidden border-slate-200 shadow-sm">
                <div className="h-64 bg-slate-100 flex items-center justify-center overflow-hidden border-b relative">
                    <Scissors className="h-16 w-16 text-slate-300" />
                    {imgUrl && (
                        <img
                            src={imgUrl}
                            alt={servicio.nombre}
                            className="absolute inset-0 w-full h-full object-cover"
                            onError={(e) => {
                                e.currentTarget.style.display = 'none';
                            }}
                        />
                    )}
                </div>

                <CardHeader>
                    <div className="flex items-center justify-between gap-4">
                        <CardTitle className="text-2xl font-bold text-slate-900">
                            {servicio.nombre}
                        </CardTitle>
                        <StatusBadge activo={servicio.activo} />
                    </div>
                </CardHeader>

                <CardContent className="space-y-6">
                    <p className="text-slate-600 leading-relaxed">
                        {servicio.descripcion || 'Sin descripción detallada.'}
                    </p>

                    {/* Tarjetas internas con precio base, duración y especialidad */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <DollarSign className="h-5 w-5 text-slate-700 shrink-0" />
                            <div>
                                <p className="text-xs text-slate-500">Precio Base</p>
                                <p className="font-bold text-slate-900">
                                    {formatCurrency(servicio.precioBase)}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <Clock className="h-5 w-5 text-slate-700 shrink-0" />
                            <div>
                                <p className="text-xs text-slate-500">Duración Estimada</p>
                                <p className="font-bold text-slate-900">
                                    {formatDuration(servicio.duracionMinutos)}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <Tag className="h-5 w-5 text-slate-700 shrink-0" />
                            <div>
                                <p className="text-xs text-slate-500">Especialidad</p>
                                <p className="font-bold text-slate-900">
                                    {especialidadNombre || `ID #${servicio.especialidadId}`}
                                </p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
