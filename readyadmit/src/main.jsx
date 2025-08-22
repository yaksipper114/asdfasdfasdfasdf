// client/src/main.jsx
import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";

const Landing = lazy(() => import("./pages/Landing.jsx"));
const DashboardOverview = lazy(() => import("./pages/DashboardOverview.jsx"));
const EssaysPage = lazy(() => import("./pages/EssaysPage.jsx"));
const ECsPage = lazy(() => import("./pages/ECsPage.jsx"));
const CounselorPage = lazy(() => import("./pages/CounselorPage.jsx"));
const ApplicationsPage = lazy(() => import("./pages/ApplicationsPage.jsx"));
const ApplicationWorkspace = lazy(() => import("./pages/ApplicationWorkspace.jsx"));
const PricingPage = lazy(() => import("./pages/PricingPage.jsx"));
const SignIn = lazy(() => import("./pages/SignIn.jsx"));
const SignUp = lazy(() => import("./pages/SignUp.jsx"));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Suspense fallback={<div className="p-6">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/dashboard" element={<DashboardOverview />} />
          <Route path="/essays" element={<EssaysPage />} />
          <Route path="/ecs" element={<ECsPage />} />
          <Route path="/counselor" element={<CounselorPage />} />
          <Route path="/applications" element={<ApplicationsPage />} />
          {/* Workspace route MUST be here */}
          <Route path="/applications/:id" element={<ApplicationWorkspace />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />

          {/* Fallback */}
          <Route path="*" element={<div className="p-6">Not Found</div>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </StrictMode>
);
