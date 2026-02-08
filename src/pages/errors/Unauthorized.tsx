import { Link } from 'react-router-dom';
import { ROUTES } from '../../lib/constants';
import { useAuthStore } from '../../store/authStore';

export default function Unauthorized() {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="flex-1 flex items-center justify-center p-6 py-12">
      <div className="text-center max-w-md">
        <div className="mb-8">
          <div className="flex justify-center mb-4">
            <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center">
              <svg
                className="w-12 h-12 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Unauthorized Access</h1>
          <p className="text-gray-600">
            {isAuthenticated
              ? "You don't have permission to access this page."
              : 'Please login to access this page.'}
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          {!isAuthenticated ? (
            <Link
              to={ROUTES.LOGIN}
              className="bg-[#2A7B9B] text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
            >
              Go to Login
            </Link>
          ) : (
            <Link
              to={ROUTES.HOME}
              className="bg-[#2A7B9B] text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
            >
              Go to Home
            </Link>
          )}
          <button
            onClick={() => window.history.back()}
            className="bg-gray-200 text-gray-800 px-6 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
          >
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
