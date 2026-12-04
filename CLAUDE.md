# CLAUDE.md — 디자인 규칙 (soonsoo1004.github.io)

> Claude Code가 저장소를 열 때 자동으로 읽는 파일입니다. 내용은 `AGENTS.md`와 같습니다(한쪽을 고치면 다른 쪽도 같이 고칩니다).



이 파일은 AI 코딩 도구(Claude Code·Codex)가 저장소를 열 때 자동으로 읽는 **디자인 시방서**입니다.
새 페이지·기존 페이지 수정 모두 아래 값만 씁니다. 규칙에 없는 색·크기를 새로 만들지 않습니다.

- 기준: 2026-12-05 `invite-hub.html` 전면 개편(색 72→8, 글자 25→6, 모서리 14→3, 그라데이션 46→0 실측)
- 근거: 메이커 에반 「바이브코딩 하는데 디자인에서 AI 냄새 나시는 분」의 6항목(값·부품·금지·문구·사진·마지막 확인)
- 브랜드 색은 `--brand` 한 줄만 바꾸면 전체가 따라옵니다.

## 1. 값 (tokens) — 이 값 밖의 색·크기를 새로 만들지 않는다

```css
:root{
  /* 강조는 하나 */
  --brand:#f2c879;          /* 골드 — 주요 버튼·선택 상태·강조 링크에만 */
  --brand-ink:#1a1408;      /* 브랜드 배경 위 글자 */

  /* 표면 3단 + 선 1단 (그라데이션 대신 이 4개로 위계) */
  --bg:#0b1018;
  --surface:#131a26;
  --surface-2:#1a2331;
  --line:#2b3648;

  /* 글자 2단 */
  --ink:#edf1f7;
  --muted:#9aa7bd;

  /* 상태색 2개 (강조색으로 쓰지 않는다) */
  --ok:#78dcb9;
  --danger:#ff9d8f;

  /* 글자 크기 6단계만. 소수점 px·clamp()·vw 금지 */
  --t1:11px;   /* 배지·각주·표 머리글 */
  --t2:12.5px; /* 카드 부제·본문 소·버튼 */
  --t3:14px;   /* 본문·입력창 */
  --t4:16px;   /* 기본 본문·화면 부제목 */
  --t5:19px;   /* 섹션 제목·카드 제목 */
  --t6:22px;   /* 화면 대표 제목 */

  /* 모서리 3값만 (모서리 없음 0px 포함 4값) */
  --r1:10px;   /* 작은 버튼·배지·입력창 */
  --r2:14px;   /* 카드·패널·모달 */
  --r3:999px;  /* 칩·알약형 배지 */

  /* 간격은 4px 배수만 */
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:20px; --s6:24px; --s7:32px;
  --tap:44px;  /* 터치 최소 높이 */
}
```

- 색은 반드시 `var(--…)`로 씁니다. `rgba(255,255,255,.13)` 같은 반투명 흰색을 여러 단계로 만들지 않습니다(같아 보여도 값이 다르면 다른 색으로 세어집니다).
- 투명도가 필요하면 `background:var(--bg);opacity:.78`처럼 **값은 토큰, 투명도는 opacity**로 줍니다.
- 줄간격: 본문 1.55 · 제목 1.3 · 버튼 1
- 자간: 한글 제목 `-0.02em`, 본문 `0`. **영문 대문자 자간 벌린 라벨(eyebrow) 금지.**
- 폰트: 한 종(`-apple-system, …, "Noto Sans KR", "Malgun Gothic", Roboto, sans-serif`), weight 400/700/800만.

## 2. 부품 (components) — 새로 그리지 말고 이 5개를 재사용한다

| 부품 | 상태 | 규칙 |
|---|---|---|
| 버튼(주요) | 기본·눌림·비활성 | 배경 `--brand`, 글자 `--brand-ink`, 높이 52px, `--r2` |
| 버튼(보조) | 기본·눌림 | 배경 `--surface-2`, 테두리 1px `--line`, 글자 `--ink`, 높이 44px 이상 |
| 카드 | 기본 | `--surface` + 1px `--line`, `--r2`, 그림자 없음 |
| 입력창 | 기본·포커스 | 높이 48px, 배경 `--surface-2`, 테두리 `--line`, 포커스 시 `--brand` 2px outline |
| 배지/칩 | 기본·선택 | 높이 44px, `--r3`, 선택 시 `--brand` 배경 + `--brand-ink` 글자 |
| 상태 화면 | 로딩·빈 결과·오류 | 오류 문구는 `--danger`, 성공·재고는 `--ok` |

