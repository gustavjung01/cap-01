/**
 * Định nghĩa tất cả routes của app.
 * Mỗi page được lazy-load riêng -> giảm bundle size ban đầu.
 */
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { AppLayout, LessonAccessGuard } from '@shared/components';
import AppAuthGate from '@shared/components/AppAuthGate';

// --- Admin ---
const AdminDashboardPage = lazy(() => import('@student/pages/AdminDashboardPage').then(m => ({ default: m.AdminDashboardPage })));
const RootLandingPage = lazy(() => import('../pages/RootLandingPage').then(m => ({ default: m.RootLandingPage })));
const PricingPage = lazy(() => import('@student/pages/PricingPage').then(m => ({ default: m.PricingPage })));
const LicenseActivationPage = lazy(() => import('@student/pages/LicenseActivationPage').then(m => ({ default: m.LicenseActivationPage })));

// --- Student pages ---
const HomePage = lazy(() => import('@student/pages/HomePage').then(m => ({ default: m.HomePage })));
const SubjectPage = lazy(() => import('@student/pages/SubjectPage').then(m => ({ default: m.SubjectPage })));
const LessonsPage = lazy(() => import('@student/pages/LessonsPage').then(m => ({ default: m.LessonsPage })));
const LessonDetailPage = lazy(() => import('@student/pages/LessonDetailPage').then(m => ({ default: m.LessonDetailPage })));
const PracticePage = lazy(() => import('@student/pages/PracticePage').then(m => ({ default: m.PracticePage })));
const ResultPage = lazy(() => import('@student/pages/ResultPage').then(m => ({ default: m.ResultPage })));
const QuizPage = lazy(() => import('@student/pages/QuizPage').then(m => ({ default: m.QuizPage })));
const ProgressPage = lazy(() => import('@student/pages/ProgressPage').then(m => ({ default: m.ProgressPage })));
const BadgePage = lazy(() => import('@student/pages/BadgePage').then(m => ({ default: m.BadgePage })));
const LeaderboardPage = lazy(() => import('@student/pages/LeaderboardPage').then(m => ({ default: m.LeaderboardPage })));
const MatchGamePage = lazy(() => import('@student/pages/MatchGamePage').then(m => ({ default: m.MatchGamePage })));
const MiniGameHubPage = lazy(() => import('@student/pages/MiniGameHubPage').then(m => ({ default: m.MiniGameHubPage })));
const WordScramblePage = lazy(() => import('@student/pages/WordScramblePage').then(m => ({ default: m.WordScramblePage })));
const SpeedQuizPage = lazy(() => import('@student/pages/SpeedQuizPage').then(m => ({ default: m.SpeedQuizPage })));
const TrueFalseBlitzPage = lazy(() => import('@student/pages/TrueFalseBlitzPage').then(m => ({ default: m.TrueFalseBlitzPage })));
const FillBlankPage = lazy(() => import('@student/pages/FillBlankPage').then(m => ({ default: m.FillBlankPage })));
const QuickMathRushPage = lazy(() => import('@student/pages/QuickMathRushPage').then(m => ({ default: m.QuickMathRushPage })));
const PreGradeMiniGamesPage = lazy(() => import('@student/pages/PreGradeMiniGamesPage').then(m => ({ default: m.PreGradeMiniGamesPage })));
const DailyChallengePage = lazy(() => import('@student/pages/DailyChallengePage').then(m => ({ default: m.DailyChallengePage })));
const DrawingPage = lazy(() => import('@student/pages/DrawingPage').then(m => ({ default: m.DrawingPage })));
const AchievementPage = lazy(() => import('@student/pages/AchievementPage').then(m => ({ default: m.AchievementPage })));
const TtsSettingsPage = lazy(() => import('@student/pages/TtsSettingsPage').then(m => ({ default: m.TtsSettingsPage })));
const DesktopAudioManagementPage = lazy(() => import('@student/pages/DesktopAudioManagementPage').then(m => ({ default: m.DesktopAudioManagementPage })));
const MemoryRoomPage = lazy(() => import('@student/pages/MemoryRoomPage').then(m => ({ default: m.MemoryRoomPage })));
const AvatarShopPage = lazy(() => import('@student/pages/AvatarShopPage').then(m => ({ default: m.AvatarShopPage })));
const CompetitionPage = lazy(() => import('@student/pages/CompetitionPage').then(m => ({ default: m.CompetitionPage })));
const PwaSettingsPage = lazy(() => import('@student/pages/PwaSettingsPage').then(m => ({ default: m.PwaSettingsPage })));
const SettingsPage = lazy(() => import('@student/pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const SmartReviewPage = lazy(() => import('@student/pages/SmartReviewPage').then(m => ({ default: m.SmartReviewPage })));
const CurriculumPage = lazy(() => import('@student/pages/CurriculumPage').then(m => ({ default: m.CurriculumPage })));
const LearningAssistantPage = lazy(() => import('@student/pages/LearningAssistantPage').then(m => ({ default: m.LearningAssistantPage })));
const MindMapPage = lazy(() => import('@student/pages/MindMapPage').then(m => ({ default: m.MindMapPage })));
const ProfileSwitcherPage = lazy(() => import('@student/pages/ProfileSwitcherPage').then(m => ({ default: m.ProfileSwitcherPage })));
const LicenseStatusPage = lazy(() => import('@student/pages/LicenseStatusPage').then(m => ({ default: m.LicenseStatusPage })));
const AnalyticsDashboardPage = lazy(() => import('@student/pages/AnalyticsDashboardPage').then(m => ({ default: m.AnalyticsDashboardPage })));
const ThemePage = lazy(() => import('@student/pages/ThemePage').then(m => ({ default: m.ThemePage })));

// --- Parent / Content ---
const ParentPage = lazy(() => import('@parent/pages/ParentPage').then(m => ({ default: m.ParentPage })));
const DataPage = lazy(() => import('@content/pages/DataPage').then(m => ({ default: m.DataPage })));

// --- Fallback UI khi đang tải trang ---
function PageSkeleton() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 40, height: 40, borderRadius: '50%', border: '4px solid #E5E7EB', borderTopColor: '#6366F1', animation: 'spin 0.8s linear infinite' }} />
    </div>
  );
}

