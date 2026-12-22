import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ADMIN_ROUTES, PUBLIC_ROUTES } from '../config/siteConfig';
import { PublicLayout } from '../components/layout/PublicLayout';
import { ProtectedAdminRoute } from '../components/admin/ProtectedAdminRoute';

// Eager homepage for immediate Largest Contentful Paint
import Home from '../pages/public/Home';

// Lazy-loaded public routes
const Shop = lazy(() => import('../pages/public/Shop'));
const ProductDetails = lazy(() => import('../pages/public/ProductDetails'));
const Cart = lazy(() => import('../pages/public/Cart'));
const Checkout = lazy(() => import('../pages/public/Checkout'));
const WeddingEvents = lazy(() => import('../pages/public/WeddingEvents'));
const EventGallery = lazy(() => import('../pages/public/EventGallery'));
const About = lazy(() => import('../pages/public/About'));
const Contact = lazy(() => import('../pages/public/Contact'));

// Lazy-loaded admin routes (keeps storefront bundle lean)
const AdminLogin = lazy(() => import('../pages/admin/AdminLogin'));
const AdminLayout = lazy(() => import('../pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const ProductsManagement = lazy(() => import('../pages/admin/ProductsManagement'));
const CategoriesManagement = lazy(() => import('../pages/admin/CategoriesManagement'));
const EventPortfolioManagement = lazy(() => import('../pages/admin/EventPortfolioManagement'));
const DealsManagement = lazy(() => import('../pages/admin/DealsManagement'));
const WebsiteSettings = lazy(() => import('../pages/admin/WebsiteSettings'));
const PaymentSettings = lazy(() => import('../pages/admin/PaymentSettings'));
const SEOSettings = lazy(() => import('../pages/admin/SEOSettings'));

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[60vh] flex items-center justify-center bg-[#F7F4EC] text-[#174B38] px-6 py-16"
    >
      <div className="flex flex-col items-center gap-3">
        <div
          aria-hidden="true"
          className="w-7 h-7 rounded-full border-2 border-[#174B38]/20 border-t-[#174B38] animate-spin"
        />
        <span className="text-xs tracking-[0.14em] uppercase text-[#5C5E56]">Loading</span>
      </div>
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          {/* Public Storefront Routes */}
          <Route element={<PublicLayout />}>
            <Route path={PUBLIC_ROUTES.home} element={<Home />} />
            <Route path={PUBLIC_ROUTES.shop} element={<Shop />} />
            <Route path={PUBLIC_ROUTES.productPattern} element={<ProductDetails />} />
            <Route path={PUBLIC_ROUTES.cart} element={<Cart />} />
            <Route path={PUBLIC_ROUTES.checkout} element={<Checkout />} />
            <Route path={PUBLIC_ROUTES.weddingEvents} element={<WeddingEvents />} />
            <Route path={PUBLIC_ROUTES.gallery} element={<EventGallery />} />
            <Route path={PUBLIC_ROUTES.about} element={<About />} />
            <Route path={PUBLIC_ROUTES.contact} element={<Contact />} />
          </Route>

          {/* Admin Authentication Route (No public signup) */}
          <Route path={ADMIN_ROUTES.login} element={<AdminLogin />} />

          {/* Protected Admin Dashboard Shell (EXACTLY 8 modules) */}
          <Route
            path={ADMIN_ROUTES.dashboard}
            element={
              <ProtectedAdminRoute>
                <AdminLayout />
              </ProtectedAdminRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<ProductsManagement />} />
            <Route path="categories" element={<CategoriesManagement />} />
            <Route path="events" element={<EventPortfolioManagement />} />
            <Route path="deals" element={<DealsManagement />} />
            <Route path="settings" element={<WebsiteSettings />} />
            <Route path="payments" element={<PaymentSettings />} />
            <Route path="seo" element={<SEOSettings />} />
          </Route>

          {/* Fallback redirect */}
          <Route path="*" element={<Navigate to={PUBLIC_ROUTES.home} replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
