import { ComponentType } from 'react';
import { Navigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';

// Wraps a screen so it is only reachable when signed in
export function requireAuth(Screen: ComponentType) {
  return function Protected() {
    const { user } = useAuth();
    if (!user) return <Navigate to="/login" replace />;
    return <Screen />;
  };
}
