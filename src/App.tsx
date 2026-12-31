import { AnnouncementBar } from './components/AnnouncementBar';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { ConciergeDrawer } from './components/ConciergeDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FitmentFinderBar } from './components/FitmentFinderBar';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ReviewPopupToast } from './components/ReviewPopupToast';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { ComparePage } from './pages/ComparePage';
import { AboutPage, BlogPage, ContactPage, FaqPage } from './pages/ContentPages';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { WholesalePage } from './pages/WholesalePage';

function RouterView() {
  const { pathname } = useStore();
  const normalized = pathname.replace(/\/+$/, '') || '/';

  // Consolidated Canonical Product Detail URL: /parts/:category/:slug
  const partsMatch = normalized.match(/^\/parts\/([^/]+)\/([^/]+)$/);
  if (partsMatch) {
    return (
      <ProductDetailPage
        categorySlug={decodeURIComponent(partsMatch[1])}
        slug={decodeURIComponent(partsMatch[2])}
      />
    );
  }

  // Category Shop URL: /shop/:category
  const shopCatMatch = normalized.match(/^\/shop\/([^/]+)$/);
  if (shopCatMatch) {
    return <ShopPage categorySlug={decodeURIComponent(shopCatMatch[1])} />;
  }

  // Blog Article URL: /blog/:slug
  const blogSlugMatch = normalized.match(/^\/blog\/([^/]+)$/);
  if (blogSlugMatch) {
    return <BlogPage articleSlug={decodeURIComponent(blogSlugMatch[1])} />;
  }

  switch (normalized) {
    case '/':
      return <HomePage />;
    case '/shop':
      return <ShopPage />;
    case '/compare':
      return <ComparePage />;
    case '/track-order':
      return <TrackOrderPage />;
    case '/wholesale':
      return <WholesalePage />;
    case '/about':
      return <AboutPage />;
    case '/blog':
      return <BlogPage />;
    case '/faq':
      return <FaqPage />;
    case '/contact':
      return <ContactPage />;
    case '/account':
      return <AccountPage />;
    case '/admin':
      return <AdminPage />;
    default:
      return <HomePage />;
  }
}

function ToastBanner() {
  const { toastMessage } = useStore();
  if (!toastMessage) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-md border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-xl"
    >
      {toastMessage}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <div className="flex min-h-screen flex-col bg-white text-slate-900">
          <AnnouncementBar />
          <Header />
          <FitmentFinderBar />
          <main className="flex-1">
            <RouterView />
          </main>
          <Footer />
          <CartCheckoutDrawer />
          <ConciergeDrawer />
          <ReviewPopupToast />
          <ToastBanner />
        </div>
      </StoreProvider>
    </ErrorBoundary>
  );
}
