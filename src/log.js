// 기록: 이 브라우저(localStorage)에만 저장한다. config.send_to_server가 false인 동안 어디로도 보내지 않는다.
// 사건 하나 = { t: 시작 후 ms, ev: 종류, ...내용 }. 형식은 시제품 A의 공통 기록 명세(v3)를 따르되 B에 맞게 줄였다.
window.LOG = (function () {
  const C = window.CONFIG;
  let S = null;
  const t0 = performance.now();

  function rid() {
    const a = new Uint8Array(8); crypto.getRandomValues(a);
    return Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
  }
  function save() { try { localStorage.setItem(C.storage_key, JSON.stringify(S)); } catch (e) {} }

  function start(cond) {
    S = {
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
    S.events.push(Object.assign({ t: Math.round(performance.now() - t0), ev: type }, data || {}));
    save();
  }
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
