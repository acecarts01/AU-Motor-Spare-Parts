import type { Metadata } from 'next';
import { ContactClient } from './contact-client';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Get in touch with AU Auto Spares Direct. Phone 1300 000 000, email sales@auautosparesdirect.com, or visit our Burton SA head office.',
  alternates: { canonical: '/contact/' },
};

export default function ContactPage() {
  return <ContactClient />;
}
