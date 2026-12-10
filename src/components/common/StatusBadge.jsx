import { Badge } from '@/components/ui/badge';

export function StatusBadge({ activo }) {
    return activo ? (
        <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-200">
            Activo
        </Badge>
    ) : (
        <Badge variant="secondary" className="bg-slate-100 text-slate-600 hover:bg-slate-100">
            Inactivo
        </Badge>
    );
}

export function CitaStatusBadge({ estado }) {
    const clave = String(estado || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .trim()
        .replace(/\s+/g, '_');

    const estilos = {
        PENDIENTE: 'bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100',
        CONFIRMADA: 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100',
        EN_PROCESO: 'bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100',
        COMPLETADA: 'bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
        CANCELADA: 'bg-red-100 text-red-800 border-red-200 hover:bg-red-100',
        NO_ASISTIO: 'bg-slate-200 text-slate-700 border-slate-300 hover:bg-slate-200',
    };

    return (
        <Badge className={estilos[clave] || 'bg-slate-100 text-slate-800'}>
            {String(estado || '').replace(/_/g, ' ')}
        </Badge>
    );
}
