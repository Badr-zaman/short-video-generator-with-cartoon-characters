import type { EpisodeProps } from "../src/types.ts";
import { loadConfig } from "./paths.ts";
import type { Episode } from "./schema.ts";

// Post text for each platform. Written to output/<name>/upload.txt (to paste) and metadata.json (for automated posting).

const BASE_TAGS = ["funnybaby", "momlife", "dadlife", "parentinghumor", "animation", "comedy"];

export function buildMetadata(ep: Episode, props: EpisodeProps) {
  const cfg = loadConfig();
  const channel = cfg.channel ?? { name: "", handle: "", tagline: "" };
  const tags = [...new Set([...ep.hashtags.map((h) => h.toLowerCase()), ...BASE_TAGS])];
  const hash = (n: number) => tags.slice(0, n).map((t) => `#${t}`).join(" ");
  const hook = ep.hook.trim();
  const question = "Tag a parent who does this 👇";
  const follow = channel.handle ? `Follow ${channel.handle} for more tea ☕` : "";

  return {
    seconds: Math.round((props.durationInFrames / props.fps) * 10) / 10,
    youtube: {
      // Shorts: keep titles short and curiosity-first; #shorts helps classification.
      title: `${hook} 😭 #shorts`.slice(0, 100),
      description: [`${ep.title}.`, "", question, follow, "", channel.tagline, "", `${hash(8)} #shorts`].filter((l, i, a) => l || a[i - 1]).join("\n"),
      tags: [...new Set([...tags, "shorts", "babies", "funny babies", "parenting"])].slice(0, 15),
      category: "Comedy",
      madeForKids: false, // the audience is parents, not children
      alteredOrSyntheticContent: false, // clearly unrealistic cartoon — YouTube doesn't require the label
      pinnedComment: "Which one are you, Leo or Mia? 👀",
    },
    tiktok: {
      caption: `${hook} 😭 ${ep.title}. ${question} ${hash(5)}`.slice(0, 2200),
      aiGeneratedLabel: true, // voices are synthetic: switch on "AI-generated content" when posting
    },
    instagram: {
      caption: [`${hook} 😭`, "", `${ep.title}.`, question, follow, "", hash(10)].join("\n").slice(0, 2200),
      aiLabel: true,
    },
  };
}

export function metadataText(m: ReturnType<typeof buildMetadata>) {
  return [
    `LENGTH: ${m.seconds}s`,
    "",
    "=== YOUTUBE SHORTS ===",
    `Title: ${m.youtube.title}`,
    `Made for kids: No   |   Category: ${m.youtube.category}   |   Altered/synthetic content: No`,
    "Description:",
    m.youtube.description,
    "",
    `Tags: ${m.youtube.tags.join(", ")}`,
    `Pinned comment: ${m.youtube.pinnedComment}`,
    "",
    "=== TIKTOK ===",
    m.tiktok.caption,
    "Turn on: 'AI-generated content' label (voices are synthetic).",
    "",
    "=== INSTAGRAM REELS ===",
    m.instagram.caption,
    "Turn on: 'AI info' label.",
    "",
  ].join("\n");
}
