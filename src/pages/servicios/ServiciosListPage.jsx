import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Plus, Search, Eye, Pencil, Power, Scissors } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDuration } from '@/utils/formatters';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón (alineación horizontal garantizada)
const btnPrimario =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-slate-800 hover:shadow active:scale-[0.98]';
const btnSecundarioFull =
    'inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';
const btnIcono =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

export function ServiciosListPage() {
    // Extrae rol de administrador y token de autenticación
    const { esAdmin, token } = useAuth();

    // Estados para catálogo de servicios, buscador, carga y modal de confirmación
    const [servicios, setServicios] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [cargando, setCargando] = useState(true);
    const [servicioSeleccionado, setServicioSeleccionado] = useState(null);
    const [procesandoEstado, setProcesandoEstado] = useState(false);

    // Vuelve a consultar la lista de servicios tras activar o desactivar uno
    const recargarServicios = async () => {
        try {
            const endpoint = esAdmin ? '/servicios' : '/servicios/activos';
            const response = await fetch(`${API_URL}${endpoint}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const result = await response.json();

            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'Error al cargar los servicios');
            }

            setServicios(result.data || []);
        } catch (error) {
            toast.error(error.message);
        }
    };

    // Carga inicial de servicios según el rol del usuario
    useEffect(() => {
        let ignore = false;

        const iniciarCarga = async () => {
            try {
                const endpoint = esAdmin ? '/servicios' : '/servicios/activos';
                const response = await fetch(`${API_URL}${endpoint}`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                const result = await response.json();

                if (!response.ok || result.success === false) {
                    throw new Error(result.message || 'Error al cargar los servicios');
                }

                if (!ignore) {
                    setServicios(result.data || []);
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

        iniciarCarga();
        return () => {
            ignore = true;
        };
    }, [esAdmin, token]);

    // Confirma y envía al backend el cambio de estado (activo/inactivo) del servicio seleccionado
    const handleConfirmarCambioEstado = async () => {
        if (!servicioSeleccionado) return;
        setProcesandoEstado(true);

        try {
            const nuevoEstado = !servicioSeleccionado.activo;
            const response = await fetch(`${API_URL}/servicios/${servicioSeleccionado.id}/estado`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({ activo: nuevoEstado }),
            });

            const result = await response.json();

            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'No se pudo cambiar el estado del servicio');
            }

            toast.success(
                nuevoEstado ? 'Servicio activado correctamente' : 'Servicio desactivado correctamente'
            );
            setServicioSeleccionado(null);
            await recargarServicios();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setProcesandoEstado(false);
        }
    };

    // Construye la URL de la miniatura usando tu endpoint /images/download/ si no es URL externa
    const getImagenSrc = (imagen) => {
        if (!imagen) return null;
        if (imagen.startsWith('http')) return imagen;
        return `${API_URL}/images/download/${imagen}`;
    };

    // Filtra los servicios en memoria por nombre o descripción
    const serviciosFiltrados = servicios.filter(
        (s) =>
            s.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
            (s.descripcion || '').toLowerCase().includes(busqueda.toLowerCase())
    );
    if (cargando) return <LoadingSpinner mensaje="Cargando catálogo de servicios..." />;

    return (
        <div className="space-y-6">
            {/* Encabezado principal y botón para crear nuevo servicio */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Servicios</h1>
                    <p className="text-sm text-slate-500">
                        Catálogo de servicios disponibles y tarifas base
                    </p>
                </div>

                {esAdmin && (
                    <Link to="/servicios/nuevo" className={btnPrimario}>
                        <Plus className="h-4 w-4 shrink-0" />
                        <span>Nuevo Servicio</span>
                    </Link>
                )}
            </div>

            {/* Buscador por nombre o descripción */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                    placeholder="Buscar por nombre o descripción..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="pl-9 bg-white shadow-2xs"
                />
            </div>

            {/* Cuadrícula de tarjetas de servicios */}
            {serviciosFiltrados.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-slate-200 text-slate-500 shadow-sm">
                    No se encontraron servicios que coincidan con la búsqueda.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {serviciosFiltrados.map((servicio) => {
                        const imgUrl = getImagenSrc(servicio.imagen);
                        return (
                            <Card
                                key={servicio.id}
                                className="flex flex-col overflow-hidden border-slate-200/90 shadow-sm hover:shadow-md transition-all"
                            >
                                {/* Miniatura del servicio usando getImagenSrc(servicio.imagen) */}
                                <div className="h-44 bg-slate-100 flex items-center justify-center overflow-hidden border-b relative">
                                    <Scissors className="h-10 w-10 text-slate-300" />
                                    {imgUrl && (
                                        <img
                                            src={imgUrl}
                                            alt={servicio.nombre}
                                            loading="lazy"
                                            className="absolute inset-0 w-full h-full object-cover"
                                            onError={(e) => {
                                                e.currentTarget.style.display = 'none';
                                            }}
                                        />
                                    )}
                                </div>

                                <CardHeader className="pb-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <CardTitle className="text-lg font-bold text-slate-900">
                                            {servicio.nombre}
                                        </CardTitle>
                                        {esAdmin && <StatusBadge activo={servicio.activo} />}
                                    </div>
                                </CardHeader>

                                <CardContent className="flex-1 space-y-3">
                                    <p className="text-sm text-slate-600 line-clamp-2">
                                        {servicio.descripcion || 'Sin descripción registrada.'}
                                    </p>
                                    <div className="flex items-center justify-between pt-2 border-t text-sm">
                                        <span className="font-bold text-base text-slate-900">
                                            {formatCurrency(servicio.precioBase)}
                                        </span>
                                        <span className="text-slate-500">
                                            {formatDuration(servicio.duracionMinutos)}
                                        </span>
                                    </div>
                                </CardContent>

                                {/* Pie de tarjeta con botones estéticos alineados */}
                                <CardFooter className="flex items-center gap-2.5 p-4 pt-3 border-t border-slate-100 bg-slate-50/60">
                                    <Link to={`/servicios/${servicio.id}`} className={btnSecundarioFull}>
                                        <Eye className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                                        <span>Ver detalle</span>
                                    </Link>

                                    {esAdmin && (
                                        <>
                                            <Link
                                                to={`/servicios/${servicio.id}/editar`}
                                                title="Editar"
                                                aria-label={`Editar ${servicio.nombre}`}
                                                className={btnIcono}
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Link>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => setServicioSeleccionado(servicio)}
                                                title={servicio.activo ? 'Desactivar' : 'Activar'}
                                                aria-label={
                                                    servicio.activo
                                                        ? `Desactivar ${servicio.nombre}`
                                                        : `Activar ${servicio.nombre}`
                                                }
                                                className={`h-8 w-8 bg-white cursor-pointer ${
                                                    servicio.activo ? 'text-red-600' : 'text-emerald-600'
                                                }`}
                                            >
                                                <Power className="h-4 w-4" />
                                            </Button>
                                        </>
                                    )}
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Diálogo de confirmación para activar o desactivar el servicio */}
            <ConfirmDialog
                open={Boolean(servicioSeleccionado)}
                onOpenChange={(open) => !open && setServicioSeleccionado(null)}
                title={servicioSeleccionado?.activo ? 'Desactivar Servicio' : 'Activar Servicio'}
                description={`¿Deseas ${
                    servicioSeleccionado?.activo ? 'desactivar' : 'activar'
                } el servicio "${servicioSeleccionado?.nombre}"?`}
                confirmText={servicioSeleccionado?.activo ? 'Desactivar' : 'Activar'}
                variant={servicioSeleccionado?.activo ? 'destructive' : 'default'}
                loading={procesandoEstado}
                onConfirm={handleConfirmarCambioEstado}
            />
        </div>
    );
}
