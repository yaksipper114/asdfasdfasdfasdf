import { useEffect, useState } from 'react'
import SiteHeader from "../components/SiteHeader";


const colleges = [
  "Carnegie Mellon",
  "Vanderbilt",
  "Duke",
  "UNC",
  "Georgia Tech",
  "UCLA",
  "Michigan",
]

function RotatingColleges({ items = colleges, interval = 1800 }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setI(v => (v + 1) % items.length), interval)
    return () => clearInterval(id)
  }, [items, interval])

  const current = items[i]
  return (
    <span className="relative inline-block">
      {/* subtle glow */}
      <span className="absolute inset-0 blur-sm opacity-30" style={{ color: '#0b63ff' }}>
        {current}
      </span>
      <span
        className="relative font-semibold"
        style={{ background: 'linear-gradient(90deg, var(--color-primary), var(--color-primary-2))', WebkitBackgroundClip: 'text', color: 'transparent' }}
      >
        {current}
      </span>
    </span>
  )
}

export default function App() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <SiteHeader variant="marketing" />


      {/* Hero */}
      <section className="py-20 bg-blue-grad">
        <div className="max-w-7xl mx-auto px-4 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-700">
              <span className="inline-block w-2 h-2 rounded-full" style={{ background: 'linear-gradient(90deg, var(--color-primary), var(--color-primary-2))' }} />
              $2.3M+ Merit Aid · CMU & Vanderbilt Admits
            </div>
            <h1 className="h1 mt-4">
              Built by students admitted to <RotatingColleges />
            </h1>
            <p className="p mt-4">
              Craft essays that punch, track applications, and unlock scholarships — with AI plus guidance from real admits.
            </p>
            <div className="mt-6 flex gap-3">
              <a href="/signup" className="btn btn-primary">Start Free Today →</a>
              <a href="#how" className="btn btn-outline">See How It Works</a>
            </div>
          </div>

          {/* Demo card placeholder (you’ll wire to your API in the next chunk) */}
          <div className="card">
            <div className="text-sm font-medium text-gray-700">Live Demo — Essay Preview (next chunk)</div>
            <div className="mt-3 h-40 rounded-xl border border-gray-200 bg-gray-50" />
            <button className="btn btn-primary mt-4 w-full">Get AI Preview</button>
          </div>
        </div>
      </section>

      {/* Why section */}
      <section id="how" className="py-16">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="h2 text-center">See Your Essays Transform</h2>
          <p className="p text-center mt-2">Choose a prompt, find your story, get real-time feedback.</p>
          <div className="grid md:grid-cols-3 gap-6 mt-10">
            {[
              { t: 'Choose College/Prompt', d: 'Select your target college and essay prompt to get started' },
              { t: 'Get Your Story', d: 'AI-powered questions help you craft your unique narrative' },
              { t: 'Feedback as you go', d: 'Real-time AI feedback helps perfect your essay' }
            ].map((x, i) => (
              <div key={i} className="card">
                <div className="text-lg font-semibold text-gray-900">{x.t}</div>
                <p className="p mt-2">{x.d}</p>
                <div className="mt-4 h-36 rounded-xl border border-gray-200" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-10">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl" style={{ background: 'linear-gradient(90deg, var(--color-primary), var(--color-primary-2))' }} />
            <span className="font-semibold">ReadyAdmit</span>
          </div>
          <div className="text-gray-600">© 2025 ReadyAdmit. All rights reserved.</div>
        </div>
      </footer>
    </div>
  )
}
// src/App.jsx
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import PricingPage from "./pages/PricingPage";
import SignInPage from "./pages/SignInPage";
import SignUpPage from "./pages/SignUpPage";

import DashboardOverview from "./pages/DashboardOverview";
import EssaysPage from "./pages/EssaysPage";
import ECsPage from "./pages/ECsPage";
import CounselorPage from "./pages/CounselorPage";
import ApplicationsPage from "./pages/ApplicationsPage";

export default function App() {
  return (
    <Router>
      <Routes>
        {/* Public pages */}
        <Route path="/" element={<Landing />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/signup" element={<SignUpPage />} />

        {/* Dashboard pages */}
        <Route path="/dashboard" element={<DashboardOverview />} />
        <Route path="/dashboard/essays" element={<EssaysPage />} />
        <Route path="/dashboard/ecs" element={<ECsPage />} />
        <Route path="/dashboard/counselor" element={<CounselorPage />} />
        <Route path="/dashboard/apps" element={<ApplicationsPage />} />
      </Routes>
    </Router>
  );
}
