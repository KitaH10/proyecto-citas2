import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function MainLayout() {
    return (
        <div
            className="relative min-h-screen flex flex-col bg-cover bg-center bg-fixed bg-no-repeat text-slate-900"
            style={{ backgroundImage: `url('${import.meta.env.BASE_URL}images/fondo-login.webp')` }}
        >
            {/* Filtro blanco translúcido con desenfoque (blur) */}
            <div className="fixed inset-0 bg-white/25 backdrop-blur-sm pointer-events-none" />

            {/* Enlace rápido de accesibilidad para navegación con teclado */}
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:rounded-md"
            >
                Saltar al contenido principal
            </a>
            {/* Contenido principal por encima del filtro */}
            <div className="relative z-10 flex flex-col min-h-screen">
                <Navbar />
                <main id="main-content" tabIndex={-1} className="flex-1 container mx-auto px-4 py-6 outline-none">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
