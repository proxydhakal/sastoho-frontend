import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { authAPI, cartAPI } from '../../lib/api';
import { sessionManager } from '../../lib/sessionManager';
import { ROUTES } from '../../lib/constants';

export default function Login() {
  const location = useLocation();
  const successMessage = (location.state as { message?: string })?.message;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await authAPI.login(email, password);
      const user = response.data.user;
      
      // Get session ID BEFORE login() (login might clear it)
      const sessionId = sessionManager.hasSession() ? sessionManager.getSessionId() : null;
      
      // Login user first (sets authentication state)
      login(user);
      
      // Now merge cart if session existed
      if (sessionId) {
        try {
          const mergedCart = await cartAPI.mergeCart(sessionId);
          // Update cart in query cache with merged result
          queryClient.setQueryData(['cart'], mergedCart.data);
          queryClient.invalidateQueries({ queryKey: ['cart'] });
        } catch (mergeError: any) {
          // Log but don't fail login if merge fails
          console.error('Failed to merge cart:', mergeError);
          // Still invalidate cart to fetch user's cart
          queryClient.invalidateQueries({ queryKey: ['cart'] });
        } finally {
          // Clear session AFTER merge completes (success or failure)
          sessionManager.clearSession();
        }
      } else {
        // No session cart, just refresh user cart and clear session
        queryClient.invalidateQueries({ queryKey: ['cart'] });
        sessionManager.clearSession();
      }
      
      navigate(ROUTES.HOME);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 py-8">
      <div className="bg-white w-full max-w-md rounded-lg shadow-md p-6 md:p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Welcome Back</h1>
          <p className="text-gray-500 text-sm mt-1">Login to your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {successMessage && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
              {successMessage}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              placeholder="email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2A7B9B] focus:border-[#2A7B9B] outline-none"
              required
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <Link to="/auth/forgot-password" className="text-xs text-[#2A7B9B] hover:underline">
                Forgot?
              </Link>
            </div>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2A7B9B] focus:border-[#2A7B9B] outline-none"
              required
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#2A7B9B] text-white font-semibold py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="text-center mt-4">
          <Link to={ROUTES.REGISTER} className="text-sm text-gray-600 hover:text-[#2A7B9B] transition">
            Don't have an account? Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
