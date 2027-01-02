'use client';

import { Suspense } from 'react';
import { StoreProvider } from '@/src/context/StoreContext';
import { AnnouncementBar } from '@/src/components/AnnouncementBar';
import { Header } from '@/src/components/Header';
import { FitmentFinderBar } from '@/src/components/FitmentFinderBar';
import { Footer } from '@/src/components/Footer';
import { CartCheckoutDrawer } from '@/src/components/CartCheckoutDrawer';
import { ConciergeDrawer } from '@/src/components/ConciergeDrawer';
import { ReviewPopupToast } from '@/src/components/ReviewPopupToast';
import { useStore } from '@/src/context/StoreContext';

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

function ShellInner({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AnnouncementBar />
      <Header />
      <FitmentFinderBar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartCheckoutDrawer />
      <ConciergeDrawer />
      <ReviewPopupToast />
      <ToastBanner />
    </>
  );
}

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <StoreProvider>
        <ShellInner>{children}</ShellInner>
      </StoreProvider>
    </Suspense>
  );
}
