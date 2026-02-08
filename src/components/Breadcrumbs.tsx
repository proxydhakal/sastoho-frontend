import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '../lib/constants';

interface BreadcrumbItem {
  label: string;
  path: string;
}

export default function Breadcrumbs() {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  const breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', path: ROUTES.HOME },
  ];

  // Build breadcrumbs based on current path
  let currentPath = '';
  pathnames.forEach((pathname, index) => {
    currentPath += `/${pathname}`;
    
    // Map paths to readable labels
    let label = pathname;
    if (pathname === 'products') {
      label = 'Products';
    } else if (pathname === 'cart') {
      label = 'Cart';
    } else if (pathname === 'checkout') {
      label = 'Checkout';
    } else if (pathname === 'profile') {
      label = 'Profile';
    } else if (pathname === 'orders') {
      label = 'Orders';
    } else if (pathname === 'wishlist') {
      label = 'Wishlist';
    } else if (pathname === 'admin') {
      label = 'Admin';
    } else if (!isNaN(Number(pathname))) {
      // If it's a number (like product ID), skip it or show "Details"
      return;
    } else {
      // Capitalize first letter
      label = pathname.charAt(0).toUpperCase() + pathname.slice(1);
    }

    breadcrumbs.push({ label, path: currentPath });
  });

  // Don't show breadcrumbs on home page
  if (breadcrumbs.length <= 1) {
    return null;
  }

  return (
    <nav className="bg-white border-b border-gray-200 py-3 px-4" aria-label="Breadcrumb">
      <div className="max-w-7xl mx-auto">
        <ol className="flex items-center space-x-2 text-sm">
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <li key={crumb.path} className="flex items-center">
                {index > 0 && (
                  <svg
                    className="w-4 h-4 text-gray-400 mx-2"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
                {isLast ? (
                  <span className="text-gray-900 font-medium">{crumb.label}</span>
                ) : (
                  <Link
                    to={crumb.path}
                    className="text-gray-500 hover:text-[#2A7B9B] transition"
                  >
                    {crumb.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
