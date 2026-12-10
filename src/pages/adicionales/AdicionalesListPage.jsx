import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Plus, Eye, Pencil, Power, Search } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency } from '@/utils/formatters';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

// URL base de la API obtenida desde las variables de entorno
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Clases estéticas unificadas para enlaces con apariencia de botón (alineación horizontal garantizada sin asChild)
const btnPrimario =
    'inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-slate-800 hover:shadow active:scale-[0.98]';
const btnIcono =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]';

export function AdicionalesListPage() {
    // Obtiene el token de sesión del usuario autenticado
    const { token } = useAuth();

    // Estados para el listado, filtro de búsqueda, carga y modal de confirmación
    const [adicionales, setAdicionales] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [cargando, setCargando] = useState(true);
    const [seleccionado, setSeleccionado] = useState(null);
    const [procesando, setProcesando] = useState(false);

    // Recarga el listado completo tras activar o desactivar un servicio adicional
    const recargarAdicionales = async () => {
        try {
            const response = await fetch(`${API_URL}/servicios-adicionales`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const result = await response.json();

            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'Error al cargar servicios adicionales');
            }

            setAdicionales(result.data || []);
        } catch (error) {
            toast.error(error.message);
        }
    };

    // Carga inicial de todos los servicios adicionales
    useEffect(() => {
        let ignore = false;

        const iniciarCarga = async () => {
            try {
                const response = await fetch(`${API_URL}/servicios-adicionales`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                const result = await response.json();

                if (!response.ok || result.success === false) {
                    throw new Error(result.message || 'Error al cargar servicios adicionales');
                }

                if (!ignore) {
                    setAdicionales(result.data || []);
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
    }, [token]);

    // Envía la petición PATCH para cambiar el estado activo/inactivo del adicional seleccionado
    const handleConfirmarEstado = async () => {
        if (!seleccionado) return;
        setProcesando(true);

        try {
            const nuevoEstado = !seleccionado.activo;
            const response = await fetch(
                `${API_URL}/servicios-adicionales/${seleccionado.id}/estado`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify({ activo: nuevoEstado }),
                }
            );

            const result = await response.json();
            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'No se pudo actualizar el estado');
            }

            toast.success(
                nuevoEstado
                    ? 'Servicio adicional activado correctamente'
                    : 'Servicio adicional desactivado correctamente'
            );
            setSeleccionado(null);
            await recargarAdicionales();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setProcesando(false);
        }
    };

    // Filtra la lista en memoria por coincidencia en el nombre
    const filtrados = adicionales.filter((item) =>
        item.nombre.toLowerCase().includes(busqueda.toLowerCase())
    );
    if (cargando) return <LoadingSpinner mensaje="Cargando servicios adicionales..." />;

    return (
        <div className="space-y-6">
            {/* Encabezado y botón para registrar un nuevo adicional */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Servicios Adicionales
                    </h1>
                    <p className="text-sm text-slate-500">
                        Extras opcionales que los clientes pueden añadir a su cita
                    </p>
                </div>

                <Link to="/adicionales/nuevo" className={btnPrimario}>
                    <Plus className="h-4 w-4 shrink-0" />
                    <span>Nuevo Adicional</span>
                </Link>
            </div>

            {/* Barra de búsqueda */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                    placeholder="Buscar adicional..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="pl-9 bg-white shadow-2xs"
                />
            </div>

            {/* Tabla principal con el listado de servicios adicionales */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50/80">
                        <TableRow>
                            <TableHead>Nombre</TableHead>
                            <TableHead>Descripción</TableHead>
                            <TableHead>Precio</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filtrados.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                                    No hay servicios adicionales registrados.
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtrados.map((item) => (
                                <TableRow key={item.id} className="hover:bg-slate-50/60 transition-colors">
                                    <TableCell className="font-medium text-slate-900">{item.nombre}</TableCell>
                                    <TableCell className="text-slate-600 max-w-xs truncate">
                                        {item.descripcion || '—'}
                                    </TableCell>
                                    <TableCell className="font-semibold text-slate-900">
                                        {formatCurrency(item.precio)}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge activo={item.activo} />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="inline-flex items-center justify-end gap-2">
                                            <Link
                                                to={`/adicionales/${item.id}`}
                                                title="Ver detalle"
                                                className={btnIcono}
                                            >
                                                <Eye className="h-4 w-4" />
                                            </Link>
                                            <Link
                                                to={`/adicionales/${item.id}/editar`}
                                                title="Editar"
                                                className={btnIcono}
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Link>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => setSeleccionado(item)}
                                                title={item.activo ? 'Desactivar' : 'Activar'}
                                                className={`h-8 w-8 bg-white cursor-pointer ${
                                                    item.activo ? 'text-red-600' : 'text-emerald-600'
                                                }`}
                                            >
                                                <Power className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Modal de confirmación para activar o desactivar */}
            <ConfirmDialog
                open={Boolean(seleccionado)}
                onOpenChange={(open) => !open && setSeleccionado(null)}
                title={seleccionado?.activo ? 'Desactivar Adicional' : 'Activar Adicional'}
                description={`¿Deseas ${
                    seleccionado?.activo ? 'desactivar' : 'activar'
                } "${seleccionado?.nombre}"?`}
                confirmText={seleccionado?.activo ? 'Desactivar' : 'Activar'}
                variant={seleccionado?.activo ? 'destructive' : 'default'}
                loading={procesando}
                onConfirm={handleConfirmarEstado}
            />
        </div>
    );
}
