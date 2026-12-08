import { Fragment, isValidElement, type ReactNode } from "react";
import type { StaticImageData } from "next/image";

// Helpers that merge admin content (lib/pageApi.ts) over a section's built-in defaults, so the
// markup and classes of each section stay exactly as designed whatever the admin saves.

type Strings<T> = { [K in keyof T]: T[K] extends string ? K : never }[keyof T];

/** The section's text fields: the saved value when filled in, otherwise the built-in default */
export function texts<D extends object>(saved: unknown, defaults: D): D {
  const out = { ...defaults };
  const source = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
  for (const key of Object.keys(defaults) as Array<Strings<D>>) {
    // Only text fields: images (static imports) and other values go through cmsImage etc.
    if (typeof defaults[key] !== "string") continue;
    const value = source[key as string];
    if (typeof value === "string" && value.trim()) (out as Record<string, unknown>)[key as string] = value;
  }
  return out;
}

/** A list the admin can add to / remove from: the saved items when there are any, otherwise the defaults */
export function listItems<T>(saved: unknown, defaults: T[], map: (item: Record<string, string>, index: number) => T): T[] {
  return Array.isArray(saved) && saved.length > 0 ? (saved as Record<string, string>[]).map(map) : defaults;
}

/** A list with one slot per item in the design: each default item with the saved one's filled-in text fields on top */
export function slotItems<T extends object>(saved: unknown, defaults: T[]): T[] {
  return defaults.map((def, i) => texts(savedItem(saved, i), def));
}

/** The saved list's item at `index` (for its image fields), or an empty object */
export function savedItem(saved: unknown, index: number): Record<string, string> {
  const item = Array.isArray(saved) ? saved[index] : undefined;
  return item && typeof item === "object" ? (item as Record<string, string>) : {};
}

/**
 * An image field: the built-in image (a static import, with its blur placeholder) when nothing else was chosen,
 * otherwise the chosen URL / path sized like the built-in one so the layout does not move.
 * A saved "/images/…" path naming the built-in file is the seeded value, so it keeps the static import.
 */
export function cmsImage(path: unknown, fallback: StaticImageData): StaticImageData {
  if (typeof path !== "string" || !path.trim() || isSameFile(path, fallback.src)) return fallback;
  return { src: mediaUrl(path.trim()), width: fallback.width, height: fallback.height };
}

/** Files uploaded in the admin while Cloudinary is not set up are kept on the backend ("/uploads/…") */
export function mediaUrl(path: string): string {
  if (!path.startsWith("/uploads/")) return path;
  try {
    return new URL(path, process.env.NEXT_PUBLIC_API_URL).href;
  } catch {
    return path;
  }
}

/** placeholder prop for an image from cmsImage: "blur" only when it has its blur data */
export const blurOf = (image: StaticImageData) => (image.blurDataURL ? "blur" : "empty");

// Static imports are emitted as /_next/static/media/<name>.<hash>.<ext>
function isSameFile(path: string, builtSrc: string) {
  const file = path.split("/").pop()?.split("?")[0]?.toLowerCase();
  const built = builtSrc.split("/").pop()?.split("?")[0]?.toLowerCase().replace(/\.[^.]+(\.[^.]+)$/, "$1");
  return Boolean(file && built && file === built);
}

/**
 * Text with "\n" line breaks: each break becomes a <br> (with `brClassName`, e.g. "hidden xl:block" for breaks
 * that only apply on laptop) and a space before it, so the words never run together where the <br> is hidden.
 */
export function Lines({ text, brClassName }: { text: string; brClassName?: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <>
              {" "}
              <br className={brClassName} />
            </>
          )}
          {line}
        </Fragment>
      ))}
    </>
  );
}

const ALLOWED_TAGS = new Set(["strong", "b", "em", "i", "u", "a"]);
const BLOCK_TAGS = /^(p|div|li|h[1-6]|blockquote|ul|ol)$/;

/**
 * HTML from the admin rich text editor, made safe and shaped like the plain text it replaces: only bold, italic,
 * underline and links are kept (with no attributes except a link's safe href), and <br> / paragraph ends become
 * "\n" so the design's whitespace-pre line breaks work exactly as before (laptop only, never on phones).
 * A paragraph the admin aligned (left / center / right / justify) keeps its alignment as its own block line.
 */
