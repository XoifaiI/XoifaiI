/*
  Profile: everything the profile README says, and the color it is drawn in. Edit this file,
  then run `npm run build` to redraw the images and rewrite README.md.

  contact      the pill under the tagline; the banner image links to its url
  projects     the one marked featured gets the large card, the rest stack beside it in order
    icon       a name from scripts/icons.mjs
    shape      the Material shape behind the icon: circle, clover, sunny or cookie
    hue        degrees the card's color turns around the color wheel from seed
    badge      optional, a pill with a flame in the card's top right corner
    description  at most two lines on its card; the build stops and says so if it is longer
  languages    in the order shown
  seed         the one color every other color is worked out from
*/

export const profile = {
  login: "XoifaiI",
  displayName: "XoifaiI",
  headline: "Systems Engineering · Cybersecurity · Cryptography",
  tagline: "Building secure, efficient software since Minecraft 1.8 (2014)",
  contact: {
    label: "Discord",
    handle: "xoifail",
    url: "https://discord.com/users/659428537211551754",
  },
  projects: [
    {
      name: "rbx-cryptography",
      icon: "encrypted",
      shape: "cookie",
      hue: 60,
      stack: "Luau",
      badge: "Popular",
      featured: true,
      description: "Hashes, ciphers and signatures in pure Luau, all the way up to post-quantum ML-KEM and ML-DSA.",
    },
    {
      name: "Courier",
      icon: "send",
      shape: "circle",
      hue: 0,
      stack: "Rust · Luau",
      description: "You write a schema, Courier writes typed Luau that packs every value into as few bits as it can.",
    },
    {
      name: "Ledger",
      icon: "database",
      shape: "clover",
      hue: 300,
      stack: "Luau · TLA+",
      description: "A Roblox datastore with no session locks, built by modelling its invariants in TLA+ first.",
    },
    {
      name: "rbx-bench",
      icon: "speed",
      shape: "sunny",
      hue: 160,
      stack: "Luau",
      description: "A Studio plugin for timing functions against each other, with flame graphs for the slow parts.",
    },
  ],
  languages: ["Rust", "C++", "C", "Zig", "Go", "Luau", "Lean", "TLA+", "Java", "Kotlin", "TypeScript", "Python"],
  seed: "#3D5AFE",
};