interface AppRoutesProps {
  AdminGate: React.ComponentType<{ children: React.ReactNode }>;
  AdminErrorBoundary: React.ComponentType<{ children: React.ReactNode }>;
}

function LessonDetailRouteElement() {
  const { lessonId } = useParams<{ lessonId: string }>();
  return (
    <LessonAccessGuard>
      <LessonDetailPage key={`lesson-detail-${lessonId || 'unknown'}`} />
    </LessonAccessGuard>
  );
}

function LessonPracticeRouteElement() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') || 'practice_5';

  return (
    <LessonAccessGuard>
      <PracticePage key={`lesson-practice-${lessonId || 'unknown'}-${mode}`} />
    </LessonAccessGuard>
  );
}

function LessonResultRouteElement() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const [searchParams] = useSearchParams();
  const setId = searchParams.get('setId') || 'none';

  return (
    <LessonAccessGuard>
      <ResultPage key={`lesson-result-${lessonId || 'unknown'}-${setId}`} />
    </LessonAccessGuard>
  );
}

export function AppRoutes({ AdminGate, AdminErrorBoundary }: AppRoutesProps) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Routes>
        <Route path="/" element={<RootLandingPage />} />
        <Route
          path="/admin"
          element={
            <AdminGate>
              <AdminErrorBoundary>
                <AdminDashboardPage />
              </AdminErrorBoundary>
            </AdminGate>
          }
        />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/license/activate" element={<LicenseActivationPage />} />
        <Route
          path="/home"
          element={
            <AppAuthGate>
              <AppLayout>
                <HomePage />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/subjects"
          element={
            <AppAuthGate>
              <AppLayout>
                <SubjectPage />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/lessons"
          element={
            <AppAuthGate>
              <AppLayout>
                <LessonsPage />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/lessons/:lessonId"
          element={
            <AppAuthGate>
              <AppLayout>
                <LessonDetailRouteElement />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/lessons/:lessonId/practice"
          element={
            <AppAuthGate>
              <AppLayout>
                <LessonPracticeRouteElement />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/lessons/:lessonId/result"
          element={
            <AppAuthGate>
              <AppLayout>
                <LessonResultRouteElement />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/practice"
          element={
            <AppAuthGate>
              <AppLayout>
                <PracticePage />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/result"
          element={
            <AppAuthGate>
              <AppLayout>
                <ResultPage />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/quiz"
          element={
            <AppAuthGate>
              <AppLayout>
                <QuizPage />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/progress"
          element={
            <AppAuthGate>
              <AppLayout>
                <ProgressPage />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/badges"
          element={
            <AppAuthGate>
              <AppLayout>
                <BadgePage />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <AppAuthGate>
              <AppLayout>
                <LeaderboardPage />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/games"
          element={
            <AppAuthGate>
              <AppLayout>
                <MatchGamePage />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route
          path="/mini-games"
          element={
            <AppAuthGate>
              <AppLayout>
                <MiniGameHubPage />
              </AppLayout>
            </AppAuthGate>
          }
        />
        <Route path="/word-scramble" element={<WordScramblePage />} />
        <Route path="/speed-quiz" element={<SpeedQuizPage />} />
        <Route path="/true-false-blitz" element={<TrueFalseBlitzPage />} />
        <Route path="/fill-blank" element={<FillBlankPage />} />
        <Route path="/quick-math-rush" element={<QuickMathRushPage />} />
        <Route path="/pre-grade-mini-games" element={<PreGradeMiniGamesPage />} />
        <Route path="/daily" element={<DailyChallengePage />} />
        <Route path="/draw" element={<DrawingPage />} />
        <Route path="/achievements" element={<AchievementPage />} />
        <Route path="/tts-settings" element={<TtsSettingsPage />} />
        <Route path="/desktop-audio" element={<DesktopAudioManagementPage />} />
        <Route path="/memory-room" element={<MemoryRoomPage />} />
        <Route path="/avatar-shop" element={<AvatarShopPage />} />
        <Route path="/competition" element={<CompetitionPage />} />
        <Route path="/pwa-settings" element={<PwaSettingsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/smart-review" element={<SmartReviewPage />} />
        <Route path="/curriculum" element={<CurriculumPage />} />
        <Route path="/learning-assistant" element={<LearningAssistantPage />} />
        <Route path="/mind-map" element={<MindMapPage />} />
        <Route path="/profile-switcher" element={<ProfileSwitcherPage />} />
        <Route path="/license-status" element={<LicenseStatusPage />} />
        <Route path="/analytics" element={<AnalyticsDashboardPage />} />
        <Route path="/theme" element={<ThemePage />} />
        <Route path="/parent" element={<ParentPage />} />
        <Route path="/data" element={<DataPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
