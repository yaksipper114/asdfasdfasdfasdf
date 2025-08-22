import Pricing from '../components/Pricing'
import Footer from '../components/Footer'

function SimpleNavbar() {
  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl" style={{ backgroundColor: '#0b63ff' }} />
          <span className="font-semibold text-gray-900">ReadyAdmit</span>
        </a>
        <nav className="hidden md:flex items-center gap-6">
          <a href="/signin" className="hover:text-gray-900 text-gray-700">Sign In</a>
          <a href="/signup" className="btn btn-primary">Sign Up</a>
        </nav>
      </div>
    </header>
  )
}

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white">
      <SimpleNavbar />
      <Pricing />
      <Footer />
    </div>
  )
}
