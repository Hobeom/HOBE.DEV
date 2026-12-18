import sharp from "sharp"
import { escapeHTML } from "../../quartz/util/escape"
import { lucideInner } from "../lib/lucide-icons"

type Card = { title: string; topic: string; color: string; icon: string }

// Topic illustrations share a 360 × 360 drawing area and inherit the hub colour.
function illustration(icon: string, paper: string, ink: string) {
  switch (icon) {
    case "book-open-text":
      return `<g transform="rotate(9 180 180)">
        <rect x="102" y="39" width="221" height="286" rx="14" opacity=".32"/>
        <rect x="81" y="47" width="221" height="286" rx="14" fill="${paper}" opacity=".65"/>
      </g>
      <g transform="rotate(-8 180 180)">
        <rect x="52" y="24" width="226" height="292" rx="12" fill="${paper}"/>
        <path d="M82 59h107" stroke-width="10"/>
        <path d="M82 85h160M82 105h120M82 265h160M82 286h86" opacity=".55"/>
        <path d="M82 131v105h165" opacity=".55"/>
        <path d="M85 158C120 158 104 195 156 197S214 217 243 217" opacity=".65" stroke-dasharray="6 9"/>
        <path d="M85 141C103 139 121 145 132 177S160 222 239 227" stroke-width="6"/>
        <circle cx="132" cy="177" r="7" fill="${ink}" stroke="none"/>
      </g>`
    case "box":
      return `<path d="M30 70H338M30 182H338M30 294H338" opacity=".45" stroke-dasharray="4 9"/>
        <path d="M115 36V322M198 36V322" stroke-dasharray="7 11" opacity=".7"/>
        <path d="M20 151H110Q115 151 115 146V76Q115 70 121 70H249V151H340" stroke-width="6"/>
        <path d="M20 290L40 292L61 287L92 292L106 284L114 295L129 290H170L186 294L198 201L212 256L229 216L246 243L264 228L285 231L301 290H342" stroke-width="6"/>
        <path d="M115 180H198M127 169l-12 11 12 11M186 169l12 11-12 11" stroke="${ink}"/>
        <g fill="${ink}" stroke="none"><circle cx="115" cy="70" r="8"/><circle cx="198" cy="201" r="8"/></g>`
    case "workflow":
      return `<path d="M68 180H290M67 180C145 180 102 300 185 300S228 180 300 180" stroke-dasharray="6 10" opacity=".5"/>
        <path d="M60 180C132 180 107 60 180 60S228 180 300 180" stroke-width="7"/>
        <g fill="${paper}">
          <circle cx="54" cy="180" r="32"/><circle cx="305" cy="180" r="32"/>
          <rect x="145" y="25" width="70" height="70" rx="17"/>
          <rect x="149" y="149" width="62" height="62" rx="15" stroke-opacity=".8"/>
          <rect x="149" y="269" width="62" height="62" rx="15" stroke-opacity=".6"/>
        </g>
        <path d="M166 60l10 10 18-21M43 180h22m-9-10 10 10-10 10" stroke="${ink}" stroke-width="5"/>
        <path d="M170 180h20M170 300h20" opacity=".65"/>
        <circle cx="305" cy="180" r="11" stroke="${ink}" fill="${ink}"/>`
    case "ruler":
      return `<g opacity=".4" stroke-width="2">
        <path d="M10 245l177-88 166 83-177 88zM49 265l178-88M93 287l177-88M136 308l177-88M141 180l167 83M96 202l167 83M52 224l167 83"/>
        </g>
        <path d="M85 231V31m-11 15 11-15 11 15M85 231l167 83m-17 3 17-3-6-17M85 231l242-121m-19-3 19 3-8 17" stroke-width="5"/>
        <path d="M85 133L234 65V248L85 231M234 65L302 178L234 248" stroke-dasharray="5 10" opacity=".7"/>
        <path d="M85 231L234 65" stroke="${ink}" stroke-width="5"/>
        <circle cx="85" cy="231" r="9" fill="${paper}"/>
        <circle cx="234" cy="65" r="22" opacity=".6"/>
        <circle cx="234" cy="65" r="8" fill="${ink}" stroke="none"/>`
    case "blocks":
      return `<g transform="translate(6 38) skewY(-7)">
        <rect x="65" y="31" width="274" height="248" rx="16" opacity=".38"/>
        <rect x="40" y="48" width="274" height="248" rx="16" fill="${paper}" stroke-opacity=".65"/>
        <rect x="15" y="65" width="274" height="248" rx="16" fill="${paper}"/>
        <path d="M17 108H287"/><path d="M37 87h1m13 0h1m13 0h1" stroke-width="7"/>
        ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${38 + (i % 3) * 80}" y="${132 + Math.floor(i / 3) * 85}" width="68" height="73" rx="7" fill="currentColor" fill-opacity="${i === 0 ? 0.7 : 0.12}" stroke-width="3"/>`).join("")}
        <path d="M180 215l21 62 12-21 25-6z" fill="${ink}" stroke="${paper}" stroke-width="5"/>
      </g>`
    case "server":
      return `<path d="M46 84v176a126 46 0 0 0 252 0V84a126 46 0 0 0 -252 0" fill="${paper}"/>
        <ellipse cx="172" cy="84" rx="126" ry="46" fill="currentColor" fill-opacity=".15"/>
        <path d="M46 143a126 46 0 0 0 252 0M46 202a126 46 0 0 0 252 0"/>
        <path d="M79 147l2 1M79 206l2 1M79 265l2 1" stroke="${ink}" stroke-width="9"/>
        <circle cx="267" cy="260" r="66" fill="${paper}" stroke-width="6"/>
        <path d="M236 261l22 22 40-48" stroke="${ink}" stroke-width="9"/>`
    default:
      return `<g transform="translate(48 48) scale(11)" stroke-width="1">${lucideInner(icon) ?? lucideInner("book-open")}</g>`
  }
}

function balanceTitle(title: string): string {
  const words = title.trim().split(/\s+/)
  const width = (s: string) =>
    Array.from(s).reduce((n, c) => n + (c === " " ? 0.3 : /[ -~]/.test(c) ? 0.62 : 1), 0)
  if (width(title) < 9 || words.length < 2) return title
  // Split long headings recursively at word boundaries, including Korean.
  if (width(title) > 23) {
    let at = 1
    while (at < words.length - 1 && width(words.slice(0, at + 1).join(" ")) <= 12) at++
    return words.slice(0, at).join(" ") + "\n" + balanceTitle(words.slice(at).join(" "))
  }
  let best = Infinity
  let result = title
  for (let i = 1; i < words.length; i++) {
    const left = words.slice(0, i).join(" ")
    const right = words.slice(i).join(" ")
    const score = Math.abs(width(left) - width(right)) - (/[와과]$/.test(left) ? 6 : 0)
    if (score < best) {
      best = score
      result = left + "\n" + right
    }
  }
  return result
}

export async function drawCard({ title, topic, color, icon }: Card, theme: "light" | "dark") {
  const light = theme === "light"
  const paper = light ? "#fafbf8" : "#101410"
  const ink = light ? "#14180f" : "#fffce1"
  // Preserve the topic hue but deepen fine lines against the light background.
  const accent = light
    ? color.replace(/[a-f0-9]{2}/gi, (channel) =>
        Math.round(parseInt(channel, 16) * 0.68)
          .toString(16)
          .padStart(2, "0"),
      )
    : color
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" color="${accent}">
    <defs>
      <pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.4" fill="${light ? "#dce2d8" : "#344035"}"/>
      </pattern>
      <radialGradient id="halo">
        <stop stop-color="${color}" stop-opacity="${light ? ".12" : ".18"}"/>
        <stop offset="1" stop-color="${color}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="630" fill="${paper}"/>
    <rect width="1200" height="630" fill="url(#dots)"/>
    <circle cx="946" cy="315" r="400" fill="url(#halo)"/>
    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      <g transform="translate(77 78) scale(1.85)" stroke-width="2">${lucideInner(icon) ?? lucideInner("book-open")}</g>
      <g transform="translate(764 135)" stroke-width="4">${illustration(icon, paper, ink)}</g>
    </g>
    <text x="139" y="113" fill="${accent}" font-family="sans-serif" font-weight="bold" font-size="36">${escapeHTML(topic)}</text>
    <text x="78" y="545" fill="${ink}" font-family="sans-serif" font-size="36" font-weight="bold">HOBE<tspan fill="${light ? "#437100" : "#a3e635"}">.</tspan>DEV</text>
  </svg>`

  const lines = balanceTitle(title)
  const text = `<span foreground="${ink}">${escapeHTML(lines)}</span>`
  // Render the title as text so measured glyphs determine the final fit.
  const layer = await sharp({
    text: {
      text,
      font: "Apple SD Gothic Neo, Noto Sans CJK KR, Malgun Gothic, sans-serif Bold 80",
      // Keep a balanced pair intact. Only longer titles need additional wrapping.
      ...(lines.includes("\n") ? {} : { width: 855 }),
      wrap: "word-char",
      spacing: 12,
      rgba: true,
    },
  })
    .png()
    .toBuffer()
  const { data, info } = await sharp(layer)
    .resize(636, 300, { fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer({ resolveWithObject: true })
  return sharp(Buffer.from(svg))
    .composite([{ input: data, left: 80, top: Math.round((630 - info.height) / 2) }])
    .png()
    .toBuffer()
}
