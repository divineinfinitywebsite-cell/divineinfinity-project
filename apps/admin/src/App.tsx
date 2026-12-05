import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SidebarProvider } from './context/SidebarContext';
import { AdminRoute } from './guards/AdminRoute';
import { Login } from './routes/Login';
import { Dashboard } from './routes/Dashboard';
import { Students } from './routes/Students';
import { StudentProfile } from './routes/StudentProfile';
import { StudentEdit } from './routes/StudentEdit';
import { Blogs } from './routes/Blogs';
import { BlogEdit } from './routes/BlogEdit';
import { Horoscopes } from './routes/Horoscopes';
import { Consultations } from './routes/Consultations';
import { ConsultationAvailability } from './routes/ConsultationAvailability';
import { ConsultationBookingDetail } from './routes/ConsultationBookingDetail';
import { LiveClasses } from './routes/LiveClasses';
import { ScheduleLiveClass } from './routes/ScheduleLiveClass';
import { Courses } from './routes/Courses';
import { Payments } from './routes/Payments';
import { PaymentDetail } from './routes/PaymentDetail';
import { Reports } from './routes/Reports';
import { CmsEnquiries } from './routes/CmsEnquiries';
import { Settings } from './routes/Settings';
import { PlaceholderSection } from './routes/PlaceholderSection';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <SidebarProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Protected Admin Routes */}
          <Route element={<AdminRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/students" element={<Students />} />
            <Route path="/students/:id" element={<StudentProfile />} />
            <Route path="/students/:id/edit" element={<StudentEdit />} />
            <Route path="/students/profile" element={<StudentProfile />} />
            <Route path="/students/edit" element={<StudentEdit />} />
            <Route path="/blogs" element={<Blogs />} />
            <Route path="/blogs/new" element={<BlogEdit />} />
            <Route path="/blogs/:id/edit" element={<BlogEdit />} />
            <Route path="/consultations" element={<Consultations />} />
            <Route path="/consultations/availability" element={<ConsultationAvailability />} />
            <Route path="/consultations/booking/:id" element={<ConsultationBookingDetail />} />
            <Route path="/consultations/booking" element={<ConsultationBookingDetail />} />
            <Route path="/live-classes" element={<LiveClasses />} />
            <Route path="/live-classes/schedule" element={<ScheduleLiveClass />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/payments/:id" element={<PaymentDetail />} />
            <Route
              path="/coupons"
              element={
                <PlaceholderSection
                  title="Coupons & Discounts"
                  subtitle="Create percentage or flat discount coupon codes with expiration dates and usage limits."
                  badge="Row 6.3"
                />
              }
            />
            <Route
              path="/carts-wishlists"
              element={
                <PlaceholderSection
                  title="Carts & Wishlists"
                  subtitle="Track active student carts, abandoned checkouts, and course wishlists."
                  badge="Row 6.6"
                />
              }
            />
            <Route path="/horoscopes" element={<Horoscopes />} />
            <Route
              path="/student-questions"
              element={
                <PlaceholderSection
                  title="Student Questions (Q&A)"
                  subtitle="Direct thread replies to student queries across course video lessons."
                  badge="Row 7"
                />
              }
            />
            <Route
              path="/announcements"
              element={
                <PlaceholderSection
                  title="Announcements"
                  subtitle="Broadcast updates and notifications across email, platform, and WhatsApp channels."
                  badge="Row 8"
                />
              }
            />
            <Route path="/settings" element={<Settings />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/cms-enquiries" element={<CmsEnquiries />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </SidebarProvider>
    </BrowserRouter>
  );
};
