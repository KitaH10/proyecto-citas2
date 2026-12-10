export function cn(...inputs) {
    return inputs
        .flat(Infinity)
        .filter((item) => typeof item === 'string' && item.trim() !== '')
        .join(' ');
}
