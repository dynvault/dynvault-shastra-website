/**
 * Grower videos, supplied by the owner (2026-12-27) with an info card for
 * each (public/assets/video/*info.png). Names, roles and summaries are
 * copied from those cards; the cards' spelling of the names is used. The
 * summaries describe each video in the third person: they are not quotes.
 *
 * The videos are web copies of the owner's files (H.264, capped bitrate,
 * keyframe every 2 s, faststart), with a poster frame taken at 10 s. Each
 * length is the copy's own duration, in seconds.
 */
export type Story = {
  id: string;
  name: string;
  role: string;
  summary: string;
  video: {
    src: string;
    poster: string;
    width: number;
    height: number;
    /** Seconds. */
    duration: number;
  };
};

export const stories = {
  title: ["What sandalwood growers", "say about SHASTRA."],
  items: [
    {
      id: "kavita-mishra",
      name: "Kavita Mishra",
      role: "Sandalwood grower · 2,580 trees",
      summary:
        "Why protecting sandalwood is the hardest part of growing it, and a tracker that sits inside the tree.",
      video: {
        src: "/assets/testimonials/kavita-mishra.mp4",
        poster: "/assets/testimonials/kavita-mishra-poster.webp",
        width: 480,
        height: 854,
        duration: 106,
      },
    },
    {
      id: "ramesh-balutagi",
      name: "Ramesh Balutagi",
      role: "Board Director, All India Sandalwood Growers, Processors & Exporters Association",
      summary:
        "As sandalwood prices rise, so does theft. He describes the alert that reaches the grower’s phone the moment trouble starts.",
      video: {
        src: "/assets/testimonials/ramesh-balutagi.mp4",
        poster: "/assets/testimonials/ramesh-balutagi-poster.webp",
        width: 848,
        height: 478,
        duration: 60,
      },
    },
  ] satisfies Story[],
};

/** 106 → "1:46". */
export function formatDuration(seconds: number) {
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
