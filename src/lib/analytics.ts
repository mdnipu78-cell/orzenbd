import { CartItem, Order, Product } from '../types/store';

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[];
      loaded?: boolean;
      version?: string;
      push?: (...args: unknown[]) => void;
    };
    _fbq?: unknown;
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export interface SeoPayload {
  title: string;
  description: string;
  path?: string;
  imageUrl?: string;
  googleSiteVerification?: string;
}

const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
  if (!content || typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const upsertCanonical = (url: string) => {
  if (!url || typeof document === 'undefined') return;
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
};

export const applyPageSeo = ({
  title,
  description,
  path,
  imageUrl,
  googleSiteVerification,
}: SeoPayload) => {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  document.title = title;

  const origin = window.location.origin;
  const resolvedPath = path ?? window.location.pathname + window.location.search;
  const canonicalUrl = `${origin}${resolvedPath.startsWith('/') ? resolvedPath : `/${resolvedPath}`}`;
  const resolvedImg = imageUrl
    ? imageUrl.startsWith('http')
      ? imageUrl
      : `${origin}${imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`}`
    : `${origin}/assets/optimized/look_jacket.webp`;

  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', resolvedImg);
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', resolvedImg);
  upsertCanonical(canonicalUrl);

  if (googleSiteVerification && googleSiteVerification.trim()) {
    upsertMeta('name', 'google-site-verification', googleSiteVerification.trim());
  }
};

let initializedPixelId = '';
let initializedGaId = '';

export const isValidMetaPixelId = (id?: string): boolean =>
  Boolean(id && /^\d{8,22}$/.test(id.trim()));

export const isValidGa4Id = (id?: string): boolean =>
  Boolean(id && /^(G|AW)-[A-Z0-9]{5,18}$/i.test(id.trim()));

export const initCustomerTrackers = (config?: {
  metaPixelId?: string;
  googleAnalyticsId?: string;
}) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const pixelId = (config?.metaPixelId || '').trim();
  if (isValidMetaPixelId(pixelId) && initializedPixelId !== pixelId) {
    initializedPixelId = pixelId;
    if (!window.fbq) {
      const n: NonNullable<Window['fbq']> = function (...args: unknown[]) {
        if (n.callMethod) {
          n.callMethod(...args);
        } else {
          n.queue = n.queue || [];
          n.queue.push(args);
        }
      } as NonNullable<Window['fbq']>;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      window.fbq = n;
      if (!window._fbq) window._fbq = n;

      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }
    window.fbq('init', pixelId);
    window.fbq('track', 'PageView');
  }

  const gaId = (config?.googleAnalyticsId || '').trim().toUpperCase();
  if (isValidGa4Id(gaId) && initializedGaId !== gaId) {
    initializedGaId = gaId;
    window.dataLayer = window.dataLayer || [];
    if (!window.gtag) {
      window.gtag = function (...args: unknown[]) {
        window.dataLayer?.push(args);
      };
      window.gtag('js', new Date());
    }
    if (!document.querySelector(`script[data-orzen-ga="${gaId}"]`)) {
      const gaScript = document.createElement('script');
      gaScript.async = true;
      gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      gaScript.setAttribute('data-orzen-ga', gaId);
      document.head.appendChild(gaScript);
    }
    window.gtag('config', gaId, { send_page_view: false });
  }
};

export const trackPageView = (path: string, title: string) => {
  if (typeof window === 'undefined') return;
  if (window.fbq && initializedPixelId) {
    window.fbq('track', 'PageView');
  }
  if (window.gtag && initializedGaId) {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_title: title,
    });
  }
};

export const trackViewProduct = (product: Product) => {
  if (typeof window === 'undefined') return;
  const price =
    product.salePrice && product.salePrice > 0 && product.salePrice < product.regularPrice
      ? product.salePrice
      : product.regularPrice;

  if (window.fbq && initializedPixelId) {
    window.fbq('track', 'ViewContent', {
      content_name: product.name,
      content_category: product.category,
      content_ids: [product.sku || product.id],
      content_type: 'product',
      value: price,
      currency: 'BDT',
    });
  }

  if (window.gtag && initializedGaId) {
    window.gtag('event', 'view_item', {
      currency: 'BDT',
      value: price,
      items: [
        {
          item_id: product.sku || product.id,
          item_name: product.name,
          item_category: product.category,
          price,
        },
      ],
    });
  }
};

export const trackAddToCartEvent = (product: Product, quantity: number, variantLabel?: string) => {
  if (typeof window === 'undefined') return;
  const price =
    product.salePrice && product.salePrice > 0 && product.salePrice < product.regularPrice
      ? product.salePrice
      : product.regularPrice;

  if (window.fbq && initializedPixelId) {
    window.fbq('track', 'AddToCart', {
      content_name: product.name,
      content_category: product.category,
      content_ids: [product.sku || product.id],
      content_type: 'product',
      value: price * quantity,
      currency: 'BDT',
    });
  }

  if (window.gtag && initializedGaId) {
    window.gtag('event', 'add_to_cart', {
      currency: 'BDT',
      value: price * quantity,
      items: [
        {
          item_id: product.sku || product.id,
          item_name: product.name,
          item_category: product.category,
          item_variant: variantLabel,
          price,
          quantity,
        },
      ],
    });
  }
};

export const trackInitiateCheckoutEvent = (items: CartItem[], totalValue: number) => {
  if (typeof window === 'undefined' || items.length === 0) return;

  if (window.fbq && initializedPixelId) {
    window.fbq('track', 'InitiateCheckout', {
      content_ids: items.map((i) => i.sku || i.productId),
      content_type: 'product',
      num_items: items.reduce((sum, i) => sum + i.quantity, 0),
      value: totalValue,
      currency: 'BDT',
    });
  }

  if (window.gtag && initializedGaId) {
    window.gtag('event', 'begin_checkout', {
      currency: 'BDT',
      value: totalValue,
      items: items.map((i) => ({
        item_id: i.sku || i.productId,
        item_name: i.name,
        item_variant: `${i.size} / ${i.color}`,
        price: i.price,
        quantity: i.quantity,
      })),
    });
  }
};

export const trackPurchaseEvent = (order: Order) => {
  if (typeof window === 'undefined') return;

  if (window.fbq && initializedPixelId) {
    window.fbq('track', 'Purchase', {
      content_ids: order.items.map((i) => i.sku || i.productId),
      content_type: 'product',
      num_items: order.items.reduce((sum, i) => sum + i.quantity, 0),
      value: order.total,
      currency: 'BDT',
      order_id: order.orderNumber,
    });
  }

  if (window.gtag && initializedGaId) {
    window.gtag('event', 'purchase', {
      transaction_id: order.orderNumber,
      currency: 'BDT',
      value: order.total,
      shipping: order.deliveryCharge,
      items: order.items.map((i) => ({
        item_id: i.sku || i.productId,
        item_name: i.name,
        item_variant: `${i.size} / ${i.color}`,
        price: i.price,
        quantity: i.quantity,
      })),
    });
  }
};
