/**
 * Web copies of official SHASTRA assets (see scripts/prepare-assets.mjs).
 * Dimensions are the intrinsic sizes of the generated files.
 */
export type Media = {
  src: string;
  width: number;
  height: number;
  alt: string;
};

export const logos = {
  horizontalEmerald: "/assets/logos/shastra-horizontal-emerald.svg",
  horizontalWhite: "/assets/logos/shastra-horizontal-white.svg",
  horizontalTangerineArrow: "/assets/logos/shastra-horizontal-tangerine-arrow.svg",
  /** width ÷ height of the horizontal logo viewBox */
  horizontalAspect: 4116.39 / 820.28,
} as const;

export const media = {
  trackerHero: {
    src: "/assets/tracker/tracker-hero.webp",
    width: 1162,
    height: 1963,
    alt: "The SHASTRA tracker: a dark threaded body topped by a round bark-tone cap.",
  },
  trackerSide: {
    src: "/assets/tracker/tracker-side.webp",
    width: 912,
    height: 1600,
    alt: "Side elevation of the SHASTRA tracker showing the threaded body under the cap.",
  },
  trackerCapTop: {
    src: "/assets/tracker/tracker-cap-top.webp",
    width: 1200,
    height: 1200,
    alt: "Top view of the bark-tone cap, the only part of the tracker visible on the tree.",
  },
  trackerExploded: {
    src: "/assets/tracker/tracker-exploded.webp",
    width: 2400,
    height: 862,
    alt: "Exploded view of the SHASTRA tracker with its internal components laid out in a line.",
  },
  trackerCutaway: {
    src: "/assets/tracker/tracker-cutaway.webp",
    width: 944,
    height: 1600,
    alt: "Cutaway of the SHASTRA tracker revealing the electronics inside the threaded body.",
  },
  trackerCapMacro: {
    src: "/assets/tracker/tracker-cap-macro.webp",
    width: 1600,
    height: 1422,
    alt: "Close-up cutaway of the bark-tone cap and the antenna beneath it.",
  },
  trackerInTrunk: {
    src: "/assets/tracker/tracker-in-trunk.webp",
    width: 800,
    height: 800,
    alt: "Close-up of the SHASTRA tracker being screwed into a tree trunk: its threaded body enters the bark beneath the bark-tone cap.",
  },
  gatewayTower: {
    src: "/assets/gateway/gateway-tower.webp",
    width: 411,
    height: 2400,
    alt: "Full-height view of the SHASTRA main gateway tower with its solar panel and antennas at the top.",
  },
  gatewayBox: {
    src: "/assets/gateway/gateway-box.webp",
    width: 1800,
    height: 1079,
    alt: "Close-up of the white SHASTRA gateway enclosure mounted on the tower crossarm.",
  },
  gatewayHead: {
    src: "/assets/gateway/gateway-head.webp",
    width: 926,
    height: 1600,
    alt: "Head of the SHASTRA main gateway: a solar panel and antennas above the white gateway enclosure.",
  },
  gatewayHeadAngle: {
    src: "/assets/gateway/gateway-head-angle.webp",
    width: 1376,
    height: 2246,
    alt: "The SHASTRA main gateway head seen from below: solar panel, antennas and the white SHASTRA enclosure on the mast.",
  },
  // A still of the How it works 3D tree, rendered from the same view
  // (scripts/network-tree-poster.mjs): its placeholder, and its stand-in
  // without WebGL.
  networkTree: {
    src: "/assets/images/network-tree-whole.webp",
    width: 516,
    height: 862,
    alt: "A tree on the farm with the SHASTRA tracker installed in its trunk.",
  },
  appHome: {
    src: "/assets/images/app-home.webp",
    width: 712,
    height: 1512,
    alt: "SHASTRA app home screen design showing farm status, tree counts and a farm map, with sample data.",
  },
  appFarmMap: {
    src: "/assets/images/app-farm-map.webp",
    width: 712,
    height: 1512,
    alt: "SHASTRA app farm map design showing trees and the gateway on a satellite map, with sample data.",
  },
} satisfies Record<string, Media>;
