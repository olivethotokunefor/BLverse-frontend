import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import DramaDetails from './pages/DramaDetails';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Home from './pages/Home';
import Community from './pages/Community';
import BLDB from './pages/BLDB';
import WorksList from './pages/WorksList';
import WorkOverview from './pages/WorkOverview';
import WorkRead from './pages/WorkRead';
import WorksCreate from './pages/WorksCreate';
import News from './pages/News';
import EditorsPicks from './pages/EditorsPicks';
import ProfilePage from './pages/ProfilePage';
import EditProfilePage from './pages/EditProfilePage';
import MessagesInbox from './pages/MessagesInbox';
import ChatPage from './pages/ChatPage';
import ChatInfoPage from './pages/ChatInfoPage';
import UserSearchPage from './pages/UserSearchPage';
import DatabaseSetup from './pages/DatabaseSetup';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import CurrentlyReading from './pages/CurrentlyReading';
import BLCalendar from './pages/BLCalendar';
import Ships from './pages/Ships';
import BLRecommender from './pages/BLRecommender';
import Watchlist from './pages/Watchlist';
import BLBingo from './pages/BLBingo';
import WatchParty from './pages/WatchParty';

function LoadingSplash() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white text-gray-900 p-4">
      <div className="text-center space-y-3">
        <div className="w-8 h-8 mx-auto border-2 border-gray-200 border-t-rose rounded-full animate-spin" />
        <div className="text-2xl font-bold text-gray-900 tracking-tight">
          BLverse
        </div>
        <div className="text-sm text-gray-600">Loading...</div>
      </div>
    </div>
  );
}

function AuthGateLanding() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSplash />;
  return user ? <Navigate to="/home" replace /> : <Landing />;
}

function PublicOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSplash />;
  return user ? <Navigate to="/home" replace /> : children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AuthGateLanding />} />
          <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
          <Route path="/signup" element={<PublicOnly><Signup /></PublicOnly>} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<PublicOnly><ForgotPasswordPage /></PublicOnly>} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route
            path="/home"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community"
            element={
              <ProtectedRoute>
                <Community />
              </ProtectedRoute>
            }
          />
          <Route
            path="/feed"
            element={
              <ProtectedRoute>
                <Navigate to="/community" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bldb"
            element={
              <ProtectedRoute>
                <BLDB />
              </ProtectedRoute>
            }
          />
          <Route
            path="/fanfiction"
            element={
              <ProtectedRoute>
                <Navigate to="/works" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/works"
            element={
              <ProtectedRoute>
                <WorksList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/currently-reading"
            element={
              <ProtectedRoute>
                <CurrentlyReading />
              </ProtectedRoute>
            }
          />
          <Route
            path="/works/new"
            element={
              <ProtectedRoute>
                <WorksCreate />
              </ProtectedRoute>
            }
          />
          <Route
            path="/works/:workId"
            element={
              <ProtectedRoute>
                <WorkOverview />
              </ProtectedRoute>
            }
          />
          <Route
            path="/works/:workId/chapters/:chapterNumber"
            element={
              <ProtectedRoute>
                <WorkRead />
              </ProtectedRoute>
            }
          />
          <Route
            path="/watchlist"
            element={
              <ProtectedRoute>
                <Watchlist />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ships"
            element={
              <ProtectedRoute>
                <Ships />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recommender"
            element={
              <ProtectedRoute>
                <BLRecommender />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ai-chat"
            element={
              <ProtectedRoute>
                <BLRecommender />
              </ProtectedRoute>
            }
          />
          <Route
            path="/news"
            element={
              <ProtectedRoute>
                <News />
              </ProtectedRoute>
            }
          />
          <Route
            path="/calendar"
            element={
              <ProtectedRoute>
                <BLCalendar />
              </ProtectedRoute>
            }
          />
          <Route
            path="/editors-picks"
            element={
              <ProtectedRoute>
                <EditorsPicks />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bingo"
            element={
              <ProtectedRoute>
                <BLBingo />
              </ProtectedRoute>
            }
          />
          <Route
            path="/watchparty"
            element={
              <ProtectedRoute>
                <WatchParty />
              </ProtectedRoute>
            }
          />
          <Route
            path="/watchparty/:partyId"
            element={
              <ProtectedRoute>
                <WatchParty />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile/:userId"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings/profile"
            element={
              <ProtectedRoute>
                <EditProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/messages"
            element={
              <ProtectedRoute>
                <MessagesInbox />
              </ProtectedRoute>
            }
          />
          <Route
            path="/messages/:chatId"
            element={
              <ProtectedRoute>
                <ChatPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/messages/:chatId/info"
            element={
              <ProtectedRoute>
                <ChatInfoPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/search/users"
            element={
              <ProtectedRoute>
                <UserSearchPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/setup/database"
            element={
              <ProtectedRoute>
                <DatabaseSetup />
              </ProtectedRoute>
            }
          />
          <Route
  path="/bldb/:tmdbId"
  element={
    <ProtectedRoute>
      <DramaDetails />
    </ProtectedRoute>
  }
/>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
