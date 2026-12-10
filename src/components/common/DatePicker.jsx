import { useState } from 'react';
import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar as CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export function DatePicker({
    value,
    onChange,
    placeholder = 'dd/mm/aaaa',
    minDate,
    disabled = false,
    className,
    id,
}) {
    // Controla la apertura del popover para cerrarlo automáticamente al elegir un día
    const [abierto, setAbierto] = useState(false);

    // Convierte el string "YYYY-MM-DD" del estado a objeto Date local sin desfases de zona horaria
    const fechaSeleccionada = (() => {
        if (!value) return undefined;
        const parsed = parseISO(String(value).split('T')[0]);
        return isValid(parsed) ? parsed : undefined;
    })();

    // Convierte minDate ("YYYY-MM-DD") a objeto Date si se indicó restricción de fecha mínima
    const fechaMinima = (() => {
        if (!minDate) return undefined;
        const parsed = parseISO(String(minDate).split('T')[0]);
        return isValid(parsed) ? parsed : undefined;
    })();

    // Al seleccionar una fecha en el calendario, la devuelve como "YYYY-MM-DD" y cierra el menú
    const handleSelect = (date) => {
        if (!date) return;
        onChange?.(format(date, 'yyyy-MM-dd'));
        setAbierto(false);
    };

    return (
        <Popover open={abierto} onOpenChange={setAbierto}>
            <PopoverTrigger
                id={id}
                type="button"
                disabled={disabled}
                className={cn(
                    'flex h-9 w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-2xs transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-950/10 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer',
                    !fechaSeleccionada && 'text-slate-400',
                    className
                )}
            >
                <span>
                    {fechaSeleccionada
                        ? format(fechaSeleccionada, 'dd/MM/yyyy', { locale: es })
                        : placeholder}
                </span>
                <CalendarIcon className="h-4 w-4 text-slate-500 shrink-0 ml-2" />
            </PopoverTrigger>

            <PopoverContent className="w-auto p-0 bg-white border-slate-200 shadow-lg" align="start">
                <Calendar
                    mode="single"
                    selected={fechaSeleccionada}
                    onSelect={handleSelect}
                    locale={es}
                    disabled={(date) => (fechaMinima ? date < fechaMinima : false)}
                    initialFocus
                />
            </PopoverContent>
        </Popover>
    );
}
