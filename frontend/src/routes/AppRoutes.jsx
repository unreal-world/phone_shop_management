import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';
import RoleRoute from './RoleRoute';

import HomePage from '../pages/HomePage';
import CartPage from '../pages/CartPage';
import MyOrdersPage from '../pages/MyOrdersPage';
import ProfilePage from '../pages/ProfilePage';

import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';

import ProductFormPage from '../pages/admin/ProductFormPage';
import AdminOrdersPage from '../pages/admin/AdminOrdersPage';
import StatisticsPage from '../pages/admin/StatisticsPage';
import StaffManagementPage from '../pages/admin/StaffManagementPage';
import AdminChatPage from '../pages/admin/AdminChatPage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Authenticated */}
      <Route
        path="/cart"
        element={
          <ProtectedRoute>
            <CartPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-orders"
        element={
          <ProtectedRoute>
            <MyOrdersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Admin & Staff */}
      <Route
        path="/admin/orders"
        element={
          <RoleRoute allowedRoles={['ADMIN', 'STAFF']}>
            <AdminOrdersPage />
          </RoleRoute>
        }
      />
      <Route
        path="/admin/chat"
        element={
          <RoleRoute allowedRoles={['ADMIN', 'STAFF']}>
            <AdminChatPage />
          </RoleRoute>
        }
      />

      {/* Admin only */}
      <Route
        path="/admin/products/add"
        element={
          <AdminRoute>
            <ProductFormPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/products/edit/:id"
        element={
          <AdminRoute>
            <ProductFormPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/statistics"
        element={
          <AdminRoute>
            <StatisticsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/staff"
        element={
          <AdminRoute>
            <StaffManagementPage />
          </AdminRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
