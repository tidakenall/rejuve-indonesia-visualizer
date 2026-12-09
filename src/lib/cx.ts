import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["xs", "sm", "base", "md", "num", "lg", "xl"] }],
      rounded: [{ rounded: ["sm", "field", "card", "floating", "pill"] }],
      shadow: [{ shadow: ["card", "floating"] }],
    },
  },
});

export function cx(...parts: Array<string | false | null | undefined>): string {
  return twMerge(parts.filter(Boolean).join(" "));
}
