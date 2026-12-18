import { createHash } from "node:crypto"
import { readFileSync, realpathSync } from "node:fs"
import { resolve } from "node:path"
import sharp from "sharp"
import { write } from "../../quartz/plugins/emitters/helpers"
import type { QuartzEmitterPlugin } from "../../quartz/plugins/types"
import type { QuartzPluginData } from "../../quartz/plugins/vfile"
import type { BuildCtx } from "../../quartz/util/ctx"
import type { FullSlug } from "../../quartz/util/path"
import { drawCard } from "./social-art"

function coverImage(value: unknown) {
  if (value == null) return
  if (typeof value !== "string" || !/^[\w-]+\.(png|jpe?g|webp)$/i.test(value)) {
    throw new Error("socialImage must be a PNG, JPEG or WebP filename in custom/hobe/covers/")
  }
  const path = resolve("custom/hobe/covers", value)
  if (realpathSync(path) !== path) throw new Error("Linked cover files are not allowed")
  return readFileSync(path)
}

function article(ctx: BuildCtx, file: QuartzPluginData) {
  const { slug, frontmatter } = file
  if (
    !slug ||
    /(^|\/)index$/.test(slug) ||
    !file.relativePath?.endsWith(".md") ||
    frontmatter?.publish !== true ||
    file.unlisted
  )
    return

  const topic = ctx.trie?.findNode([slug.split("/")[0]])?.data?.frontmatter
  const color = String(topic?.color ?? "")
  const card = {
    title: String(frontmatter.title),
    topic: String(topic?.title ?? ctx.cfg.configuration.pageTitle),
    icon: String(topic?.icon ?? "book-open"),
    color: /^#[a-f0-9]{6}$/i.test(color) ? color : "#a3e635",
  }
  const cover = coverImage(frontmatter.socialImage)
  // New URLs for changed titles or covers, without invalidating unrelated posts.
  const hash = createHash("sha256").update(JSON.stringify([1, slug, card]))
  if (cover) hash.update(cover)
  const path = `static/social/${hash.digest("hex").slice(0, 24)}` as FullSlug
  return { path, card, cover }
}

function sharePath(ctx: BuildCtx, file: QuartzPluginData) {
  const post = article(ctx, file)
  const base = post?.path ?? "static/og-image"
  if (post?.cover) return base
  return file.frontmatter?.socialTheme === "dark" ? base : base + "-light"
}

// Quartz omits its default image tags when this emitter is present.
export const SocialImages: QuartzEmitterPlugin = () => ({
  name: "CustomOgImages",
  externalResources(ctx) {
    return {
      additionalHead: [
        (file) => {
          const path = sharePath(ctx, file)
          const url = `https://${ctx.cfg.configuration.baseUrl}/${path}.png`
          return (
            <>
              <meta property="og:image" content={url} />
              <meta property="og:image:url" content={url} />
              <meta property="og:image:type" content="image/png" />
              <meta property="og:image:width" content="1200" />
              <meta property="og:image:height" content="630" />
              <meta name="twitter:image" content={url} />
            </>
          )
        },
      ],
    }
  },
  async *emit(ctx, content) {
    for (const [, file] of content) {
      const post = article(ctx, file.data)
      if (!post) continue
      if (post.cover) {
        const png = await sharp(post.cover)
          .rotate()
          .resize(1200, 630, { fit: "cover" })
          .png()
          .toBuffer()
        yield await write({ ctx, slug: post.path, ext: ".png", content: png })
        continue
      }
      for (const theme of ["dark", "light"] as const) {
        const slug = (theme === "light" ? post.path + "-light" : post.path) as FullSlug
        yield await write({ ctx, slug, ext: ".png", content: await drawCard(post.card, theme) })
      }
    }
  },
})
