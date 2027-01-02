'use client';

import type { ComponentProps } from 'react';
import { ShopPage } from '@/src/views/ShopPage';

export function CategoryPageClient(props: ComponentProps<typeof ShopPage>) {
  return <ShopPage {...props} />;
}
