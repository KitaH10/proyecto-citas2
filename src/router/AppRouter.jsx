import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { MainLayout } from '@/components/layout/MainLayout';

import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { UnauthorizedPage } from '@/pages/UnauthorizedPage';

const lazyNamed = (importFn, exportName) =>
    lazy(() => importFn().then((module) => ({ default: module[exportName] })));

const DashboardPage = lazyNamed(() => import('@/pages/DashboardPage'), 'DashboardPage');
const PerfilPage = lazyNamed(() => import('@/pages/perfil/PerfilPage'), 'PerfilPage');

const ServiciosListPage = lazyNamed(() => import('@/pages/servicios/ServiciosListPage'), 'ServiciosListPage');
const ServicioDetailPage = lazyNamed(() => import('@/pages/servicios/ServicioDetailPage'), 'ServicioDetailPage');
const ServicioFormPage = lazyNamed(() => import('@/pages/servicios/ServicioFormPage'), 'ServicioFormPage');

const AdicionalesListPage = lazyNamed(() => import('@/pages/adicionales/AdicionalesListPage'), 'AdicionalesListPage');
const AdicionalDetailPage = lazyNamed(() => import('@/pages/adicionales/AdicionalDetailPage'), 'AdicionalDetailPage');
const AdicionalFormPage = lazyNamed(() => import('@/pages/adicionales/AdicionalFormPage'), 'AdicionalFormPage');

const EmpleadosListPage = lazyNamed(() => import('@/pages/empleados/EmpleadosListPage'), 'EmpleadosListPage');
const EmpleadoFormPage = lazyNamed(() => import('@/pages/empleados/EmpleadoFormPage'), 'EmpleadoFormPage');

const HorariosListPage = lazyNamed(() => import('@/pages/horarios/HorariosListPage'), 'HorariosListPage');

const RestriccionesListPage = lazyNamed(() => import('@/pages/restricciones/RestriccionesListPage'), 'RestriccionesListPage');
const RestriccionFormPage = lazyNamed(() => import('@/pages/restricciones/RestriccionFormPage'), 'RestriccionFormPage');

const CitasListPage = lazyNamed(() => import('@/pages/citas/CitasListPage'), 'CitasListPage');
const CitaDetailPage = lazyNamed(() => import('@/pages/citas/CitaDetailPage'), 'CitaDetailPage');
const CitaFormPage = lazyNamed(() => import('@/pages/citas/CitaFormPage'), 'CitaFormPage');
const AgendaPage = lazyNamed(() => import('@/pages/citas/AgendaPage'), 'AgendaPage');
export function AppRouter() {
    return (
        <Suspense fallback={<LoadingSpinner mensaje="Cargando vista..." />}>
            <Routes>
                {/* Rutas públicas */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/unauthorized" element={<UnauthorizedPage />} />

                {/* Rutas autenticadas con Layout */}
                <Route
                    element={
                        <ProtectedRoute>
                            <MainLayout />
                        </ProtectedRoute>
                    }
                >
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/perfil" element={<PerfilPage />} />

                    {/* Servicios */}
                    <Route path="/servicios" element={<ServiciosListPage />} />
                    <Route path="/servicios/:id" element={<ServicioDetailPage />} />
                    <Route
                        path="/servicios/nuevo"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <ServicioFormPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/servicios/:id/editar"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <ServicioFormPage />
                            </ProtectedRoute>
                        }
                    />

                    {/* Servicios Adicionales */}
                    <Route
                        path="/adicionales"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <AdicionalesListPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/adicionales/:id"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <AdicionalDetailPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/adicionales/nuevo"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <AdicionalFormPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/adicionales/:id/editar"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <AdicionalFormPage />
                            </ProtectedRoute>
                        }
                    />

                    {/* Empleados */}
                    <Route
                        path="/empleados"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <EmpleadosListPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/empleados/nuevo"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <EmpleadoFormPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/empleados/:id/editar"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <EmpleadoFormPage />
                            </ProtectedRoute>
                        }
                    />

                    {/* Horarios de Atención */}
                    <Route
                        path="/horarios"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <HorariosListPage />
                            </ProtectedRoute>
                        }
                    />

                    {/* Restricciones de Horario */}
                    <Route
                        path="/restricciones"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <RestriccionesListPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/restricciones/nueva"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <RestriccionFormPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/restricciones/:id/editar"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                <RestriccionFormPage />
                            </ProtectedRoute>
                        }
                    />

                    {/* Citas y Agenda */}
                    <Route path="/citas" element={<CitasListPage />} />
                    <Route path="/citas/:id" element={<CitaDetailPage />} />
                    <Route
                        path="/citas/nueva"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR', 'EMPLEADO', 'CLIENTE']}>
                                <CitaFormPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/agenda"
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR', 'EMPLEADO']}>
                                <AgendaPage />
                            </ProtectedRoute>
                        }
                    />
                </Route>

                {/* Ruta por defecto */}
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
        </Suspense>
    );
}
