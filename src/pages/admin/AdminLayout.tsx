import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  ExternalLink,
  FolderTree,
  Globe,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  Tag,
  X,
} from 'lucide-react';
import { ADMIN_ROUTES, PUBLIC_ROUTES, SITE_CONFIG } from '../../config/siteConfig';
import { useAuth } from '../../context/AuthContext';

// EXACTLY eight required administration modules — do not add Orders, Customers, Quotes, Reviews, or Admin Users.
const ADMIN_NAV_ITEMS = [
  { to: ADMIN_ROUTES.dashboard, label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: ADMIN_ROUTES.products, label: 'Products Management', icon: Package, end: false },
  { to: ADMIN_ROUTES.categories, label: 'Categories Management', icon: FolderTree, end: false },
  { to: ADMIN_ROUTES.events, label: 'Event Portfolio & Gallery', icon: Images, end: false },
  { to: ADMIN_ROUTES.deals, label: 'Deals & Offers', icon: Tag, end: false },
  { to: ADMIN_ROUTES.settings, label: 'Website Settings', icon: Settings, end: false },
  { to: ADMIN_ROUTES.payments, label: 'Payment Settings', icon: CreditCard, end: false },
  { to: ADMIN_ROUTES.seo, label: 'SEO Settings', icon: Globe, end: false },
];

function getActiveSectionLabel(pathname: string): string {
  const match = ADMIN_NAV_ITEMS.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to)
  );
  return match?.label ?? 'Dashboard';
}

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, adminRecord, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const currentSection = getActiveSectionLabel(location.pathname);

  useEffect(() => {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'noindex, nofollow');
  }, []);

  async function handleSignOut() {
    await signOut();
    navigate(ADMIN_ROUTES.login, { replace: true });
  }

  return (
    <div className="min-h-screen flex bg-[#F7F4EC] text-[#292B26]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#292B26]/40 lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        aria-label="Admin navigation"
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#174B38] text-[#F7F4EC] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-[#F7F4EC]/12 flex items-center justify-between gap-2 shrink-0">
          <Link
            to={ADMIN_ROUTES.dashboard}
            onClick={() => setSidebarOpen(false)}
            className="font-display text-lg font-semibold tracking-[0.06em] whitespace-nowrap"
          >
            {SITE_CONFIG.businessName}
          </Link>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-[#DCE6D9] hover:text-white"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <p className="px-3 mb-2 text-[11px] tracking-[0.12em] uppercase text-[#DCE6D9]/70">
            Management
          </p>
          <ul className="space-y-1">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 text-sm transition-colors duration-150 ${
                        isActive
                          ? 'bg-[#F7F4EC] text-[#174B38] font-medium'
                          : 'text-[#DCE6D9] hover:bg-[#10382A] hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0 stroke-[1.7]" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-[#F7F4EC]/12 space-y-3 shrink-0">
          <div className="px-1">
            <p className="text-xs font-medium text-white truncate">
              {user?.email ?? 'Administrator'}
            </p>
            <p className="text-[11px] text-[#DCE6D9]/75 capitalize mt-0.5">
              Role: {adminRecord?.role ?? 'admin'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full h-9 inline-flex items-center justify-center gap-2 px-3 text-xs font-medium border border-[#F7F4EC]/25 text-[#F7F4EC] hover:bg-[#10382A] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#DEDAD0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 border border-[#DEDAD0] text-[#292B26] hover:bg-[#F7F4EC]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#5C5E56] hidden sm:inline">Admin</span>
              <span className="text-[#DEDAD0] hidden sm:inline">/</span>
              <span className="font-medium text-[#292B26] truncate">{currentSection}</span>
            </div>
          </div>

          <Link
            to={PUBLIC_ROUTES.home}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#174B38] hover:text-[#10382A] whitespace-nowrap shrink-0"
          >
            <span>View Website</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </header>

        <main className="flex-1 p-5 sm:p-8 lg:p-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
