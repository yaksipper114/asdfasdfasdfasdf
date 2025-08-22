export default function Footer() {
  return (
    <footer className="bg-gray-50 py-10 border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between gap-6">
        <div>
          <h3 className="font-semibold text-gray-900">ReadyAdmit</h3>
          <p className="text-gray-600 mt-2 text-sm">
            The all-in-one college admissions platform built by students for students.
          </p>
        </div>
        <div className="flex gap-8">
          <div>
            <h4 className="font-semibold text-gray-900 mb-2">Quick Access</h4>
            <ul className="space-y-1 text-sm text-gray-600">
              <li><a href="/signin">Sign In</a></li>
              <li><a href="/signup">Sign Up</a></li>
              <li><a href="/support">Support</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-gray-900 mb-2">Legal</h4>
            <ul className="space-y-1 text-sm text-gray-600">
              <li><a href="/privacy">Privacy Policy</a></li>
              <li><a href="/terms">Terms of Use</a></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="text-center text-xs text-gray-500 mt-8">
        © {new Date().getFullYear()} ReadyAdmit. All rights reserved.
      </div>
    </footer>
  );
}
