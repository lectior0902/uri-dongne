// 시제품 B 「우리 동네 소식판」 설정
// 이론 쪽 결정(연구계획서 v7 8절)과 조건을 여기서 켜고 끈다. 문구는 data/story.js.
// 주소 뒤에 ?frame=episodic&gender=f 처럼 붙이면 조건을 고정해서 볼 수 있다.
window.CONFIG = {
  version: "B-0.1 (2026-12-06, 시험판)",

  // ── 처치: 소식의 프레임 (Iyengar 1996) ──
  // episodic = 일화형(구체적 사례), thematic = 주제형(통계·구조적 맥락)
  frames: ["episodic", "thematic"],

  // ── 성별 단서: 이사하는 주민(일화의 주인공)의 성별을 무작위 배정 ──
  genders: ["f", "m"],

  // ── v7 8절 3: 측정의 중심 ──
  // "both" = 일지(원인 책임) + 마을 회의 예산(처치 책임), "causal" = 일지만, "treatment" = 예산만
  measure: "both",

  // ── v7 8절 4: 위기 강도. true면 소식 제목에 '소멸' 수사가 붙은 판을 쓴다(무작위 아님, 전체 적용) ──
  crisis_rhetoric: false,

  // ── 게시판 의견 다툼(사회적 단서 처치 후보). 첫 시험판에서는 끔 ──
  board_comments: false,

  // ── v7 8절 5: 이장 응답 방식. 이 공개판은 서버가 없어 규칙 기반(K)만 동작 ──
  npc_mode: "K",

  // ── 측정 보조 ──
  pre_attribution: true,   // 게임 전 일반 귀인 1문항 (사후에 같은 문항 반복)
  placebo_items: true,     // Dafoe et al. (2018): 프레임이 배경 믿음(집값·일자리 등)까지 바꾸는지 보는 플라시보 문항
  purpose_guess: true,     // Orne (1962): 목적 추측 문항
  experience_items: true,  // 재미·몰입·친근감 (시제품 A와 같은 문항)

  // ── 화면 ──
  type_ms: 32,             // 글자 출력 속도(모든 조건 같게)
  min_news_ms: 3000,       // 소식 최소 표시 시간
  budget_units: 10,        // 마을 회의 예산 단위 수 (1단위 = 1천만 원)

  // ── 기록 ──
  storage_key: "uri_dongne_B",
  send_to_server: false    // IRB 전에는 false. 기록은 이 브라우저에만 저장되고, 직접 내려받을 수만 있다.
};
