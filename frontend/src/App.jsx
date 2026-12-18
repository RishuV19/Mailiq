// src/App.jsx
// Root router: dedicated LandingPage at /, auth at /login, protected app at /dashboard.

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';

const ProtectedRoute = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#fafafb]">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-9 h-9 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
                    <p className="text-slate-500 text-sm font-medium">Loading session…</p>
                </div>
            </div>
        );
    }

    return user ? children : <Navigate to="/login" replace />;
};

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <DashboardPage />
                        </ProtectedRoute>
                    }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
