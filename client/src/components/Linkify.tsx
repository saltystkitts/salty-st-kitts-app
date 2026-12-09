import { Fragment, type ReactNode } from "react";

// Finds phone numbers (869 numbers), emails and web addresses in plain text.
const PATTERN =
  /(\+?1?[\s\-.(]*869[\s\-.)]*\d{3}[\s\-.]*\d{4})|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)|((?:https?:\/\/|www\.)?[\w-]+(?:\.[\w-]+)*\.(?:com|kn|net|org|io|co)\b(?:\/[^\s)]*)?)/gi;

function hrefFor(match: string, kind: "phone" | "email" | "url"): string {
  if (kind === "phone") {
    let digits = match.replace(/\D/g, "");
    if (digits.length === 10) digits = "1" + digits;
    return `tel:+${digits}`;
  }
  if (kind === "email") return `mailto:${match}`;
  return /^https?:\/\//i.test(match) ? match : `https://${match}`;
}

/** Turns phone numbers, emails and web addresses inside text into tappable links. */
export default function Linkify({ text, color }: { text: string | null | undefined; color?: string }) {
  if (!text) return null;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of Array.from(text.matchAll(PATTERN))) {
    let raw = m[0];
    let start = m.index ?? 0;
    // Keep any leading space or punctuation the phone pattern swallowed as plain text
    const lead = raw.match(/^[\s.(]+/)?.[0] ?? "";
    if (lead && m[1]) { start += lead.length; raw = raw.slice(lead.length); }
    // Don't swallow a trailing period
    const trail = raw.match(/[.,]+$/)?.[0] ?? "";
    if (trail) raw = raw.slice(0, -trail.length);
    const kind = m[1] ? "phone" : m[2] ? "email" : "url";
    if (start > last) out.push(text.slice(last, start));
    out.push(
      <a
        key={start}
        href={hrefFor(raw, kind)}
        target={kind === "url" ? "_blank" : undefined}
        rel="noopener noreferrer"
        className="underline underline-offset-2 font-semibold break-words"
        style={{ color: color ?? "#1AAFCC" }}
        onClick={e => e.stopPropagation()}
      >
        {raw}
      </a>
    );
    last = start + raw.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <Fragment>{out}</Fragment>;
}
