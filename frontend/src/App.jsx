import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ProtectedRoute, PublicOnlyRoute } from './components/auth/RouteGuards.jsx';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { SubjectsPage } from './pages/SubjectsPage.jsx';
import { SubjectDetailPage } from './pages/SubjectDetailPage.jsx';
import { StudyPlannerPage } from './pages/StudyPlannerPage.jsx';
import { AiTutorPage } from './pages/AiTutorPage.jsx';
import { QuizzesPage } from './pages/QuizzesPage.jsx';
import { NotesPage } from './pages/NotesPage.jsx';
import { FlashcardsPage } from './pages/FlashcardsPage.jsx';
import { ProgressPage } from './pages/ProgressPage.jsx';
import { FocusTimerPage } from './pages/FocusTimerPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public authentication routes */}
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicOnlyRoute>
                <ForgotPasswordPage />
              </PublicOnlyRoute>
            }
          />

          {/* Protected application routes */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<DashboardPage />} />
            <Route path="/subjects" element={<SubjectsPage />} />
            <Route path="/subjects/:id" element={<SubjectDetailPage />} />
            <Route path="/planner" element={<StudyPlannerPage />} />
            <Route path="/tutor" element={<AiTutorPage />} />
            <Route path="/quizzes" element={<QuizzesPage />} />
            <Route path="/notes" element={<NotesPage />} />
            <Route path="/flashcards" element={<FlashcardsPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/focus" element={<FocusTimerPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
