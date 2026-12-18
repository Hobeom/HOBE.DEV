import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { fromHtml } from "hast-util-from-html"
import sharp from "sharp"
import { visit } from "unist-util-visit"
import { parse } from "yaml"

const read = (file) => readFileSync(file, "utf8")
// The optional drawing exporter bundles third-party Firebase configuration.
// Reject its return, including a renamed bundle. Never print a matched value.
assert.ok(!existsSync("public/static/excalidraw/exporter.js"), "Unexpected drawing exporter")
for (const file of readdirSync("public", { recursive: true })) {
  if (!/\.(?:js|mjs|html|css|json|xml|txt|svg|map)$/i.test(file)) continue
  const data = read("public/" + file)
  assert.ok(!/AIza[\w-]{35}/.test(data), `Google API key pattern in ${file}`)
  assert.ok(
    !data.includes("/static/excalidraw/exporter.js"),
    `Unexpected exporter reference in ${file}`,
  )
}
const { configuration } = parse(read("custom/hobe/hobe.yaml"))
const base = new URL(`https://${configuration.baseUrl}/`)
const index = JSON.parse(read("public/static/contentIndex.json"))
const pages = Object.entries(index).filter(([, page]) => page.filePath?.endsWith(".md"))
const hubs = pages.filter(([slug]) => /^[^/]+\/index$/.test(slug))
assert.ok(index.index && hubs.length, "Home or topic indexes missing")
const topics = new Set()
const textOf = (node) => node.value ?? node.children.map(textOf).join("")
function checkCard(card) {
  const parts = new Map()
  const latest = []
  visit(card, "element", (node) => {
    if (node.properties.className?.includes("hobe-latest")) latest.push(node)
    for (const name of node.properties.className ?? []) parts.set(name, node)
  })
  const topic = parts.get("db-card-title")
  const folder = decodeURIComponent(new URL(topic.properties.href, base).pathname.slice(1))
  const slug = folder + "index"
  assert.ok(index[slug] && !topics.has(slug), `Unknown or duplicate topic: ${slug}`)
  topics.add(slug)
  assert.equal(textOf(topic), index[slug].title, slug)
  const posts = pages.filter(([key]) => key.startsWith(folder) && !key.endsWith("/index"))
  assert.equal(textOf(parts.get("hobe-count")), `${posts.length}편`, slug)
  const expected = posts
    .sort(
      ([a, first], [b, second]) =>
        (Date.parse(second.date) || 0) - (Date.parse(first.date) || 0) || a.localeCompare(b),
    )
    .slice(0, 3)
  assert.equal(latest.length, expected.length, slug)
  for (const [i, link] of latest.entries()) {
    const target = decodeURIComponent(new URL(link.properties.href, base).pathname.slice(1))
    assert.equal(target, expected[i][0], `Latest post #${i + 1} in ${slug}`)
    assert.equal(textOf(link).trim(), index[target].title)
  }
}

const articleImages = new Set()
const verifiedImages = new Set()
async function verifyImage(path) {
  if (verifiedImages.has(path)) return
  const info = await sharp("public" + path).metadata()
  assert.deepEqual([info.format, info.width, info.height], ["png", 1200, 630], path)
  verifiedImages.add(path)
}
let links = 0
for (const [slug, page] of pages) {
  const path = `public/${slug}.html`
  const html = read(path)
  assert.ok(existsSync(`notes/${page.filePath}`), `Unexpected search result: ${slug}`)
  const url = new URL(slug.replace(/(^|\/)index$/, "$1"), base)
  let titles = 0
  let dates = 0
  let canonical
  const images = []
  visit(fromHtml(html), "element", (node) => {
    const { tagName, properties: props } = node
    if (tagName === "h1") titles++
    if (props.className?.includes("content-meta")) dates++
    if (slug === "index" && props.className?.includes("dc-topic-card")) checkCard(node)
    if (tagName === "link" && props.rel?.includes("canonical")) canonical = props.href
    if (
      tagName === "meta" &&
      ["og:image", "og:image:url", "twitter:image"].includes(props.property ?? props.name)
    ) {
      images.push([props.property ?? props.name, props.content])
    }
    if (tagName !== "a" || !props.href || props.href.startsWith("#")) return
    const dest = new URL(props.href, url)
    if (dest.origin !== base.origin) return
    const target = "public" + decodeURIComponent(dest.pathname)
    const candidates = dest.pathname.endsWith("/")
      ? [target + "index.html"]
      : [target, target + ".html"]
    assert.ok(candidates.some(existsSync), `${slug} → ${props.href}`)
    links++
  })
  assert.equal(titles, 1, `Missing or duplicate title: ${path}`)
  assert.ok(dates <= 1, `Duplicate metadata: ${path}`)
  assert.equal(canonical, url.href, path)
  assert.deepEqual(
    images.map(([name]) => name).sort(),
    ["og:image", "og:image:url", "twitter:image"],
    path,
  )
  const image = images[0][1]
  assert.ok(
    images.every(([, src]) => src === image),
    `Conflicting social images: ${slug}`,
  )
  const hub = /(^|\/)index$/.test(slug)
  const source = read("notes/" + page.filePath)
  const meta = parse(source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1] ?? "") ?? {}
  const custom = !hub && (meta.socialImage ?? meta.image ?? meta.cover)
  const stem = new URL(image).pathname.replace(/(?:-light)?\.png$/, "")
  if (hub) {
    assert.equal(stem, "/static/og-image", slug)
  } else {
    assert.match(stem, /^\/static\/social\/[a-f0-9]{24}$/, slug)
    assert.ok(!articleImages.has(stem), `Duplicate social URL: ${slug}`)
    articleImages.add(stem)
  }
  assert.ok(["dark", "light"].includes(meta.socialTheme ?? "light"), `Invalid socialTheme: ${slug}`)
  const suffix = custom || meta.socialTheme === "dark" ? ".png" : "-light.png"
  assert.equal(image, new URL(stem + suffix, base).href, slug)
  await verifyImage(stem + ".png")
  if (!custom) await verifyImage(stem + "-light.png")
  assert.doesNotMatch(
    html,
    /(?:href|src)="(?:https:\/\/devbook\.zip|https:\/\/github\.com\/grafanaKibana\/devbook\.zip\/(?:edit|issues)|\/_vercel\/insights)/,
  )
}
assert.deepEqual(
  topics,
  new Set(hubs.map(([slug]) => slug)),
  "Dashboard and topic indexes disagree",
)
console.log(
  `Verified ${pages.length} pages, ${topics.size} topic cards, ${links} internal links, ${articleImages.size} article images`,
)
