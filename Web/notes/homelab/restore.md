---
title: 백업 파일의 복원과 해시 검증
icon: archive-restore
publish: true
---

```text
README.md: OK
```

이 한 줄을 봤을 때도 복원한 [README](https://github.com/Hobeom/HOBE.DEV#readme)에는 그림이 빠져 있었다. HOBE.DEV 첫 화면을 찍어 둔 이미지다.

README에는 밝은 화면과 어두운 화면에 쓸 캡처가 각각 한 장씩 들어간다. 정확히는 두 PNG 파일의 경로만 적혀 있다. 문서를 열어 봐도 지금 쓰는 화면 모드에 따라 한 장만 보인다. 백업에서 뭘 꺼내 봐야 할지 고민하다가 이 세 파일로 작은 복원 실험을 했다.

## 원본이 보이지 않는 곳에서 열기

macOS에서 저장소 최상위 폴더를 열었다. 세 파일 모두 마지막 커밋 이후 바뀌지 않은 걸 확인하고 작업 폴더에서 해시를 구했다. 같은 버전의 파일을 Git에서 꺼내 tar로 묶었다.

```sh
work=$(mktemp -d)
dir=docs/hobe
light=$dir/home-light.png
dark=$dir/home-dark.png
shasum -a 256 README.md \
  "$light" "$dark" \
  > "$work/SHA256"
git archive -o \
  "$work/notes.tar" HEAD \
  README.md "$light" "$dark"
```

복원할 곳은 임시 디렉터리 안에 따로 만들었다. 원본 옆에 문서만 풀면 상대 경로를 따라 원래 있던 그림이 열릴 수 있다. 그러면 그림까지 복원했다고 착각하기 쉽다.

```sh
cd "$work"
mkdir restore
cd restore
tar -xf ../notes.tar \
  README.md
shasum -a 256 -c ../SHA256
```

README 옆에는 `OK`가, 두 PNG 옆에는 `FAILED open or read`가 떴다. 아직 꺼내지 않은 두 파일을 읽을 수 없다는 뜻이다. 해시를 비교할 수 있었던 파일은 README 하나뿐이니 PNG가 손상됐는지는 아직 알 수 없다.

## 빠진 그림 두 장을 꺼냈다

```sh
tar -xf ../notes.tar \
  "$light" "$dark"
shasum -a 256 -c ../SHA256
```

```text
README.md: OK
docs/hobe/home-light.png: OK
docs/hobe/home-dark.png: OK
```

이제 세 파일 모두 처음 기록한 값과 일치한다. PNG 두 장의 크기도 각각 1440 × 860 픽셀로 읽혔다.

여기까지 해도 README에 적힌 경로에 오타가 있으면 그림은 뜨지 않는다. 복원한 문서를 HTML로 열어 화면 모드를 바꿔 봤다. 브라우저가 읽어 온 파일이 `home-light.png`에서 `home-dark.png`로 바뀌었고, 양쪽 모두 [홈 카드](../projects/notebook.md)가 보였다.

이번에 확인한 범위는 이 문서와 캡처 두 장이다. 다음에 복원할 문서를 고른다면 첨부 파일이 다른 폴더에 흩어져 있는 노트를 고르겠다. 본문만 멀쩡하게 돌아와도 한동안 눈치채기 어려운 쪽이니까.
