import type { QuartzTransformerPlugin } from "../../quartz/plugins/types"
import { realDate } from "../../quartz/util/dates"

// Use the existing paths so links from older posts remain valid. The homepage,
// explorer, search results and feed all receive the same public titles.
const labels: Record<string, Record<string, string | number>> = {
  index: {
    heading: "연구 노트",
    description: "Hobeom의 논문 메모와 실험 기록, 개발 프로젝트",
  },
  "papers/index": {
    title: "Papers",
    summary: "논문 리뷰, 주요 그림과 표, 세미나 발표 자료",
    order: 1,
  },
  "welding/index": {
    title: "Physical AI",
    summary: "로봇의 지각과 제어, 시뮬레이션과 실제 환경의 차이",
    icon: "box",
    order: 2,
  },
  "ai/index": {
    title: "AI & Agents",
    summary: "언어 모델, 도구 호출, 에이전트의 성능 평가",
    icon: "workflow",
    order: 3,
  },
  "robotics/index": {
    title: "Methods",
    summary: "실험 설계, 센서 보정, 측정 오차와 데이터 분석",
    icon: "ruler",
    order: 4,
  },
  "projects/index": {
    title: "Projects",
    summary: "직접 만든 도구와 서비스의 설계, 구현 과정",
    order: 5,
  },
  "homelab/index": {
    title: "Systems",
    summary: "서버와 네트워크, 서비스 배포와 장애 복구",
    order: 6,
  },
  "papers/reading": { title: "3분 논문 발표에 남길 그림 한 장" },
  "welding/timeline": { title: "용접 영상과 전류 로그의 시간 동기화" },
  "projects/notebook": { title: "Quartz로 만든 HOBE.DEV의 첫 화면" },
  "ai/tool-trace": { title: "에이전트의 도구 호출 순서와 실패 지점" },
  "homelab/restore": { title: "백업 파일의 복원과 해시 검증" },
  "robotics/frames": { title: "카메라 좌표계에서 로봇 좌표계로" },
}

export const HobeMetadata: QuartzTransformerPlugin = () => ({
  name: "HobeMetadata",
  markdownPlugins: () => [
    () => (_tree, file) => {
      const { slug, frontmatter } = file.data
      // Use the same date in topic lists, the dashboard and the feed.
      if (realDate(file.data, "published")) file.data.defaultDateType = "published"
      if (slug && frontmatter && Object.hasOwn(labels, slug)) {
        Object.assign(frontmatter, labels[slug])
      }
    },
  ],
})