export function cleanRichHtml(html: string, strongClassName?: string): string {
  // Open block tags, each remembering whether it was turned into an aligned block
  const blocks: boolean[] = [];
  return html
    .replace(/\u0000/g, "") // used below as a marker
    .replace(/<(script|style|iframe|object|embed|template)[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(\/?)([a-z][a-z0-9]*)\b([^>]*)>/gi, (_m, close: string, rawTag: string, attrs: string) => {
      const tag = rawTag.toLowerCase();
      if (tag === "br") return "\n";
      if (BLOCK_TAGS.test(tag)) {
        if (close) return blocks.pop() ? "</span>\u0000" : "\n";
        const align = (/text-align\s*:\s*(left|center|right|justify)/i.exec(attrs) ?? /\balign\s*=\s*["']?(left|center|right|justify)/i.exec(attrs))?.[1]?.toLowerCase();
        blocks.push(Boolean(align));
        return align ? `\u0000<span style="display:block;text-align:${align}">` : "";
      }
      if (!ALLOWED_TAGS.has(tag)) return "";
      if (close) return `</${tag}>`;
      if (tag === "a") {
        const href = /href\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
        const url = (href?.[2] ?? href?.[3] ?? "").trim();
        const safe = /^(https?:|mailto:|tel:|\/|#)/i.test(url) ? url.replace(/"/g, "&quot;") : "";
        return safe ? `<a href="${safe}" class="underline">` : "<a>";
      }
      return (tag === "strong" || tag === "b") && strongClassName ? `<${tag} class="${strongClassName}">` : `<${tag}>`;
    })
    .replace(/&nbsp;/gi, " ")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    // an aligned block already starts / ends its own line: drop the line breaks next to it
    .replace(/\n*\u0000\n*/g, "")
    .replace(/^\n+|\n+$/g, "");
}

/**
 * A description: HTML from the admin's rich text editor, or plain text where **double asterisks** mark the bold
 * words. Line breaks are kept as they are (for whitespace-pre styling).
 */
export function RichText({
  text,
  strongClassName,
  keepBreaks,
}: {
  text: string;
  strongClassName?: string;
  /** On normal (non-plate) layouts: the editor's line breaks start a new line everywhere */
  keepBreaks?: boolean;
}): ReactNode {
  if (/<\/?[a-z][^>]*>/i.test(text)) {
    return <span className={keepBreaks ? "whitespace-pre-line" : undefined} dangerouslySetInnerHTML={{ __html: cleanRichHtml(text, strongClassName) }} />;
  }
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i} className={strongClassName}>
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/**
 * A description from the admin's rich text editor (or plain text with **bold**) whose line breaks are the design's
 * own: like <Lines>, each break becomes a <br> with `brClassName` (e.g. "hidden lg:block" for laptop-only breaks).
 */
export function RichLines({ text, brClassName, strongClassName }: { text: string; brClassName?: string; strongClassName?: string }) {
  const isHtml = /<\/?[a-z][^>]*>/i.test(text);
  const lines = (isHtml ? cleanRichHtml(text, strongClassName) : text).split("\n");
  return (
    <>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <>
              {" "}
              <br className={brClassName} />
            </>
          )}
          {isHtml ? <span dangerouslySetInnerHTML={{ __html: line }} /> : <RichText text={line} strongClassName={strongClassName} />}
        </Fragment>
      ))}
    </>
  );
}

const BUILT_IN_ICON = /\/moksha-voyage\/icons\//;
export function cmsIcon(fallback: ReactNode, item: Record<string, string> | undefined): ReactNode {
  const src = item?.iconImage?.trim();
  if (!src || BUILT_IN_ICON.test(src)) return fallback;
  const props = isValidElement<{ className?: string; viewBox?: string }>(fallback) ? fallback.props : {};
  const viewBox = props.viewBox ?? "0 0 24 24";
  const [x, y, w, h] = viewBox.split(/[\s,]+/).map(Number);
  const alt = item?.iconAlt?.trim() ?? "";
  return (
    <svg viewBox={viewBox} className={props.className} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      {alt ? <title>{alt}</title> : null}
      <image href={mediaUrl(src)} x={x || 0} y={y || 0} width={w || 24} height={h || 24} preserveAspectRatio="xMidYMid meet" />
    </svg>
  );
}

/** A list's drawn icons with the admin's uploaded ones (`iconImage` / `iconAlt` on each saved item) in their place */
export const withIcons = <T extends { icon: ReactNode }>(list: T[], savedItems: unknown): T[] =>
  list.map((entry, i) => ({ ...entry, icon: cmsIcon(entry.icon, savedItem(savedItems, i)) }));

/** "tel:" link for a phone number as typed (spaces and dashes dropped) */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** An image's alt text: the saved one when filled in, otherwise the built-in one */
export function altText(saved: unknown, fallback: string): string {
  return typeof saved === "string" && saved.trim() ? saved.trim() : fallback;
}

/** Text with its design line breaks joined into one line ("Family Centric\nApproach" → "Family Centric Approach") */
export const oneLine = (text: string) => text.replace(/\s*\n\s*/g, " ").trim();
