import { useSiteConfig } from '../../store/siteConfigStore';
import DocumentHead from '../../components/DocumentHead';

export default function StoreLocation() {
  const { contact } = useSiteConfig();
  const address = contact?.address || '';

  const mapsSearchUrl = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : 'https://www.google.com/maps';

  const mapsEmbedUrl = address
    ? `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`
    : null;

  return (
    <>
      <DocumentHead title="Store Location" description="Find our store address and location on the map." />
      <div className="max-w-6xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-black text-gray-900 mb-2">Store Location</h1>
        <p className="text-gray-600 mb-8">
          Visit us or get in touch. Our address and map are below.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <span className="text-[#2A7B9B] mr-2">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </span>
              Address
            </h2>
            {address ? (
              <p className="text-gray-700 whitespace-pre-line leading-relaxed">{address}</p>
            ) : (
              <p className="text-gray-500">Store address can be set in Admin → Site Settings.</p>
            )}

            {(contact?.email || contact?.phone) && (
              <div className="mt-6 pt-6 border-t border-gray-100 space-y-3">
                {contact.email && (
                  <p className="text-sm">
                    <span className="font-semibold text-gray-700">Email:</span>{' '}
                    <a href={`mailto:${contact.email}`} className="text-[#2A7B9B] hover:underline">
                      {contact.email}
                    </a>
                  </p>
                )}
                {contact.phone && (
                  <p className="text-sm">
                    <span className="font-semibold text-gray-700">Phone:</span>{' '}
                    <a href={`tel:${contact.phone}`} className="text-[#2A7B9B] hover:underline">
                      {contact.phone}
                    </a>
                  </p>
                )}
              </div>
            )}

            {address && (
              <a
                href={mapsSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center mt-6 bg-[#2A7B9B] text-white px-5 py-3 rounded-xl font-bold hover:bg-blue-700 transition"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                Open in Google Maps
              </a>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden min-h-[400px]">
            <h2 className="text-xl font-bold text-gray-900 p-6 pb-0">Map</h2>
            {mapsEmbedUrl ? (
              <iframe
                title="Store location map"
                src={mapsEmbedUrl}
                width="100%"
                height="400"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-[400px]"
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-[400px] text-gray-500 p-6">
                <svg className="w-16 h-16 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                <p className="text-center">Set your store address in Admin → Site Settings to show the map.</p>
                <a
                  href="https://www.google.com/maps"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 text-[#2A7B9B] font-semibold hover:underline"
                >
                  Open Google Maps →
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
