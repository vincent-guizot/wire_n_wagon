import React from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import Navbar from '../components/Navbar.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';

import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import Unauthorized from '../pages/Unauthorized.jsx';
import Home from '../pages/Home.jsx';

import ClientDashboard from '../pages/dashboards/ClientDashboard.jsx';
import CourierDashboard from '../pages/dashboards/CourierDashboard.jsx';
import AdminDashboard from '../pages/dashboards/AdminDashboard.jsx';
import SupervisorDashboard from '../pages/dashboards/SupervisorDashboard.jsx';
import ManagerDashboard from '../pages/dashboards/ManagerDashboard.jsx';
import OwnerDashboard from '../pages/dashboards/OwnerDashboard.jsx';

const DashboardDispatcher = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/dashboard/${user.role}`} replace />;
};

const RootLayout = () => (
  <div
    className="min-h-screen flex flex-col font-serif bg-[#f5f1ea] text-[#1c140d]"
    style={{
      backgroundImage: `linear-gradient(rgba(245, 241, 234, 0.95), rgba(245, 241, 234, 0.97)), url('/parchment-paper.png')`,
    }}
  >
    <Navbar />
    <main className="flex-1">
      <Outlet />
    </main>
    <footer className="bg-[#0e221b] text-[#c9bfa8] border-t-2 border-[#b58c42] py-4 text-center text-xs font-mono">
      <div className="font-heading tracking-widest text-[#ecd89f] font-bold">
        WIRE &amp; WAGON · EXPEDITION FREIGHT &amp; TELEGRAPH NETWORKS · 1900
      </div>
      <div className="text-[10px] text-[#8e8470] mt-1 font-serif">
        Neon PostgreSQL 17 · Sequelize ORM · Express ESM · React + Vite · Tailwind CSS v4
      </div>
    </footer>
  </div>
);

export const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Register /> },
  { path: '/unauthorized', element: <Unauthorized /> },
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'dashboard', element: <DashboardDispatcher /> },
      { path: 'dashboard/client', element: <ProtectedRoute allowedRoles={['client']}><ClientDashboard /></ProtectedRoute> },
      { path: 'dashboard/courier', element: <ProtectedRoute allowedRoles={['courier']}><CourierDashboard /></ProtectedRoute> },
      { path: 'dashboard/admin', element: <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute> },
      { path: 'dashboard/supervisor', element: <ProtectedRoute allowedRoles={['supervisor']}><SupervisorDashboard /></ProtectedRoute> },
      { path: 'dashboard/manager', element: <ProtectedRoute allowedRoles={['manager']}><ManagerDashboard /></ProtectedRoute> },
      { path: 'dashboard/owner', element: <ProtectedRoute allowedRoles={['owner']}><OwnerDashboard /></ProtectedRoute> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

export default router;
