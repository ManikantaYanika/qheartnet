import { lazy, Suspense, type ComponentType } from "react";
import { createBrowserRouter } from "react-router";

import AppLayout from "./components/layout/AppLayout";
import { RequireAuth } from "./components/layout/RequireAuth";
import RootLayout from "./components/layout/RootLayout";
import { PageSkeleton } from "./components/ui/Feedback";
import { ForgotPasswordPage, LoginPage, ResetPasswordPage, SignupPage } from "./pages/AuthPages";
import LandingPage from "./pages/LandingPage";
import NotFoundPage from "./pages/NotFoundPage";
import AboutPage from "./pages/site/AboutPage";
import DatasetPage from "./pages/site/DatasetPage";
import HowItWorksPage from "./pages/site/HowItWorksPage";
import ResponsibleUsePage from "./pages/site/ResponsibleUsePage";
import ResultsPage from "./pages/site/ResultsPage";

// Platform pages load on demand so the landing page stays light.
function page(load: () => Promise<{ default: ComponentType }>) {
  const Page = lazy(load);
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Page />
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: "/", element: <LandingPage /> },
      { path: "/about", element: <AboutPage /> },
      { path: "/how-it-works", element: <HowItWorksPage /> },
      { path: "/results", element: <ResultsPage /> },
      { path: "/dataset", element: <DatasetPage /> },
      { path: "/responsible-use", element: <ResponsibleUsePage /> },
      { path: "/login", element: <LoginPage /> },
      { path: "/signup", element: <SignupPage /> },
      { path: "/forgot-password", element: <ForgotPasswordPage /> },
      { path: "/reset-password", element: <ResetPasswordPage /> },
      {
        path: "/app",
        element: <RequireAuth><AppLayout /></RequireAuth>,
        children: [
          { index: true, element: page(() => import("./pages/DashboardPage")) },
          { path: "predict", element: page(() => import("./pages/PredictPage")) },
          { path: "history", element: page(() => import("./pages/HistoryPage")) },
          { path: "architecture", element: page(() => import("./pages/ArchitecturePage")) },
          { path: "performance", element: page(() => import("./pages/PerformancePage")) },
          { path: "research", element: page(() => import("./pages/ResearchPage")) },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
