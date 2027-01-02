import type { Metadata } from 'next';
import { AccountClient } from './account-client';

export const metadata: Metadata = {
  title: 'My Account',
  robots: { index: false, follow: false },
  alternates: { canonical: '/account/' },
};

export default function AccountPage() {
  return <AccountClient />;
}
