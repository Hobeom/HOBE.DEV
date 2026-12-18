import type { QuartzComponent, QuartzComponentConstructor } from "../../quartz/components/types"
import type { QuartzPluginData } from "../../quartz/plugins/vfile"
import { resolveRelative, type FullSlug } from "../../quartz/util/path"
import { realDate } from "../../quartz/util/dates"
import { htmlToJsx } from "../../quartz/util/jsx"
import { lucideInner } from "../lib/lucide-icons"

function Icon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: lucideInner(name) ?? lucideInner("folder")! }}
    />
  )
}

// Quartz supplies filtered pages. Omit virtual pages and unlisted notes from both
// the counts and the links, and never scan the upstream vault on disk.
function topicsFor(allFiles: QuartzPluginData[]) {
  const files = allFiles.filter(
    (file) =>
      file.slug &&
      file.relativePath?.endsWith(".md") &&
      !file.unlisted &&
      file.frontmatter?.publish === true,
  )
  const hubs = files.filter((file) => /^[^/]+\/index$/.test(file.slug!))
  const notes = files.filter((file) => !/(^|\/)index$/.test(file.slug!))
  const stamp = (file: QuartzPluginData) =>
    (realDate(file, "published") ?? realDate(file, "modified"))?.getTime() ?? 0
  return hubs
    .map((hub) => {
      const fm = hub.frontmatter!
      const prefix = hub.slug!.slice(0, -"index".length)
      const entries = notes
        .filter((note) => note.slug!.startsWith(prefix))
        .sort((a, b) => stamp(b) - stamp(a) || a.slug!.localeCompare(b.slug!))
      const color = String(fm.color ?? "")
      return {
        slug: hub.slug!,
        title: fm.title,
        summary: String(fm.summary ?? ""),
        icon: String(fm.icon ?? "folder"),
        order: Number(fm.order ?? Infinity),
        color: /^#[0-9a-f]{6}$/i.test(color) ? color : "#74934d",
        count: entries.length,
        latest: entries.slice(0, 3),
      }
    })
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug))
}

function Distribution({ topics }: { topics: ReturnType<typeof topicsFor> }) {
  const total = topics.reduce((sum, topic) => sum + topic.count, 0)
  let offset = 0
  return (
    <div class="hobe-ring" role="img" aria-label={`전체 노트 ${total}편, 주제별 글 수 비율`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="45" stroke="var(--lightgray)" />
        {topics
          .filter((topic) => topic.count)
          .map((topic) => {
            const start = offset
            const length = (topic.count * 100) / total
            offset += length
            const gap = length === 100 ? 0 : Math.min(1, length * 0.12)
            return (
              <circle
                cx="50"
                cy="50"
                r="45"
                pathLength="100"
                stroke={topic.color}
                stroke-dasharray={`${length - gap} ${100 - length + gap}`}
                stroke-dashoffset={-start}
              />
            )
          })}
      </svg>
      <strong>
        {total}
        <span>편</span>
      </strong>
    </div>
  )
}

export function withDashboard(original: QuartzComponentConstructor): QuartzComponentConstructor {
  const Article = original(undefined)
  const Body: QuartzComponent = (props) => {
    const { fileData, allFiles, tree } = props
    if (fileData.slug !== "index") return <Article {...props} />
    const topics = topicsFor(allFiles)
    const href = (slug: FullSlug) => resolveRelative(fileData.slug!, slug)
    const home = fileData.frontmatter!
    return (
      <article class="popover-hint">
        <div class="markdown-preview-view markdown-rendered">
          <div class="dc-topic-dashboard">
            <section class="db-card dc-progress-hero" aria-labelledby="hobe-title">
              <div>
                <h1 id="hobe-title">{String(home.heading ?? home.title)}</h1>
                <p>{home.description}</p>
              </div>
              <Distribution topics={topics} />
            </section>
            {htmlToJsx(fileData.filePath!, tree)}
            <section class="dc-topic-grid" aria-label={`주제 ${topics.length}개`}>
              {topics.map((topic) => (
                <div class="db-card dc-topic-card" style={{ "--topic": topic.color }}>
                  <div class="dc-topic-title">
                    <span class="dc-topic-chip">
                      <Icon name={topic.icon} />
                    </span>
                    <a class="db-card-title" href={href(topic.slug)}>
                      {topic.title}
                    </a>
                    <span class="hobe-count">{topic.count}편</span>
                  </div>
                  <p>{topic.summary}</p>
                  {topic.latest.map((post) => (
                    <a key={post.slug} class="hobe-latest" href={href(post.slug!)}>
                      <span>{post.frontmatter!.title}</span>
                      <Icon name="arrow-up-right" />
                    </a>
                  ))}
                </div>
              ))}
            </section>
          </div>
        </div>
      </article>
    )
  }
  return () => Object.assign(Body, Article)
}
