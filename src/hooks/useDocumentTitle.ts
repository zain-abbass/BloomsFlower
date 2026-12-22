import { useEffect } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} — ${SITE_CONFIG.businessName}`
      : `${SITE_CONFIG.businessName} — Luxury Florist & Wedding Decoration, Daska`;
  }, [title]);
}
