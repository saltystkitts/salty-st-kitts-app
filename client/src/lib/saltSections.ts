/** The Salt's sections, in display order. `ids` is the approved post order in each one.
 *  New posts: set the post's tag to a section name in Admin and it lands at the bottom of that section. */
export const SALT_SECTIONS = [
  { emoji: "✈️", name: "Getting Here & Around", ids: [26, 27, 9, 36, 31, 40, 42, 24] },
  { emoji: "📅", name: "Plan Your Trip", ids: [8, 22, 23, 46, 34, 45] },
  { emoji: "💵", name: "Money & Phones", ids: [6, 5, 32, 14, 25] },
  { emoji: "🍽️", name: "Eat & Drink", ids: [44, 10, 28, 29, 12, 20] },
  { emoji: "🏥", name: "Health & Safety", ids: [7, 15, 18] },
  { emoji: "🤝", name: "Culture & Rules", ids: [11, 19, 30, 17, 39, 37, 35] },
  { emoji: "🐒", name: "Beaches & Critters", ids: [13, 33, 21, 41, 16, 38, 43] },
];

/** Older general tags, so a new post never disappears if its tag isn't a section name. */
const TAG_FALLBACK: Record<string, string> = {
  food: "Eat & Drink",
  culture: "Culture & Rules",
  beaches: "Beaches & Critters",
  wildlife: "Beaches & Critters",
};

function sectionFor(post: { id: number; tag: string }): string {
  const tag = (post.tag || "").trim().toLowerCase();
  const match =
    SALT_SECTIONS.find(s => s.name.toLowerCase() === tag) ?? SALT_SECTIONS.find(s => s.ids.includes(post.id));
  return match?.name ?? TAG_FALLBACK[tag] ?? "Plan Your Trip";
}

/** Expects posts already in manual order; anything not in a section's `ids` goes to its bottom. */
export function groupBySection<T extends { id: number; tag: string }>(posts: T[]): Record<string, T[]> {
  const out: Record<string, T[]> = {};
  for (const p of posts) (out[sectionFor(p)] ??= []).push(p);
  for (const s of SALT_SECTIONS) {
    const rank = (p: T) => (s.ids.includes(p.id) ? s.ids.indexOf(p.id) : s.ids.length);
    out[s.name]?.sort((a, b) => rank(a) - rank(b));
  }
  return out;
}
