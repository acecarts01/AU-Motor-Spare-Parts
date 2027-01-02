import type { Metadata } from 'next';
import Link from 'next/link';
import { BRANDS } from '@/src/data/taxonomy';

export const metadata: Metadata = {
  title: 'Car Part Brands We Stock',
  description: 'Browse every car parts brand stocked by AU Auto Spares Direct, with verified Australian vehicle fitment.',
  alternates: { canonical: '/brands/' },
};

export default function BrandsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">Car Part Brands We Stock</h1>
      <ul className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {BRANDS.map((b) => (
          <li key={b.slug}>
            <Link
              href={`/brands/${b.slug}/`}
              className="block rounded-sm border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 hover:border-amber-600 hover:text-amber-800"
            >
              {b.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
