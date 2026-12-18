# HOBE.DEV 편집과 원본 업데이트

HOBE.DEV는 [DevBook](https://github.com/grafanaKibana/devbook.zip)을 포크해 원본 이력을 공유합니다. 사이트에 쓰는 설정과 컴포넌트는 [Web/custom/hobe](../../Web/custom/hobe/)에 모았습니다.

## 어디를 고칠까

| 바꾸려는 부분 | 파일 |
| --- | --- |
| 홈 소개, 주제 이름과 순서, 카드 설명, 예시 글 제목 | [editorial.ts](../../Web/custom/hobe/editorial.ts)의 `labels` |
| 새 주제와 탐색 메뉴 | [주제 폴더의 index.md](../../Web/notes/robotics/index.md)에 있는 `title`, `summary`, `order`, `icon`, `color` |
| 사이트 이름, 주소, 언어, 플러그인 설정 | [hobe.yaml](../../Web/custom/hobe/hobe.yaml) |
| 홈 카드와 원형 차트 | [dashboard.tsx](../../Web/custom/hobe/dashboard.tsx) |
| 한글 글꼴, 여백, 화면 너비별 배치 | [hobe.scss](../../Web/custom/hobe/hobe.scss) |
| 파비콘과 홈 공유 이미지 | [brand.mjs](../../Web/custom/hobe/brand.mjs) |
| 글별 공유 이미지와 주제별 그림 | [social.tsx](../../Web/custom/hobe/social.tsx), [social-art.ts](../../Web/custom/hobe/social-art.ts) |

새 주제는 `Web/notes/`에 폴더를 만들고 기존 주제의 `index.md`를 복사해 시작합니다. `icon`에는 Lucide 아이콘 이름을, `color`에는 따옴표로 감싼 여섯 자리 색상 코드를 씁니다. `"#4285ec"`처럼 입력하면 됩니다. 숫자 `order`가 작을수록 앞에 표시됩니다.

## 홈의 여섯 주제

주제 카드를 누르면 해당 주제의 글 목록이 열립니다. 카드 아래쪽의 글 제목을 누르면 본문으로 바로 이동합니다.

| 주제 | 다루는 내용 | 기존 주소 |
| --- | --- | --- |
| Papers | 논문 리뷰와 세미나 자료 | `/papers/` |
| Physical AI | 로봇의 지각과 제어, 시뮬레이션 | `/welding/` |
| AI & Agents | 언어 모델과 에이전트 평가 | `/ai/` |
| Methods | 실험 설계, 측정과 데이터 분석 | `/robotics/` |
| Projects | 직접 만든 도구와 서비스 | `/projects/` |
| Systems | 서버, 네트워크와 서비스 운영 | `/homelab/` |

주제별 글 목록은 최신순으로 정렬하고, 카드에는 그중 세 편까지 보여 줍니다. Markdown에 `published: 2026-12-18`처럼 발행일을 적어 두면 글을 고쳐도 순서가 바뀌지 않습니다. 발행일이 없으면 수정일을 씁니다.

카드와 원형 차트에는 주제별 전체 글 수가 표시됩니다. 주제 소개 페이지와 목록에서 숨긴 글은 세지 않습니다.

기존 링크를 유지하려고 폴더 이름을 그대로 뒀습니다. 홈, 탐색 메뉴, 검색 결과, RSS에는 `labels`에 지정한 값이 우선합니다. 예시 글을 교체할 때 해당 경로의 `labels` 항목을 지우면 새 Markdown의 제목이 표시됩니다.

## 글을 공유할 때 보이는 이미지

빌드하면 글마다 흰색과 어두운색 배경의 PNG 두 장이 생깁니다. 크기는 1200 × 630픽셀입니다. 글 제목은 홈페이지 카드와 같고, 아이콘과 색은 해당 주제에서 가져옵니다. 홈과 주제 목록에는 HOBE.DEV 로고가 표시됩니다.

홈과 글을 공유할 때는 기본으로 라이트 테마를 씁니다. 특정 글에 다크 테마를 쓰려면 해당 Markdown 파일의 맨 위 `---` 사이에 한 줄을 추가합니다.

```yaml
socialTheme: dark
```

직접 만든 표지를 쓰려면 `Web/custom/hobe/covers/`에 PNG, JPEG 또는 WebP 파일을 넣고 아래처럼 파일 이름만 적습니다. 이름에는 영문, 숫자, 밑줄, 하이픈을 쓸 수 있습니다.

```yaml
socialImage: calibration.png
```

직접 지정한 표지가 우선합니다. 가운데를 기준으로 1200 × 630에 맞춰 자르며 제목이나 로고를 덧붙이지 않습니다. 자동으로 만든 이미지는 `Web/public/static/social/`에서 확인할 수 있습니다. 한글이 제대로 나오려면 빌드하는 컴퓨터에 Apple SD Gothic Neo, 맑은 고딕, Noto Sans CJK KR 등 한글 글꼴이 필요합니다.

## 원본 변경 확인

저장소 루트에서 `git remote -v`로 `origin`이 본인 포크를 가리키는지 확인합니다. 원격 목록에 `upstream`이 없을 때만 다음 명령을 실행합니다.

```sh
git remote add upstream https://github.com/grafanaKibana/devbook.zip.git
git remote set-url --push upstream DISABLED
```

아래 명령으로 현재 버전과 원본의 차이를 확인합니다.

```sh
git fetch upstream main
git log --oneline HEAD..upstream/main
git diff --stat HEAD...upstream/main -- Web/
```

전체 병합에는 원작자의 노트, 백엔드, 워크플로 변경도 들어옵니다. 웹 코드만 필요한 경우에는 `git show <커밋>`으로 범위를 확인하고 독립적인 커밋만 `git cherry-pick <커밋>`으로 가져옵니다. 원본의 변경 사항을 모두 병합하려면 아래 명령을 실행합니다. 병합 결과를 살펴볼 수 있도록 커밋 직전에서 멈춥니다.

```sh
git merge --no-ff --no-commit upstream/main
git status
git diff --cached --stat
```

충돌이 생기면 `Web/quartz.ts`, `Web/quartz/styles/custom.scss`, `Web/package.json`에서 HOBE 설정과 홈 컴포넌트 연결을 확인합니다. [Quartz의 설정 상속](https://quartz.jzhao.xyz/configuration)을 사용하므로 원본과 다른 설정만 `hobe.yaml`에 적습니다. 병합을 취소하려면 커밋 전에 `git merge --abort`를 실행합니다.

## 빌드와 화면 확인

의존성이나 플러그인 잠금 파일이 바뀌었다면 [처음 설치할 때의 명령](../../README.md#로컬에서-보기)으로 다시 설치합니다. 다음 명령은 저장소 루트에서 실행합니다.

```sh
npm --prefix Web run build
npm --prefix Web run check:hobe
npm --prefix Web run serve
```

검사 스크립트는 각 주제에 카드가 하나씩 있는지, 표시된 글 수와 글 링크가 맞는지 확인합니다. 검색 색인, Markdown 경로, 제목, 대표 URL과 내부 링크도 검사합니다. 브라우저에서는 밝은 화면과 어두운 화면을 모두 열고, 주제 카드에서 목록과 본문으로 각각 이동해 봅니다.

이 포크에서는 원본의 배포와 정기 작업이 실행되지 않도록 GitHub Actions를 꺼 두었습니다. `baseUrl`은 사이트맵과 공유 링크에 쓰이며 도메인 연결과 호스팅은 별도로 설정합니다.