## 3. 금지 (금지 목록은 구체적으로 쓴다 — "깔끔하게"는 효과 없음)

- 크림색·`#faf7f0` 계열 배경 금지
- 보라·파랑 그라데이션, radial 배경, glass(backdrop-filter) 금지. **화면당 그라데이션 0개**
- 카드마다 다른 강조색(hue) 금지 — 카드 구분은 이니셜 배지 + 한 가지 강조색으로
- 제목 한 줄만 기울인 글씨, 장식용 이탤릭, 3D 틸트/회전 금지
- 소수점 글자 크기(9.2·10.6·11.1px), `clamp()`, `vw` 글자 크기 금지
- 모서리 값 3종 초과(10·14·999만), 카드 안에 카드, 그림자+테두리 동시 사용 금지
- 이모지를 아이콘 대신 남용 금지 (한 화면 6개 이하)
- 인라인 `style=`로 색·크기 지정 금지 (토큰 클래스로)

## 4. 문구 (copy) — 지어낸 숫자·후기 금지

- **"이용자 12,000명", "별점 4.98", "후기 128개" 같은 수치를 만들지 않는다.** 실제 확인된 값만, 확인 날짜와 함께.
- 카드 한 줄 설명은 사실 1개 + 행동 1개.
- 영어 장식 문구(LET'S GET STARTED 류) 금지. 본문 언어 한 문장으로.
- 느낌표·"완벽한", "최고의" 같은 과장어 금지.

## 5. 사진 (images)

- **없는 이미지 주소를 지어내지 않는다.** `assets/` 안의 실제 파일만 참조.
- 저작권 안전 소스만: 직접 촬영, StockSnap·rawpixel(CC0), Unsplash·Pexels 라이선스.
- 사진이 없으면 회색 박스 대신 아이콘+텍스트 카드.
- 사진은 `loading="lazy"`, `width`/`height` 지정.

## 6. 마지막 확인 (self-check)

1. 화면 캡처를 떠서 **눈으로 본다.** 코드만 보고 "완료"라고 말하지 않는다.
2. 390px(모바일)·1280px(데스크톱) 두 폭에서 캡처하고, 아래 수치를 실측한다.
3. 브라우저 콘솔에 붙여 실행:

```js
(()=>{const T=new Set(['rgba(0, 0, 0, 0)','transparent','']),C=new Map(),F=new Map(),R=new Map();let G=0;
const add=(m,v)=>{if(v&&!T.has(v))m.set(v,(m.get(v)||0)+1)};
document.querySelectorAll('*').forEach(el=>{const cs=getComputedStyle(el);if(cs.display==='none')return;
add(C,cs.color);add(C,cs.backgroundColor);
for(const s of ['Top','Right','Bottom','Left']){if(parseFloat(cs['border'+s+'Width'])>0&&cs['border'+s+'Style']!=='none')add(C,cs['border'+s+'Color'])}
add(R,cs.borderRadius);
if(cs.backgroundImage.includes('gradient'))G++;
if([...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))add(F,cs.fontSize)});
const small=[...document.querySelectorAll('button,a[href],input,select,summary,[tabindex]')].filter(e=>{const r=e.getBoundingClientRect();return (r.width||r.height)&&r.height<43.5});
console.log('색',C.size,'글자',F.size,'모서리',R.size,'그라데이션',G,'터치44미만',small.length)})()

```

합격선: **색 12 이하 · 글자 7 이하 · 모서리 3 이하(0px 제외) · 그라데이션 3 이하 · 터치 44px 미만 0개 · 본문 대비 4.5:1 이상.**

4. 다국어 페이지는 KO/EN/JA 모두 전환해 제목이 잘리지 않는지 확인한다. 잘리면 **문구를 줄인다**(글자 크기를 깎지 않는다).
5. 320px에서도 가로 스크롤이 생기지 않는지 확인한다(`scrollWidth - clientWidth <= 0`).
