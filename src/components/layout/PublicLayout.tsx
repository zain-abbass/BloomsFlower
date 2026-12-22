import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { PublicNavbar } from './PublicNavbar';
import { PublicFooter } from './PublicFooter';
import { CartDrawer } from '../shop/CartDrawer';
import { FloatingWhatsApp } from '../common/FloatingWhatsApp';
import { SeoHeadManager } from '../common/SeoHeadManager';

export function PublicLayout() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EC] text-[#292B26]">
      <SeoHeadManager />
      <PublicNavbar />
      <main className="flex-1 w-full">
        <div key={pathname} className="bf-page-enter">
          <Outlet />
        </div>
      </main>
      <PublicFooter />
      <CartDrawer />
      <FloatingWhatsApp />
    </div>
  );
}
