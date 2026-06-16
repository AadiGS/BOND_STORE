/**
 * Inline SVG previews for the block picker.
 *
 * Each is a small, structural schematic of the block — not a real screenshot,
 * since the frontend doesn't exist yet. They're shipped as data: URIs so no
 * extra files or routing is involved.
 *
 * Brand-ish palette:
 *   #1A2B6D primary  |  #94A3B8 muted  |  #E2E8F0 surface  |  #FFFFFF base
 */

const W = 200
const H = 140

const svg = (body: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${body}</svg>`,
  )}`

const bg = (color: string) => `<rect width="${W}" height="${H}" fill="${color}"/>`
const headline = (x: number, y: number, w: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="10" rx="2" fill="#1A2B6D"/>`
const subline = (x: number, y: number, w: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="5" rx="2" fill="#94A3B8"/>`
const button = (x: number, y: number, w = 50, h = 14) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#1A2B6D"/>`
const card = (x: number, y: number, w: number, h: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#E2E8F0"/>`

export const previews = {
  hero: svg(
    bg('#E2E8F0') +
      headline(20, 40, 130) +
      subline(20, 58, 110) +
      subline(20, 70, 90) +
      button(20, 92),
  ),

  heroCarousel: svg(
    bg('#E2E8F0') +
      headline(20, 35, 120) +
      subline(20, 53, 100) +
      button(20, 78) +
      `<circle cx="90" cy="120" r="3" fill="#1A2B6D"/>` +
      `<circle cx="100" cy="120" r="3" fill="#94A3B8"/>` +
      `<circle cx="110" cy="120" r="3" fill="#94A3B8"/>`,
  ),

  featuredByTag: svg(
    bg('#FFFFFF') +
      headline(20, 14, 90) +
      subline(20, 28, 60) +
      card(20, 45, 50, 80) +
      card(75, 45, 50, 80) +
      card(130, 45, 50, 80),
  ),

  featuredById: svg(
    bg('#FFFFFF') +
      headline(20, 14, 90) +
      card(20, 35, 50, 90) +
      card(75, 35, 50, 90) +
      card(130, 35, 50, 90) +
      // little "pin" dots top-left of each card to suggest hand-picked
      `<circle cx="28" cy="43" r="3" fill="#1A2B6D"/>` +
      `<circle cx="83" cy="43" r="3" fill="#1A2B6D"/>` +
      `<circle cx="138" cy="43" r="3" fill="#1A2B6D"/>`,
  ),

  textBlock: svg(
    bg('#FFFFFF') +
      subline(30, 30, 140) +
      subline(30, 45, 140) +
      subline(30, 60, 140) +
      subline(30, 75, 110) +
      subline(30, 90, 140) +
      subline(30, 105, 90),
  ),

  twoColumn: svg(
    bg('#FFFFFF') +
      card(15, 20, 80, 100) +
      card(105, 20, 80, 100) +
      headline(22, 30, 60) +
      subline(22, 48, 60) +
      subline(22, 60, 50) +
      headline(112, 30, 60) +
      subline(112, 48, 60) +
      subline(112, 60, 50),
  ),

  faqAccordion: svg(
    bg('#FFFFFF') +
      // four collapsed rows; first one "open"
      `<rect x="20" y="20" width="160" height="22" rx="3" fill="#E2E8F0"/>` +
      headline(28, 28, 100) +
      `<rect x="20" y="46" width="160" height="14" rx="2" fill="#F1F5F9"/>` +
      subline(28, 51, 130) +
      `<rect x="20" y="68" width="160" height="22" rx="3" fill="#E2E8F0"/>` +
      headline(28, 76, 80) +
      `<rect x="20" y="94" width="160" height="22" rx="3" fill="#E2E8F0"/>` +
      headline(28, 102, 110),
  ),

  ctaBanner: svg(
    bg('#1A2B6D') +
      `<rect x="50" y="40" width="100" height="10" rx="2" fill="#FFFFFF"/>` +
      `<rect x="60" y="58" width="80" height="5" rx="2" fill="#94A3B8"/>` +
      `<rect x="75" y="85" width="50" height="16" rx="3" fill="#FFFFFF"/>`,
  ),

  statsCounters: svg(
    bg('#FFFFFF') +
      // three big numbers separated by gaps, label below each
      `<rect x="22" y="50" width="40" height="24" rx="3" fill="#1A2B6D"/>` +
      subline(22, 82, 40) +
      `<rect x="80" y="50" width="40" height="24" rx="3" fill="#1A2B6D"/>` +
      subline(80, 82, 40) +
      `<rect x="138" y="50" width="40" height="24" rx="3" fill="#1A2B6D"/>` +
      subline(138, 82, 40),
  ),

  logoStrip: svg(
    bg('#FFFFFF') +
      subline(20, 30, 60) +
      // six logo placeholders in a row
      `<rect x="18" y="55" width="22" height="28" rx="2" fill="#E2E8F0"/>` +
      `<rect x="46" y="55" width="22" height="28" rx="2" fill="#E2E8F0"/>` +
      `<rect x="74" y="55" width="22" height="28" rx="2" fill="#E2E8F0"/>` +
      `<rect x="102" y="55" width="22" height="28" rx="2" fill="#E2E8F0"/>` +
      `<rect x="130" y="55" width="22" height="28" rx="2" fill="#E2E8F0"/>` +
      `<rect x="158" y="55" width="22" height="28" rx="2" fill="#E2E8F0"/>`,
  ),

  comparisonTable: svg(
    bg('#FFFFFF') +
      // header row
      `<rect x="20" y="20" width="160" height="16" fill="#1A2B6D"/>` +
      // body rows with vertical dividers
      `<rect x="20" y="36" width="160" height="20" fill="#F1F5F9"/>` +
      `<rect x="20" y="56" width="160" height="20" fill="#FFFFFF"/>` +
      `<rect x="20" y="76" width="160" height="20" fill="#F1F5F9"/>` +
      `<rect x="20" y="96" width="160" height="20" fill="#FFFFFF"/>` +
      // column separators
      `<line x1="60" y1="20" x2="60" y2="116" stroke="#E2E8F0" stroke-width="1"/>` +
      `<line x1="100" y1="20" x2="100" y2="116" stroke="#E2E8F0" stroke-width="1"/>` +
      `<line x1="140" y1="20" x2="140" y2="116" stroke="#E2E8F0" stroke-width="1"/>`,
  ),

  calculatorEmbed: svg(
    bg('#FFFFFF') +
      card(40, 20, 120, 100) +
      // labels and inputs
      subline(50, 32, 40) +
      `<rect x="50" y="42" width="100" height="14" rx="2" fill="#FFFFFF" stroke="#94A3B8"/>` +
      subline(50, 64, 40) +
      `<rect x="50" y="74" width="100" height="14" rx="2" fill="#FFFFFF" stroke="#94A3B8"/>` +
      // big "result" bar
      `<rect x="50" y="98" width="100" height="14" rx="3" fill="#1A2B6D"/>`,
  ),

  testimonials: svg(
    bg('#FFFFFF') +
      // big quote box
      card(25, 30, 150, 80) +
      // quote mark
      `<text x="38" y="55" fill="#1A2B6D" font-size="20" font-family="serif">“</text>` +
      subline(50, 52, 110) +
      subline(50, 64, 110) +
      subline(50, 76, 80) +
      // avatar + name line
      `<circle cx="50" cy="100" r="6" fill="#1A2B6D"/>` +
      subline(62, 98, 60),
  ),

  imageGallery: svg(
    bg('#FFFFFF') +
      // 3x2 grid of small squares
      card(20, 20, 50, 45) +
      card(75, 20, 50, 45) +
      card(130, 20, 50, 45) +
      card(20, 70, 50, 45) +
      card(75, 70, 50, 45) +
      card(130, 70, 50, 45),
  ),
}
