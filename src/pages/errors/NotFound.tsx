import { Link } from 'react-router-dom';
import { ROUTES } from '../../lib/constants';

export default function NotFound() {
  return (
    <div className="flex-1 flex items-center justify-center p-6 py-12">
      <div className="text-center max-w-md">
        <div className="mb-8">
          <h1 className="text-9xl font-black text-[#2A7B9B] mb-4">404</h1>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Page Not Found</h2>
          <p className="text-gray-600">
            The page you're looking for doesn't exist or has been moved.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to={ROUTES.HOME}
            className="bg-[#2A7B9B] text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
          >
            Go to Home
          </Link>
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
