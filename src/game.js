// 시제품 B 「우리 동네 소식판」 본체
// 흐름: 동의 → (사전 귀인) → 도입 → 첫째·둘째·셋째 날(소식판·이장 묻기) → 일지(원인 책임) → 마을 회의 예산(처치 책임)
//       → 게임 밖 질문(사후 귀인·플라시보·목적 추측·경험) → 엔딩 → 사후 설명·기록 내려받기
// ?auto=1 이면 첫 보기를 골라 끝까지 자동 진행한다(화면 점검용).
(function () {
  const C = window.CONFIG, S = window.STORY, L = window.LOG;
  const Q = new URLSearchParams(location.search);
  let AUTO = Q.get("auto") === "1";
  // 화면 점검용: ?auto=1&stop=ask 처럼 쓰면 그 장면에서 자동 진행을 멈춘다(dialog·news·ask·journal·budget)
  const halt = name => { if (Q.get("stop") === name) AUTO = false; };
  const $ = s => document.querySelector(s);
  const sleep = ms => new Promise(r => setTimeout(r, AUTO ? 0 : ms));

  // ── 조건 배정 ──
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cond = {
    frame: C.frames.includes(Q.get("frame")) ? Q.get("frame") : pick(C.frames),
    gender: C.genders.includes(Q.get("gender")) ? Q.get("gender") : pick(C.genders),
    assigned: (Q.get("frame") || Q.get("gender")) ? "url" : "random"
  };
  const R = S.people.resident[cond.gender];
  const fill = s => s.replace(/\{resident\}/g, R.name).replace(/\{resident_short\}/g, R.short)
                     .replace(/\{town\}/g, S.town).replace(/\{county\}/g, S.county).replace(/\{units\}/g, C.budget_units);
  if (Q.get("dev") === "1") $("#devinfo").textContent = `${cond.frame} · ${cond.gender} · ${C.measure}${C.crisis_rhetoric ? " · 위기" : ""}`;

  // ── 화면 도구 ──
  function setBg(key, tone) {
    const src = S.backgrounds[key];
    $("#bg").style.backgroundImage = src ? `url(${src})` : "none";
    $("#bg").className = tone || "";
  }
  function showPortrait(who) {
    const p = $("#portrait");
    const src = who === "head" ? S.people.head.portrait : null;
    if (src) { p.querySelector("img").src = src; p.classList.add("show"); } else p.classList.remove("show");
  }
  function speakerName(who) {
    if (who === "head") return S.people.head.name;
    if (who === "resident") return R.name;
    if (who === "me") return S.people.me.name;
    return "";
  }

  // 대사: 한 글자씩. 누르면 다 보이고, 다시 누르면 다음.
  function say(who, text) {
    return new Promise(resolve => {
      const d = $("#dialog"), tx = $("#text");
      text = fill(text);
      d.classList.remove("hidden", "waiting");
      $("#name").textContent = speakerName(who);
      showPortrait(who);
      tx.textContent = "";
      let i = 0, done = false, skipped = false;
      const shown = performance.now();
      const finish = () => { done = true; tx.textContent = text; d.classList.add("waiting"); };
      const tick = () => { if (done) return; i++; tx.textContent = text.slice(0, i); if (i >= text.length) finish(); else setTimeout(tick, C.type_ms); };
      if (AUTO) finish(); else tick();
      const onClick = () => {
        if (!done) { skipped = true; finish(); return; }
        d.removeEventListener("click", onClick);
        L.ev("line", { who, ms: Math.round(performance.now() - shown), skipped });
        resolve();
      };
      d.addEventListener("click", onClick);
      if (AUTO) setTimeout(onClick, 0);
    });
  }
  async function lines(arr) { for (const l of arr || []) await say(l.who, l.text); }
  function hideDialog() { $("#dialog").classList.add("hidden"); showPortrait(null); }

  // 패널: html을 넣고, 버튼 처리기는 호출한 쪽에서. 닫을 때 resolve.
  // 게임 밖 질문(body.outside)일 때는 종이(.paper) 대신 일반 문서(.sheet) 모양으로 바꾼다.
  function panel(html) {
    const p = $("#panel"); p.innerHTML = html; p.classList.remove("hidden"); hideDialog();
    if (document.body.classList.contains("outside")) p.querySelectorAll(".paper").forEach(e => { e.classList.remove("paper"); e.classList.add("sheet"); });
    return p;
  }
  const outside = on => document.body.classList.toggle("outside", on);
  function closePanel() { $("#panel").classList.add("hidden"); $("#panel").innerHTML = ""; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const click = el => AUTO && setTimeout(() => el && el.click(), 0);

  // 하나 고르기
  function choose(title, q, options, key, opts) {
    opts = opts || {};
    return new Promise(resolve => {
      const order = opts.shuffle ? shuffle(options) : options;
      const p = panel(`<div class="paper"><h2>${esc(title)}</h2>${q ? `<div>${esc(q)}</div>` : ""}<div class="row" style="display:block">${
        order.map(o => `<button class="opt" data-id="${o.id}">${esc(fill(o.text))}</button>`).join("")}</div></div>`);
      const t = performance.now();
      p.querySelectorAll("button.opt").forEach(b => b.onclick = () => {
        const o = options.find(x => x.id === b.dataset.id);
        L.ev("choice", { key, id: o.id, code: o.code, rt: Math.round(performance.now() - t), order: order.map(x => x.id) });
        L.answer(key, o.id);
        closePanel(); resolve(o);
      });
      click(p.querySelector("button.opt"));
    });
  }

  // ── 1단계: 동의(게임 밖, 일반 문서 화면) ──
  function consent() {
    return new Promise(resolve => {
      const c = S.consent;
      document.body.classList.add("outside");
      const p = panel(`<div class="sheet"><div class="outside-note">${esc(c.outside_note)}</div><h1>${esc(c.title)}</h1>
        ${c.body.map(b => `<p>${esc(b)}</p>`).join("")}
        <div class="row"><button class="go" id="ok">${esc(c.agree)}</button><button id="no">${esc(c.quit)}</button></div></div>`);
      const leave = ok => { document.body.classList.remove("outside"); closePanel(); resolve(ok); };
      p.querySelector("#ok").onclick = () => leave(true);
      p.querySelector("#no").onclick = () => leave(false);
      click(p.querySelector("#ok"));
      if (Q.get("stop") === "title") setTimeout(() => p.querySelector("#ok").click(), 0); // 스크린숏용: 제목 화면에서 멈춤
    });
  }

  // ── 2단계: 제목 화면(게임 안) ──
  function titleScreen() {
    return new Promise(resolve => {
      const T = S.title_screen;
      const p = panel(`<div class="title-screen"><div class="t1">${esc(T.title)}</div><div class="t2">${esc(T.sub)}</div>
        <button class="go" id="start">${esc(T.start)}</button></div>`);
      p.classList.add("clear");
      p.querySelector("#start").onclick = () => { p.classList.remove("clear"); closePanel(); resolve(); };
      click(p.querySelector("#start"));
    });
  }

  // ── 소식판: 그날 소식 하나 + (선택) 게시판 ──
  function newsBoard(dayIdx, newsKey) {
    return new Promise(resolve => {
      const n = S.news[newsKey][cond.frame];
      const title = fill(C.crisis_rhetoric ? n.title_crisis : n.title);
      const p = panel(`<div class="paper"><h2>${esc(S.town)} 소식판</h2><div class="sub">오늘 붙은 글을 눌러 읽어 보세요.</div>
        <div class="board-list"><div class="board-item" id="item">${esc(title)}</div></div>
        <div class="row"><button id="close" disabled>소식판 닫기</button></div></div>`);
      L.ev("board_shown", { day: dayIdx + 1, news: newsKey, frame: cond.frame });
      let read = 0;
      p.querySelector("#item").onclick = async () => {
        await readNews(newsKey, title, fill(n.body), dayIdx);
        read++;
        p.querySelector("#item").classList.add("read");
        p.querySelector("#close").disabled = false;
      };
      p.querySelector("#close").onclick = () => { L.ev("board_closed", { day: dayIdx + 1, reads: read }); closePanel(); resolve(); };
      if (AUTO) (async () => { p.querySelector("#item").click(); await sleep(1); p.querySelector("#close").click(); })();
    });
  }
  function readNews(newsKey, title, body, dayIdx) {
    return new Promise(resolve => {
      const keep = $("#panel").firstElementChild;
      const p = panel(`<div class="paper news"><h2>${esc(title)}</h2><p>${esc(body)}</p>
        <div class="row"><button id="back" disabled>목록으로</button></div></div>`);
      const t = performance.now();
      const b = p.querySelector("#back");
      setTimeout(() => { b.disabled = false; }, AUTO ? 0 : C.min_news_ms);
      b.onclick = () => {
        L.ev("news_read", { day: dayIdx + 1, news: newsKey, frame: cond.frame, ms: Math.round(performance.now() - t), chars: body.length });
        $("#panel").innerHTML = ""; $("#panel").appendChild(keep);
        resolve();
      };
      if (AUTO) setTimeout(() => b.click(), 0);
    });
  }

  // ── 게시판 의견(사회적 단서 처치 후보, 기본 꺼짐) ──
  function boardComments() {
    return new Promise(resolve => {
      const B = S.board;
      const p = panel(`<div class="paper"><h2>${esc(B.title)}</h2>${B.comments.map(c => `<div class="comment">${esc(c)}</div>`).join("")}
        <div class="row"><button id="close">닫기</button></div></div>`);
      const t = performance.now();
      p.querySelector("#close").onclick = () => { L.ev("comments_read", { ms: Math.round(performance.now() - t) }); closePanel(); resolve(); };
      click(p.querySelector("#close"));
    });
  }

  // ── 게임 안 선택지: 대사창에 질문을 띄운 채 장면 위에 버튼을 띄운다(스크롤 없음) ──
  function floatChoose(who, prompt, buttons, opts) {
    opts = opts || {};
    return new Promise(resolve => {
      const d = $("#dialog");
      d.classList.remove("hidden", "waiting");
      $("#name").textContent = speakerName(who); showPortrait(who);
      $("#text").textContent = fill(prompt);
      const box = $("#choices");
      box.innerHTML = buttons.map(b => `<button data-id="${b.id}" class="${b.sub ? "sub" : ""}">${esc(fill(b.text))}</button>`).join("") +
        (opts.free ? `<div class="free"><input type="text" maxlength="80" placeholder="${esc(opts.free)}"><button data-id="__free">묻기</button></div>` : "");
      box.classList.remove("hidden");
      const t = performance.now();
      const done = r => { box.classList.add("hidden"); box.innerHTML = ""; resolve(Object.assign({ rt: Math.round(performance.now() - t) }, r)); };
      box.querySelectorAll("button").forEach(b => b.onclick = () => {
        if (b.dataset.id === "__free") { const v = box.querySelector("input").value.trim(); if (v) done({ id: null, free: v }); return; }
        done({ id: b.dataset.id, free: null });
      });
      if (AUTO) setTimeout(() => (opts.autoPick ? box.querySelector(`button[data-id="${opts.autoPick}"]`) : box.querySelector("button")).click(), 0);
    });
  }

  // ── 이장에게 묻기(K: 규칙 기반) ──
  async function ask(dayIdx, askedSet) {
    const A = S.ask;
    for (let k = 0; k < A.max_per_day; k++) {
      const left = A.questions.filter(q => !askedSet.has(q.id));
      const r = await floatChoose("head", k === 0 ? A.prompt_line : A.again_line,
        left.map(q => ({ id: q.id, text: q.text })).concat([{ id: "__skip", text: "(이제 됐어요)", sub: true }]),
        { free: "직접 물어보기", autoPick: k === 0 ? undefined : "__skip" });
      if (r.id === "__skip") { L.ev("ask_skip", { day: dayIdx + 1, asked: k }); break; }
      let q = r.id ? A.questions.find(x => x.id === r.id) : null, matched = r.id;
      if (!q) {
        const hit = A.keywords.find(kw => kw.words.some(w => r.free.includes(w)));
        matched = hit ? hit.id : "unknown";
        q = hit ? A.questions.find(x => x.id === hit.id) : null;
      }
      L.ev("ask", { day: dayIdx + 1, picked: r.id, free: r.free, matched, rt: r.rt, npc: C.npc_mode, shown: left.map(x => x.id) });
      if (r.id) askedSet.add(r.id);
      await say("me", r.free || q.text);
      await say("head", q ? q.answer : A.unknown);
    }
  }

  // ── 일지: 원인 책임 ──
  function journal() {
    return new Promise(resolve => {
      const J = S.journal;
      const order = shuffle(J.options);
      const p = panel(`<div class="paper fit"><h2>${esc(J.title)}</h2><div class="q">${esc(J.open_q)}</div><textarea id="open" maxlength="600"></textarea>
        <div class="q">${esc(J.choice_q)}</div><div class="opt-grid">${order.map(o => `<button class="opt" data-id="${o.id}">${esc(o.text)}</button>`).join("")}</div>
        <div class="row"><button class="go" id="done" disabled>일지 덮기</button></div></div>`);
      const t = performance.now(); let sel = null;
      p.querySelectorAll("button.opt").forEach(b => b.onclick = () => {
        p.querySelectorAll("button.opt").forEach(x => x.classList.remove("on")); b.classList.add("on");
        sel = J.options.find(o => o.id === b.dataset.id); p.querySelector("#done").disabled = false;
      });
      p.querySelector("#done").onclick = () => {
        const open = p.querySelector("#open").value.trim();
        L.ev("journal", { open_chars: open.length, choice: sel.id, code: sel.code, order: order.map(o => o.id), ms: Math.round(performance.now() - t) });
        L.answer("causal_open", open); L.answer("causal_choice", sel.id);
        closePanel(); resolve(sel);
      };
      if (AUTO) { p.querySelector("#open").value = "(자동 점검)"; p.querySelector("button.opt").click(); p.querySelector("#done").click(); }
    });
  }

  // ── 마을 회의 예산: 처치 책임 ──
  function budget() {
    return new Promise(resolve => {
      const B = S.budget, U = C.budget_units;
      const order = shuffle(B.items);
      const alloc = Object.fromEntries(B.items.map(i => [i.id, 0]));
      const p = panel(`<div class="paper fit"><h2>${esc(B.title)}</h2><div class="sub">${esc(fill(B.instruction))}</div>
        <div id="rows">${order.map(i => `<div class="budget-row" data-id="${i.id}"><span>${esc(i.text)}</span>
          <button class="small minus">−</button><span class="n">0</span><button class="small plus">+</button>
          <div class="cells" style="grid-column:1/-1"></div></div>`).join("")}</div>
        <div class="left" id="left"></div><div class="row"><button class="go" id="done" disabled>의견 내기</button></div></div>`);
      const t = performance.now(); const moves = [];
      const used = () => Object.values(alloc).reduce((a, b) => a + b, 0);
      const draw = () => {
        p.querySelectorAll(".budget-row").forEach(r => {
          const v = alloc[r.dataset.id];
          r.querySelector(".n").textContent = v;
          r.querySelector(".cells").innerHTML = "<i></i>".repeat(v);
          r.querySelector(".plus").disabled = used() >= U; r.querySelector(".minus").disabled = v <= 0;
        });
        p.querySelector("#left").textContent = `남은 예산 ${U - used()}칸`;
        p.querySelector("#done").disabled = used() !== U;
      };
      p.querySelectorAll(".budget-row").forEach(r => {
        r.querySelector(".plus").onclick = () => { if (used() < U) { alloc[r.dataset.id]++; moves.push([r.dataset.id, 1]); draw(); } };
        r.querySelector(".minus").onclick = () => { if (alloc[r.dataset.id] > 0) { alloc[r.dataset.id]--; moves.push([r.dataset.id, -1]); draw(); } };
      });
      draw();
      p.querySelector("#done").onclick = () => {
        const byCode = {};
        B.items.forEach(i => { byCode[i.code] = (byCode[i.code] || 0) + alloc[i.id]; });
        L.ev("budget", { alloc, by_code: byCode, order: order.map(i => i.id), moves: moves.length, ms: Math.round(performance.now() - t) });
        L.answer("budget", alloc);
        closePanel(); resolve(alloc);
      };
      if (AUTO) { for (let k = 0; k < U; k++) p.querySelectorAll(".plus")[k % order.length].click(); p.querySelector("#done").click(); }
    });
  }

  // ── 척도 문항 묶음(플라시보, 경험) ──
  function scales(title, note, items, scale, keyPrefix) {
    return new Promise(resolve => {
      const p = panel(`<div class="paper"><h2>${esc(title)}</h2>${note ? `<div class="sub">${esc(note)}</div>` : ""}
        ${items.map(it => `<div class="q">${esc(it.q)}</div><div class="scale" data-id="${it.id}">${(it.scale || scale).map((s, k) =>
          `<button data-v="${k + 1}">${esc(s)}</button>`).join("")}</div>`).join("")}
        <div class="row"><button class="go" id="done" disabled>다음</button></div></div>`);
      const val = {};
      p.querySelectorAll(".scale").forEach(sc => sc.querySelectorAll("button").forEach(b => b.onclick = () => {
        sc.querySelectorAll("button").forEach(x => x.classList.remove("on")); b.classList.add("on");
        val[sc.dataset.id] = +b.dataset.v; p.querySelector("#done").disabled = Object.keys(val).length < items.length;
      }));
      p.querySelector("#done").onclick = () => { Object.entries(val).forEach(([k, v]) => L.answer(keyPrefix + k, v)); closePanel(); resolve(val); };
      if (AUTO) { p.querySelectorAll(".scale").forEach(sc => sc.querySelector("button").click()); p.querySelector("#done").click(); }
    });
  }
  function openText(title, q, key) {
    return new Promise(resolve => {
      const p = panel(`<div class="paper"><h2>${esc(title)}</h2><div class="q">${esc(q)}</div><textarea id="v" maxlength="600"></textarea>
        <div class="row"><button class="go" id="done">다음</button></div></div>`);
      p.querySelector("#done").onclick = () => { L.answer(key, p.querySelector("#v").value.trim()); closePanel(); resolve(); };
      click(p.querySelector("#done"));
    });
  }

  // ── 끝: 사후 설명, 기록 내려받기·지우기 ──
  function finish(endingText) {
    const s = L.get();
    panel(`<div class="paper"><h2>1년 뒤</h2><p>${esc(endingText)}</p><p>${esc(S.endings.common)}</p><hr>
      ${S.debrief.map(d => `<p>${esc(d)}</p>`).join("")}
      <div class="sub">이 판의 조건: 소식 방식 ${cond.frame === "episodic" ? "한 사람의 사연" : "통계와 구조"} · 기록 번호 ${s ? s.sid : "-"}</div>
      <div class="row"><button class="go" id="dl">내 기록 내려받기</button><button id="wipe">이 브라우저의 기록 지우기</button>
      <button id="again">처음부터 다시</button></div></div>`);
    $("#dl").onclick = () => L.download();
    $("#wipe").onclick = () => { L.wipe(); $("#wipe").textContent = "지웠습니다"; $("#wipe").disabled = true; $("#dl").disabled = true; };
    $("#again").onclick = () => location.reload();
    document.body.dataset.done = "1";
    if (AUTO) { const pre = document.createElement("pre"); pre.id = "autolog"; pre.hidden = true; pre.textContent = JSON.stringify(s); document.body.appendChild(pre); }
  }

  $("#btn-quit").onclick = () => {
    if (!L.get()) return;
    L.ev("quit");
    panel(`<div class="paper"><h2>그만두었습니다</h2><p>지금까지의 기록을 지울까요, 남길까요?</p>
      <div class="row"><button id="wipe">기록 지우기</button><button id="keep">남기기</button><button id="dl">내려받기</button></div></div>`);
    $("#wipe").onclick = () => { L.wipe(); $("#panel").innerHTML = `<div class="paper"><p>기록을 지웠습니다. 창을 닫아도 됩니다.</p></div>`; };
    $("#keep").onclick = () => { $("#panel").innerHTML = `<div class="paper"><p>기록은 이 브라우저에만 남아 있습니다. 창을 닫아도 됩니다.</p></div>`; };
    $("#dl").onclick = () => L.download();
  };

  // ── 전체 흐름 ──
  async function main() {
    setBg("street");
    if (!(await consent())) { document.body.classList.add("outside"); panel(`<div class="sheet"><p>그만두었습니다. 기록은 남지 않았습니다. 창을 닫아도 됩니다.</p></div>`); return; }
    L.start(cond);
    L.ev("consent");
    if (C.pre_attribution) { const P = S.pre_attribution; outside(true); await choose(P.title, P.q, P.options, "pre_attribution", { shuffle: false }); outside(false); }
    await titleScreen();
    L.ev("title_start");

    halt("dialog");
    await lines(S.intro);
    const asked = new Set();
    for (let d = 0; d < S.days.length; d++) {
      const D = S.days[d];
      $("#daylabel").textContent = `${S.town} · ${D.label}`;
      setBg("street", d === 2 ? "dusk" : "");
      L.ev("day_start", { day: d + 1 });
      await lines(D.opening);
      if (d === 0) halt("news");
      await newsBoard(d, D.news);
      if (C.board_comments && d === 1) await boardComments();
      await lines(D.after);
      if (d === 0) halt("ask");
      await ask(d, asked);
    }

    // 측정
    $("#daylabel").textContent = `${S.town} · 셋째 날 저녁`;
    setBg("street", "night");
    halt("journal");
    if (C.measure !== "treatment") await journal();
    let alloc = null;
    if (C.measure !== "causal") { await lines(S.budget.intro); halt("budget"); alloc = await budget(); }
    hideDialog();
    $("#daylabel").textContent = "";
    outside(true);

    if (C.pre_attribution) { const P = S.pre_attribution; await choose("마지막으로", P.q, P.options, "post_attribution", { shuffle: false }); }
    if (C.placebo_items) await scales(S.placebo.title, S.placebo.note, S.placebo.items, null, "placebo_");
    if (C.purpose_guess) await openText("짐작해 보기", S.purpose.q, "purpose_guess");
    if (C.experience_items) await scales(S.experience.title, "", S.experience.items, S.experience.scale, "exp_");

    // 엔딩(측정이 끝난 뒤에만)
    let ending = S.endings.tie;
    if (alloc) {
      const max = Math.max(...Object.values(alloc));
      const tops = Object.keys(alloc).filter(k => alloc[k] === max);
      if (tops.length === 1) ending = S.endings[tops[0]];
    }
    outside(false);
    L.ev("end", { ending: ending === S.endings.tie ? "tie" : "top" });
    $("#daylabel").textContent = "";
    finish(ending);
  }
  main();
})();
