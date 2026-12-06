// 기록: 이 브라우저(localStorage)에만 저장한다. config.send_to_server가 false인 동안 어디로도 보내지 않는다.
// 세션 하나 = { schema, game, sid, ... events[], answers{} }, 사건 하나 = { seq, t: 시작 후 ms, ev: 종류, ...내용 }.
// 형식: 게임방법론_시제품\공통_기록명세_v4.md (B·C·D 공통 머리 + 게임별 사건). A(JSONL)로는 공통_기록변환.py로 바꾼다.
window.LOG = (function () {
  const C = window.CONFIG;
  let S = null;
  const t0 = performance.now();

  function rid() {
    const a = new Uint8Array(8); crypto.getRandomValues(a);
    return Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
  }
  function save() { try { localStorage.setItem(C.storage_key, JSON.stringify(S)); } catch (e) {} }

  // 같은 브라우저 재방문 판별용 무작위 기기 ID와 판 번호(개인 식별 아님. A의 device·run_no와 같은 뜻)
  function device() {
    const k = "game_method_device";
    let d = null, n = 0;
    try { d = localStorage.getItem(k); n = +(localStorage.getItem(k + "_runs_" + C.storage_key) || 0); } catch (e) {}
    if (!d) { d = rid(); try { localStorage.setItem(k, d); } catch (e) {} }
    try { localStorage.setItem(k + "_runs_" + C.storage_key, String(n + 1)); } catch (e) {}
    return { device: d, run_no: n + 1 };
  }
  function start(cond) {
    const Q = new URLSearchParams(location.search), auto = Q.get("auto") === "1", dv = device();
    S = {
      schema: "game-log-v4",
      game: String(C.version).charAt(0),          // B / C / D
      agent: auto ? "auto" : "human",             // 자동 점검 플레이(?auto=1)와 사람 플레이를 가른다
      test_session: auto || Q.get("test") === "1", // 개발자 점검 기록(?test=1 또는 자동). 분석에서 뺀다
      consent_version: C.consent_version || C.version,
      device: dv.device, run_no: dv.run_no,
      sid: rid(),
      version: C.version,
      started_at: new Date().toISOString(),
      cond: cond,
      settings: { measure: C.measure, crisis_rhetoric: C.crisis_rhetoric, board_comments: C.board_comments, npc_mode: C.npc_mode },
      env: { w: innerWidth, h: innerHeight, lang: navigator.language },
      events: [],
      answers: {}
    };
    save();
    return S;
  }
  function ev(type, data) {
    if (!S) return;
    S.events.push(Object.assign({ seq: S.events.length, t: Math.round(performance.now() - t0), ev: type }, data || {}));
    save();
  }
  // 탭 숨김·복귀(A의 tab과 같은 뜻). 다른 창을 보고 있던 시간을 가려낸다
  document.addEventListener("visibilitychange", () => ev("tab", { state: document.hidden ? "hidden" : "visible" }));
  function answer(key, value) {
    if (!S) return;
    S.answers[key] = value;
    ev("answer", { key: key, value: value });
  }
  function download() {
    if (!S) return;
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `uri_dongne_${S.sid}.json`;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function wipe() { S = null; try { localStorage.removeItem(C.storage_key); } catch (e) {} }

  return { start, ev, answer, download, wipe, get: () => S };
})();
