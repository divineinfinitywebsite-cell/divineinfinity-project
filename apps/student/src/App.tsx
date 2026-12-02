import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './guards/ProtectedRoute';
import { Login } from './routes/Login';
import { VerifyMagicLink } from './routes/VerifyMagicLink';
import { Onboarding } from './routes/Onboarding';
import { Dashboard } from './routes/Dashboard';
import { Consultations } from './routes/Consultations';
import { MyCourses } from './routes/MyCourses';
import { Learn } from './routes/Learn';
import { Certificates } from './routes/Certificates';
import { Payments } from './routes/Payments';
import { Profile } from './routes/Profile';
import { LiveSessions } from './routes/LiveSessions';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/verify-magic-link" element={<VerifyMagicLink />} />

        {/* Protected Student Portal Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/consultations" element={<Consultations />} />
          <Route path="/consultation" element={<Navigate to="/consultations" replace />} />
          <Route path="/my-courses" element={<MyCourses />} />
          <Route path="/live-sessions" element={<LiveSessions />} />
          <Route path="/learn/:courseId" element={<Learn />} />
          <Route path="/certificates" element={<Certificates />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
