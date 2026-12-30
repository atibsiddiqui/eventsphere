import type { Category } from "./types";

/** Each category has its own font and colours (see [data-theme] in globals.css). */
export const themeOf = (c: Category) => c.toLowerCase().replace("-", "");

/** Colour blocks for lineup, prize and team tiles, and the pictures used until photos are uploaded. */
export const LOOK: Record<Category, { blocks: string[]; faces: string[] }> = {
  "Stand-up": { blocks: ["#e5233d", "#1d4ed8", "#0f766e", "#7c2d92"], faces: ["beard", "woman", "man"] },
  Music: { blocks: ["#c2186f", "#6d28d9", "#0e7490", "#9d174d"], faces: ["singer-m", "singer-f"] },
  Hackathon: { blocks: ["#1d4ed8", "#5b21b6", "#0e7490", "#1e3a8a"], faces: ["coder-f", "coder-m"] },
  Coding: { blocks: ["#14532d", "#3f6212", "#065f46", "#713f12"], faces: ["coder-m", "coder-f"] },
  Marathon: { blocks: ["#c2410c", "#b91c1c", "#a16207", "#9a3412"], faces: ["runner"] },
  Cultural: { blocks: ["#be185d", "#c2410c", "#6d28d9", "#0f766e"], faces: ["dancer", "singer-f"] },
  Gaming: { blocks: ["#6d28d9", "#be185d", "#0e7490", "#4338ca"], faces: ["man", "woman"] },
  Conference: { blocks: ["#1d4ed8", "#0e7490", "#4338ca", "#075985"], faces: ["woman", "man"] },
  Wedding: { blocks: ["#9f1239", "#be185d", "#86198f", "#a21caf"], faces: ["woman", "man"] },
  Meetup: { blocks: ["#0f766e", "#047857", "#0e7490", "#115e59"], faces: ["man", "woman"] },
};
