---
title: Quartz로 만든 HOBE.DEV의 첫 화면
icon: panels-top-left
publish: true
---

[devbook.zip](https://github.com/grafanaKibana/devbook.zip)을 포크한 이유는 첫 화면의 카드였다. 주제마다 색이 하나씩 있고 그 위에 원형 차트가 붙어 있었다. 카드에 들어가는 이름과 글 목록만 바꾸면 내 블로그가 될 것 같았다.

그런데 웹사이트 코드가 모인 `Web/`에는 정작 카드 목록을 만드는 코드가 없었다.

## 첫 화면은 노트 한 편이었다

카드를 그리는 코드는 [원본의 Vault/Home/index.md](https://github.com/grafanaKibana/devbook.zip/blob/4c7b4ded96e564c7283661b040a01f37aea9b316/Vault/Home/index.md)에 있었다. Markdown 파일을 열면 첫머리에 꽤 긴 `datacorejsx` 블록이 나온다. Obsidian에서 하위 폴더의 주제 노트를 찾고, 각 폴더의 글을 세고, 카드까지 그린다. Quartz가 받는 건 이 결과를 내보낸 HTML이다.

내가 원한 작업 순서는 단순했다. 글을 하나 쓰고 빌드하면 홈에 그 제목이 떴으면 했다. 마침 Quartz는 사이트를 만들 때 이미 공개할 글을 한 번 추려 놓는다. [홈 컴포넌트](https://github.com/Hobeom/HOBE.DEV/blob/main/Web/custom/hobe/dashboard.tsx)에서 그 목록을 받아 카드를 그리기로 했다.

## Markdown은 열세 개인데 글은 여섯 편

글을 한 편씩 채워 넣은 뒤의 폴더 구조다. 주제 여섯 개 중 하나만 펼쳐 봤다.

```text
notes/
  index.md           홈
  papers/
    index.md         주제 소개
    reading.md       글
  …
```

홈 한 장, 주제 소개 여섯 장, 글 여섯 편이다. 폴더별로 Markdown 파일 수를 그대로 세면 논문 글을 하나 썼는데 카드에는 벌써 두 편이 뜬다. 그래서 `index.md`는 어느 깊이에 있든 글 수에서 뺐다.

카드 아래에는 가장 최근에 발행한 글의 제목을 붙인다. 발행일이 없으면 수정일을 쓴다. 덕분에 발행일을 적어 둔 글은 오탈자 하나 고쳤다고 다시 맨 위로 올라오지 않는다.

제목은 한 번 더 손이 갔다. 첫 글을 여러 번 고치면서 [표시할 제목을 따로 적어 뒀더니](https://github.com/Hobeom/HOBE.DEV/blob/main/Web/custom/hobe/editorial.ts) Markdown에 적힌 제목과 화면에 뜨는 제목이 달라졌다. 그 차이가 [검색 결과](../ai/tool-trace.md)에까지 영향을 줬다.

## 원 안에 뭘 넣을까

원본의 원형 차트에는 노트가 얼마나 정리됐는지가 반영된다. 새로 만든 노트에는 0, 쓰는 중이면 50, 내용을 충분히 갖췄으면 100이라는 가중치가 붙는다.

블로그에 올려 둔 글의 완성도를 매번 숫자로 매기기는 어려웠다. 그래서 가운데에는 공개 글 수를, 둘레에는 주제별 비율을 표시했다. 첫 여섯 편을 올리니 공교롭게도 여섯 조각의 크기가 다 같았다.

이 상태에서 [Papers](../papers/index.md)에 글을 한 편 더 쓰면 파란 조각은 전체의 2/7이 된다. 다른 다섯 조각은 1/7씩으로 줄어든다. 카드에서는 주제마다 가장 최근에 쓴 글을, 원에서는 그동안 어느 분야에 글을 많이 썼는지 볼 수 있다.
