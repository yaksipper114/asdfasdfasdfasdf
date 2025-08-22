// client/src/components/SiteHeader.jsx
import { Link } from "react-router-dom";

export default function SiteHeader({ rightSlot = null }) {
  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Brand -> dashboard; square logo */}
        <Link to="/dashboard" className="flex items-center gap-2">
          <img
            src="/logo.svg"
            alt="ReadyAdmit"
            className="w-8 h-8"   // square (no rounded classes)
            width={32}
            height={32}
          />
          <span className="font-semibold">ReadyAdmit</span>
        </Link>

        {/* Optional right-side content (search, auth, etc.) */}
        <div className="hidden md:flex items-center gap-6">
          {rightSlot}
        </div>
      </div>
    </header>
  );
}
