import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ mensaje = 'Cargando información...' }) {
    return (
        <div className="flex flex-col items-center justify-center py-12 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-slate-900 mb-3" />
            <p className="text-sm font-medium">{mensaje}</p>
        </div>
    );
}
