import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AppLayout from './components/AppLayout';

import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Milestones from './pages/Milestones';
import MilestoneForm from './pages/MilestoneForm';
import MilestoneDetail from './pages/MilestoneDetail';
import Upload from './pages/Upload';
import Analytics from './pages/Analytics';
import Profile from './pages/Profile';
import Documents from './pages/Documents';
import Upcoming from './pages/Upcoming';
import NotFound from './pages/NotFound';
import PublicProfile from './pages/PublicProfile';

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <Login />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/signup"
              element={
                <PublicOnlyRoute>
                  <Signup />
                </PublicOnlyRoute>
              }
            />

            <Route path="/u/:shareId" element={<PublicProfile />} />

            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/milestones" element={<Milestones />} />
              <Route path="/milestones/new" element={<MilestoneForm />} />
              <Route path="/milestones/:id" element={<MilestoneDetail />} />
              <Route path="/milestones/:id/edit" element={<MilestoneForm />} />
              <Route path="/upload" element={<Upload />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/upcoming" element={<Upcoming />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
