"use client";

import { navLinks, site, socialLinks, type NavLink } from "@/voyage/lib/site";
import { usePageSection } from "@/voyage/lib/pageApi";
import { listItems, telHref, texts } from "@/voyage/lib/cmsContent";

// Site-wide details edited in Pages & CMS → "Header, Footer & Contact Details" (backend page key
// "siteLayout"), with lib/site.ts as the built-in defaults.

const DEFAULT_WHATSAPP = { whatsappNumber: "919220147229", whatsappMessage: "Hello Moksha Voyage, I need assistance." };

export function useSiteContact() {
  // Ensis bridge: the Ensis backend has no "siteLayout" CMS page, so the built-in details (lib/site.ts) are used
  // without asking for it
  const saved = null as Record<string, string> | null;
  const c = texts(saved, { siteName: site.name, tagline: site.tagline, phone: site.phone, email: site.email, ...DEFAULT_WHATSAPP });
  const rawWhatsapp = (c.whatsappNumber || DEFAULT_WHATSAPP.whatsappNumber).replace(/\D/g, "");
  const whatsapp = rawWhatsapp || "919220147229";
  const whatsappMessage = c.whatsappMessage || DEFAULT_WHATSAPP.whatsappMessage;
  return {
    name: c.siteName || site.name,
    tagline: c.tagline || site.tagline,
    phone: c.phone || site.phone,
    phoneHref: saved?.phone ? telHref(c.phone) : site.phoneHref,
    email: c.email || site.email,
    whatsappHref: `https://wa.me/${whatsapp}?text=${encodeURIComponent(whatsappMessage)}`,
  };
}

export function useNavLinks(): NavLink[] {
  const saved = usePageSection<{ items?: unknown }>("siteLayout", "navigation");
  const items = listItems(saved?.items, navLinks, (item) => {
    // A Volunteer link saved in the CMS as the old "#" placeholder now opens the volunteer page
    const label = (item.label || "").trim().toLowerCase();
    const href = label === "volunteer" && (!item.href || item.href === "#") ? "/volunteer" : item.href || "/";
    const fallback = navLinks.find((n) => n.href === href);
    return {
      label: item.label || "Link",
      href,
      ...(fallback?.children ? { children: fallback.children } : {}),
    };
  });

  const merged = [...items];
  const hasMedia = merged.some(
    (l) => l.href === "/media" || l.label.toLowerCase() === "media"
  );
  if (!hasMedia) {
    const blogIdx = merged.findIndex(
      (l) => l.href === "/resources" || l.label.toLowerCase() === "blog"
    );
    if (blogIdx !== -1) {
      merged.splice(blogIdx + 1, 0, { label: "Media", href: "/media" });
    } else {
      merged.push({ label: "Media", href: "/media" });
    }
  }

  const hasVolunteer = merged.some((l) => l.label.toLowerCase() === "volunteer");
  const hasDonate = merged.some(
    (l) => l.href === "/donate" || l.label.toLowerCase() === "donate"
  );

  if (!hasVolunteer && !hasDonate) {
    merged.push({ label: "Volunteer", href: "/volunteer" }, { label: "Donate", href: "/donate" });
  } else if (!hasVolunteer && hasDonate) {
    const donateIdx = merged.findIndex(
      (l) => l.href === "/donate" || l.label.toLowerCase() === "donate"
    );
    merged.splice(donateIdx, 0, { label: "Volunteer", href: "/volunteer" });
  } else if (hasVolunteer && !hasDonate) {
    const volIdx = merged.findIndex((l) => l.label.toLowerCase() === "volunteer");
    merged.splice(volIdx + 1, 0, { label: "Donate", href: "/donate" });
  }

  return merged;
}

/**
 * True only for a link to an actual profile / page (https://www.facebook.com/mokshavoyage), not a bare platform
 * homepage (https://facebook.com) or a placeholder ("#", empty) — those would send visitors to the wrong place.
 */
function isProfileLink(href: string): boolean {
  try {
    const url = new URL(href);
    return /^https?:$/.test(url.protocol) && url.pathname.replace(/\/+$/, "") !== "";
  } catch {
    return false;
  }
}

/** Social buttons: only the ones with a real profile link (Pages & CMS → Header, Footer & Contact Details → Social Links) */
export function useSocialLinks() {
  const saved = usePageSection<{ items?: unknown }>("siteLayout", "social");
  return listItems(saved?.items, socialLinks, (item, index) => {
    const rawHref = item.href || "";
    const fallbackHref = socialLinks[index]?.href || "";
    return {
      label: item.label || "Social",
      href: isProfileLink(rawHref) ? rawHref : fallbackHref,
      icon: item.iconName || "facebook-f",
      color: item.color || "#0b2a6b",
    };
  });
}

export function useNavbarCta() {
  const saved = usePageSection<{ ctaLabel?: string; ctaHref?: string }>("siteLayout", "navigation");
  return {
    label: saved?.ctaLabel || "Request a Service",
    href: saved?.ctaHref || "/contact-us",
  };
}

export type DownloadItem = { name: string; href: string };

const DEFAULT_DOWNLOADS: DownloadItem[] = [
  { name: "Moksha Voyage Brochure", href: "/downloads/moksha-voyage-brochure.pdf" },
  { name: "Moksha Sewa Brochure", href: "/downloads/moksha-sewa-brochure.pdf" },
];

// The header's download menu: files added in Pages & CMS → Header, Footer & Contact Details → "Header Downloads"
// (backend page key "siteLayout", section "downloads"). Falls back to built-in brochures when empty.
export function useDownloads(): { title: string; items: DownloadItem[] } {
  const saved = usePageSection<{ title?: string; items?: unknown }>("siteLayout", "downloads");
  const items = Array.isArray(saved?.items)
    ? (saved.items as { name?: string; file?: string }[])
        .filter((item) => item?.name && item?.file)
        .map((item) => ({ name: String(item.name), href: downloadUrl(String(item.file)) }))
    : [];
  return { title: saved?.title || "Downloads", items: items.length > 0 ? items : DEFAULT_DOWNLOADS };
}

// Uploaded files are kept on the backend ("/uploads/…", or "/api/files/pdf?…" for PDFs): point them at its address
function downloadUrl(path: string): string {
  if (!path.startsWith("/uploads/") && !path.startsWith("/api/")) return path;
  try {
    return new URL(path, process.env.NEXT_PUBLIC_API_URL).href;
  } catch {
    return path;
  }
}
