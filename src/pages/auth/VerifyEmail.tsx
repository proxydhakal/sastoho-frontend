import { useEffect, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { authAPI } from '../../lib/api';
import { ROUTES } from '../../lib/constants';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Invalid or missing verification link.');
      return;
    }
    authAPI
      .verifyEmail(token)
      .then((res: any) => {
        setStatus('success');
        setMessage(res?.data?.msg || 'Email verified successfully. You can now log in.');
      })
      .catch((err: any) => {
        setStatus('error');
        setMessage(err.response?.data?.detail || 'Invalid or expired verification link.');
      });
  }, [token]);

  if (status === 'loading') {
    return (
      <div className="flex-1 flex items-center justify-center p-6 py-12">
        <div className="bg-white w-full max-w-md rounded-lg shadow-md p-8 md:p-12">
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-12 h-12 border-4 border-[#2A7B9B] border-t-transparent rounded-full animate-spin" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Verifying your email...</h2>
            <p className="text-gray-600 text-sm">Please wait a moment.</p>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="flex-1 flex items-center justify-center p-6 py-12">
        <div className="bg-white w-full max-w-md rounded-lg shadow-md p-8 md:p-12">
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <div className="p-4 bg-green-100 rounded-full">
                <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Email Verified!</h2>
            <p className="text-gray-600 text-sm">{message}</p>
            <div className="pt-4">
              <Link
                to={ROUTES.LOGIN}
                className="inline-block w-full bg-[#2A7B9B] text-white font-semibold py-3 rounded-lg hover:bg-blue-700 transition text-center"
              >
                Go to Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center p-6 py-12">
      <div className="bg-white w-full max-w-md rounded-lg shadow-md p-8 md:p-12">
        <div className="text-center space-y-6">
          <div className="flex justify-center">
            <div className="p-4 bg-red-100 rounded-full">
              <svg className="w-12 h-12 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Verification Failed</h2>
          <p className="text-gray-600 text-sm">{message}</p>
          <div className="pt-4 flex flex-col gap-2">
            <Link
              to={ROUTES.REGISTER}
              className="text-[#2A7B9B] hover:underline font-semibold text-sm"
            >
              Register again
            </Link>
            <Link
              to={ROUTES.LOGIN}
              className="text-[#2A7B9B] hover:underline font-semibold text-sm"
            >
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
