"use client";

import { useEffect, useState } from "react";

// Client-side content for every page except Home (which uses lib/homeApi.ts) and for the
// site-wide header / footer details. Same approach as the home page: the site is statically
// exported, so each page's content is fetched once in the browser (and cached for the lifetime
// of the page) from /website/pages/<page>, and every section falls back to its hardcoded
// defaults while loading, or if the backend is unreachable or returns an error.

// "aboutUs" | "services" | "international" | "preBooking" | "serviceAreas" | "resources" | "contactUs" | "siteLayout",
// and one per service page: "service" + the page's slug in CamelCase (e.g. /services/pind-daan → "servicePindDaan")
export type PageKey = string;

/** A page's sections by key (null = switched off in the admin) */
export type PageData = Record<string, unknown>;

const cache = new Map<PageKey, Promise<PageData | null>>();

export function loadPage(page: PageKey): Promise<PageData | null> {
  let promise = cache.get(page);
  if (!promise) {
    promise = (async () => {
      try {
        const base = process.env.NEXT_PUBLIC_API_URL;
        if (!base) return null;
        const res = await fetch(`${base}/website/pages/${page}`, { cache: "no-store" });
        if (!res.ok) return null;
        const body = await res.json();
        return body?.data ?? null;
      } catch {
        return null;
      }
    })();
    cache.set(page, promise);
  }
  return promise;
}

/**
 * One section of a page:
 *   undefined → not loaded (yet) or the backend is unreachable: show the defaults
 *   null      → an admin switched the section off: render nothing
 *   object    → the saved content (empty fields fall back to the defaults, see lib/cmsContent)
 */
export function usePageSection<T extends object>(page: PageKey, section: string): T | null | undefined {
  const [value, setValue] = useState<T | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    loadPage(page).then((data) => {
      if (!active || !data || !(section in data)) return;
      const content = data[section];
      setValue(content && typeof content === "object" ? (content as T) : null);
    });
    return () => {
      active = false;
    };
  }, [page, section]);

  return value;
}

/** The whole page (every section), for pages whose template takes all their content at once; undefined until loaded */
export function usePageData(page: PageKey): PageData | undefined {
  const [value, setValue] = useState<PageData | undefined>(undefined);

  useEffect(() => {
    let active = true;
    loadPage(page).then((data) => {
      if (active && data) setValue(data);
    });
    return () => {
      active = false;
    };
  }, [page]);

  return value;
}

/** The page's SEO fields (Pages & CMS → SEO Settings), for components/home/SeoSync */
export async function fetchPageSeo(page: PageKey) {
  const data = await loadPage(page);
  const seo = data?.seo;
  return seo && typeof seo === "object" ? (seo as Record<string, string | boolean | undefined>) : null;
}
