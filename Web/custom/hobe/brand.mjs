// Quartz's head references these PNGs. Replace only the emitted files.
import sharp from "sharp"

const mark =
  '<path fill="#a3e635" d="M18 18h12v20h20V18h12v44H50V49H30v13H18Z"/><circle cx="70" cy="56" r="5" fill="#fffce1"/>'
const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 84 80">
  <rect width="84" height="80" rx="18" fill="#101410"/>${mark}</svg>`
const card = (light = false) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs><pattern id="dot" width="26" height="26" patternUnits="userSpaceOnUse">
    <circle cx="3" cy="3" r="1.5" fill="${light ? "#dce2d8" : "#30392c"}"/></pattern></defs>
  <rect width="1200" height="630" fill="${light ? "#fafbf8" : "#101410"}"/>
  <rect width="1200" height="630" fill="url(#dot)"/>
  <text x="600" y="355" text-anchor="middle" fill="${light ? "#14180f" : "#fffce1"}" font-family="sans-serif"
    font-size="110" font-weight="bold">HOBE<tspan fill="${light ? "#437100" : "#a3e635"}">.</tspan>DEV</text>
</svg>`

await Promise.all([
  sharp(Buffer.from(logo)).png().toFile("public/static/icon.png"),
  sharp(Buffer.from(logo)).resize(48, 48).png().toFile("public/favicon.png"),
  sharp(Buffer.from(card())).png().toFile("public/static/og-image.png"),
  sharp(Buffer.from(card(true)))
    .png()
    .toFile("public/static/og-image-light.png"),
])
