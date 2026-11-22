# DS 피드백

2026-11-08의 8건은 DS R28(`0.6.0`)에서 닫혔다. 2026-11-22에 0.6.0으로 올리며 우회를 걷어 냈다(Link, Stepper, `font-semibold`, Collapsible `-mx-3` 삭제). 남긴 것: 레지스터 표 한 줄 여러 항목은 가독성 설계(첫 화면에 표 전체)가 정한 배치라 `max-h-96` 스크롤로 되돌리지 않았고, 챕터 그리드의 `break-keep wrap-break-word`는 Prose 밖 글자 때문에 남겼다(아래 2026-11-22 항목).

- 2026-11-08 · 목차·챕터 · 링크(`a`) 스타일이 Prose 안에만 있다. 목차 제목 링크와 "← 목차" 같은 내비 링크를 Prose로 감싸 빌려 썼다. 링크 컴포넌트나 링크 클래스가 있으면 좋겠다. Prose의 `a`에는 DS 컴포넌트가 쓰는 `focus-visible` 외곽선도 없다. · design-flow
- 2026-11-08 · 챕터 · Collapsible에 `disabled`가 없다. 접힌 ✓ 단계 카드를 Collapsible 대신 ghost Button으로 바꿔 비활성을 표현했다. · design-flow
- 2026-11-08 · 챕터 · Collapsible 트리거·패널의 `px-3`이 같은 카드의 문단보다 12px 들여써진다. 소비 쪽에서 `-mx-3`으로 당겨 맞췄다. · design-flow
- 2026-11-08 · 챕터 · 96px 넘는 높이 유틸리티가 없어 긴 Table(레지스터 39줄)을 스크롤 영역으로 가둘 수 없다. 표를 한 줄에 두 항목씩 놓아 높이를 줄이는 것으로 대신했다. · design-flow
- 2026-11-08 · 챕터 · 굵기 유틸리티가 없다. 토큰이 `--font-weight-*`를 비워 `font-semibold`·`font-bold` 클래스가 만들어지지 않는다(굵기는 `text-lg` 이상에 묶여 있다). 바뀐 값 강조를 `<strong>`의 기본 굵기(`bolder`)로 대신했다. · design-flow
- 2026-11-08 · 챕터 · 단계 진행 표시(Stepper)가 없다. 지난·지금·남은 단계를 `size-6 rounded-full` Box에 Text·Icon을 넣은 번호 원과 ghost Button으로 직접 그렸다. · design-flow
- 2026-11-08 · 챕터 · Prose가 한국어 줄바꿈(`word-break: keep-all`)을 기본으로 주지 않아 줄이 음절 중간에서 끊긴다. 소비 쪽에서 `break-keep wrap-break-word`를 걸었다. · impeccable critique
- 2026-11-08 · 챕터 · Collapsible 모양이 평문 줄 하나뿐이라 "더 읽기"와 확인 질문이 같은 모양이다. 구역 제목과 구분선으로 갈랐다. Button은 `label`이 곧 접근성 이름이라 "완료" 같은 상태 글을 숨겨 넣을 통로가 없어, sr-only 글을 버튼 밖 h2 안에 두었다. · impeccable critique
- 2026-11-22 · 목차·챕터 · README "폰트 로딩"이 JetBrains Mono를 `@fontsource-variable/jetbrains-mono`로도 받을 수 있다고 적었지만 그 패키지의 패밀리 이름은 `JetBrains Mono Variable`이라 `--font-mono`("JetBrains Mono")에 걸리지 않는다. 정적 `@fontsource/jetbrains-mono` 400·600·700을 썼다. · design-flow
- 2026-11-22 · 챕터 · Stepper에 비활성 상태가 없다. 시작 상태를 만드는 동안 지난 단계를 누르면 소비 쪽 `onSelect`가 무시할 뿐 비활성으로 보이지 않는다. Stepper의 단계 이름은 `p`라 제목 목차에서 빠져, 펼친 단계 안의 "해 보기"·"확인 질문"을 h3에서 h2로 올렸다. · design-flow
- 2026-11-22 · 챕터 · 한국어 줄바꿈이 Prose·Callout에만 있다. 단계 이름, 버튼, 상태 줄, 표 같은 Prose 밖 글자도 음절 중간에서 끊겨 챕터 그리드의 `break-keep wrap-break-word`를 남겼다. · design-flow
