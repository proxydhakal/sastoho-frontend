import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { contactAPI } from '../../lib/api';
import { useSiteConfig } from '../../store/siteConfigStore';
import DocumentHead from '../../components/DocumentHead';
import Toast from '../../components/Toast';

export default function Contact() {
  const { contact } = useSiteConfig();
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    submission_type: 'feedback' as 'feedback' | 'grievance',
  });

  const submitMutation = useMutation({
    mutationFn: () => contactAPI.submit(formData),
    onSuccess: () => {
      setToast({ message: 'Thank you! Your message has been submitted. We will get back to you soon.', type: 'success' });
      setFormData({ name: '', email: '', subject: '', message: '', submission_type: 'feedback' });
    },
    onError: (error: any) => {
      setToast({
        message: error.response?.data?.detail || 'Failed to submit. Please try again.',
        type: 'error',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate();
  };

  return (
    <>
      <DocumentHead title="Contact Support" description="Get in touch with SastoHo support. Send feedback or report a grievance." />
      <div className="max-w-4xl mx-auto px-4 py-12">
        {toast && (
          <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
        )}

        <h1 className="text-4xl font-black text-gray-900 mb-2">Contact Support</h1>
        <p className="text-gray-600 mb-8">
          Have feedback or a concern? Fill out the form below and we will respond as soon as possible.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-md border border-gray-100 p-8">
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Your Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    required
                    maxLength={255}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Email *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    required
                    maxLength={255}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Type *</label>
                  <select
                    value={formData.submission_type}
                    onChange={(e) => setFormData({ ...formData, submission_type: e.target.value as 'feedback' | 'grievance' })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  >
                    <option value="feedback">Feedback</option>
                    <option value="grievance">Grievance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Subject *</label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    required
                    maxLength={500}
                    placeholder="Brief subject of your message"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Message *</label>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    rows={6}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                    required
                    placeholder="Describe your feedback or grievance in detail..."
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="w-full bg-[#2A7B9B] text-white font-bold py-4 rounded-xl hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {submitMutation.isPending ? 'Sending...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Reach us directly</h2>
              {contact?.address && (
                <div className="flex items-start gap-3 mb-4">
                  <span className="text-[#2A7B9B] mt-0.5">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </span>
                  <p className="text-gray-700 text-sm whitespace-pre-line">{contact.address}</p>
                </div>
              )}
              {contact?.email && (
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-[#2A7B9B]">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </span>
                  <a href={`mailto:${contact.email}`} className="text-[#2A7B9B] hover:underline text-sm">
                    {contact.email}
                  </a>
                </div>
              )}
              {contact?.phone && (
                <div className="flex items-center gap-3">
                  <span className="text-[#2A7B9B]">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </span>
                  <a href={`tel:${contact.phone}`} className="text-[#2A7B9B] hover:underline text-sm">
                    {contact.phone}
                  </a>
                </div>
              )}
              {!contact?.address && !contact?.email && !contact?.phone && (
                <p className="text-gray-500 text-sm">Contact details are configured in Site Settings.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
