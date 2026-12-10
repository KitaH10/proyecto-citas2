export function formatCurrency(amount) {
    const num = Number(amount) || 0;
    return new Intl.NumberFormat('es-CR', {
        style: 'currency',
        currency: 'CRC',
        minimumFractionDigits: 0,
    }).format(num);
}

export function formatDate(dateString) {
    if (!dateString) return '—';
    // Evita desfase de zona horaria cuando viene solo YYYY-MM-DD
    const soloFecha = String(dateString).split('T')[0];
    const partes = soloFecha.split('-');
    if (partes.length === 3) {
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('es-CR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    }).format(date);
}

export function formatTime(timeString) {
    if (!timeString) return '';
    const str = String(timeString);
    // Si viene en formato ISO (ej. "1970-01-01T09:00:00.000Z")
    if (str.includes('T')) {
        return str.split('T')[1].slice(0, 5);
    }
    return str.slice(0, 5);
}

export function formatDuration(minutes) {
    const mins = Number(minutes) || 0;
    if (mins < 60) return `${mins} min`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs} h ${rem} min` : `${hrs} h`;
}

export function formatFullName(usuario) {
    if (!usuario) return 'Sin nombre';
    return [usuario.nombre, usuario.primerApellido, usuario.segundoApellido]
        .filter(Boolean)
        .join(' ');
}
