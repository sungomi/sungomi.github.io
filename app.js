(() => {
  // projects.js의 구조가 크게 바뀌면 숫자를 올려 예전 임시 저장본이 새 내용을 가리지 않게 합니다. (admin.js와 같아야 함)
  const STORAGE_CONFIG_KEY = "sungomi_arc_config_v9";
  const STORAGE_PROJECTS_KEY = "sungomi_arc_projects_v9";

  const OS = {
    macos: ["macOS", `<path fill="currentColor" d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.500c.73-.83 1.94-1.460 2.940-1.500.13 1.170-.34 2.350-1.040 3.190-.69.85-1.830 1.510-2.950 1.420-.15-1.150.41-2.350 1.050-3.110z"/>`],
    windows: ["Windows", `<path fill="currentColor" d="M3 5.550 10.350 4.500v7.100H3zm0 12.900 7.350 1.050v-7.050H3zm8.250 1.180L21 21v-8.550h-9.750zm0-15.260v7.230H21V3z"/>`],
    ios: ["iPhone", `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="6" y="2.500" width="12" height="19" rx="3"/><path d="M10.500 18.500h3"/></g>`],
    android: ["Android", `<path fill="currentColor" d="M4 17a8 8 0 0 1 3.300-6.500L5.700 7.700l1.300-.8 1.700 2.900a8.500 8.500 0 0 1 6.600 0L17 6.900l1.300.8-1.600 2.800A8 8 0 0 1 20 17zm4.500-2.300a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm7 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"/>`],
    chrome: ["Chrome", `<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.600"/><path d="M12 8.400h8.200M8.900 13.800 4.800 6.700M15.100 13.800 11 20.900"/></g>`],
    web: ["웹", `<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3.500 12h17M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18"/></g>`],
  };

  const $ = (id) => document.getElementById(id);
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  function stored(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch {
      return fallback;
    }
  }

  const config = stored(STORAGE_CONFIG_KEY, window.SITE_CONFIG || {});
  const projects = stored(STORAGE_PROJECTS_KEY, window.PROJECTS || []).filter((p) => !p.hidden && p.status !== "draft");
  const games = projects.filter((p) => p.category === "game");
  const apps = projects.filter((p) => p.category !== "game" && !p.soon);
  const soon = projects.filter((p) => p.category !== "game" && p.soon);

  // ===== 공통 조각 =====
  // 바탕색 밝기에 따라 글자색을 정합니다. 관리 페이지에서 추가한 항목은 accentColor나 기본색을 씁니다.
  function tileStyle(p) {
    const raw = p.color || p.accentColor || "";
    const hex = /^#[0-9a-f]{6}$/i.test(raw) ? raw : "#ffcf5a";
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    const light = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2;
    return `--tile:${hex};--on:${light ? "#1c1410" : "#ffffff"}`;
  }

  const osIcons = (p) =>
    `<span class="oses">${(p.platforms || [])
      .filter((k) => OS[k])
      .map((k) => `<svg viewBox="0 0 24 24" role="img" aria-label="${OS[k][0]}"><title>${OS[k][0]}</title>${OS[k][1]}</svg>`)
      .join("")}</span>`;

  const linkBtn = (l) =>
    `<a class="btn${l.primary ? "" : " line"}" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>`;

  // 누르면 inbox.js가 보내는 창을 엽니다
  const INBOX_LABEL = { testers: "테스트 신청", reports: "버그 신고하기" };
  const inboxBtn = (p) =>
    `<button class="btn line" type="button" data-inbox="${esc(p.inbox)}" data-app="${esc(p.id)}" data-title="${esc(p.title)}">${INBOX_LABEL[p.inbox]}</button>`;

  const BADGE = `<span class="badge">출시 예정</span>`;
  const PRACTICE = `<span class="badge">연습용 · 미완성</span>`;

  const points = (p) =>
    p.points && p.points.length
      ? `<ul class="points">${p.points.map((t) => `<li><svg viewBox="0 0 18 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 12.5 4 4 8-9"/></svg><span>${esc(t)}</span></li>`).join("")}</ul>`
      : "";

  const youtubeId = (url) => (String(url || "").match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/) || [])[1];

  // 투명 배경 창 스크린샷·그림은 테두리를 따로 두르지 않습니다.
  const isBare = (p) => /nooptoken\.webp$|\.svg$/.test(p.imageUrl || "");

  function media(p) {
    if (p.videoUrl && !youtubeId(p.videoUrl)) {
      return `<video src="${esc(p.videoUrl)}" autoplay muted loop playsinline></video>`;
    }
    return p.imageUrl ? `<img src="${esc(p.imageUrl)}" alt="" loading="lazy" decoding="async" />` : "";
  }

  const nameRow = (p) => `
    <div class="name">
      ${p.icon ? `<img src="${esc(p.icon)}" alt="" />` : ""}
      <h3><button class="open" type="button" data-open="${esc(p.id)}" aria-haspopup="dialog">${esc(p.title)}</button></h3>
    </div>`;

  // ===== 목록 =====
  function appCard(p) {
    const primary = (p.links || []).filter((l) => l.primary);
    return `
      <article class="app${p.portrait ? " portrait" : ""}${isBare(p) ? " bare" : ""}" style="${tileStyle(p)}">
        <div class="txt">
          ${nameRow(p)}
          <p class="tag">${esc(p.tagline)}</p>
          ${points(p)}
          ${p.caution ? `<p class="caution">${esc(p.caution)}</p>` : ""}
          <div class="acts">${p.soon ? BADGE : primary.map(linkBtn).join("")}${p.inbox === "testers" ? inboxBtn(p) : ""}${osIcons(p)}</div>
        </div>
        <div class="shot">${media(p)}</div>
      </article>`;
  }

  function gameCard(p, i) {
    return `
      <article class="game${i === 0 ? " lead" : ""}${p.portrait ? " portrait" : ""}" style="${tileStyle(p)}">
        <div class="pic">${media(p)}</div>
        <div class="txt">
          ${nameRow(p)}
          <p class="tag">${esc(p.tagline)}</p>
          <div class="acts"><button class="btn" type="button" data-open="${esc(p.id)}" aria-haspopup="dialog">상세 보기</button>${p.practice ? PRACTICE : ""}</div>
        </div>
      </article>`;
  }

  if (config.brandName) $("brandName").textContent = config.brandName;
  if (config.heroTitle) $("heroTitle").textContent = config.heroTitle;
  $("heroSubtitle").textContent = config.heroSubtitle || "";
  $("creatorLinks").innerHTML = ((config.creator && config.creator.links) || [])
    .map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>`)
    .join("");
  $("countApps").textContent = `${apps.length}개`;
  $("countGames").textContent = `${games.length}개`;
  $("footerText").textContent = `© ${new Date().getFullYear()} ${config.brandName || "SunGomi"}`;
  $("appsGrid").innerHTML = apps.map(appCard).join("");
  $("soonGrid").innerHTML = soon.map(appCard).join("");
  $("soon").hidden = !soon.length;
  $("gamesGrid").classList.toggle("trio", games.length > 1 && (games.length - 1) % 3 === 0);
  $("gamesGrid").innerHTML = games.map(gameCard).join("");
  $("apps").hidden = !apps.length;
  $("games").hidden = !games.length;

  // 관리 페이지에서 이 브라우저에 올려 둔 영상이 있으면 이미지 대신 재생
  async function localVideoUrl(p) {
    if (p.videoSourceType !== "local" || !window.MediaStore) return null;
    try {
      const rec = await window.MediaStore.getVideo(p.localVideoId || p.id);
      return rec && rec.blob ? URL.createObjectURL(rec.blob) : null;
    } catch {
      return null;
    }
  }
  projects.forEach(async (p) => {
    const url = await localVideoUrl(p);
    if (!url) return;
    const btn = [...document.querySelectorAll("[data-open]")].find((b) => b.dataset.open === p.id);
    const box = btn.closest("article").querySelector(".shot, .pic");
    box.innerHTML = `<video src="${url}" autoplay muted loop playsinline></video>`;
  });

  // ===== 해 둘레에 앱 아이콘 띄우기 =====
  const SPOTS = [[9, 47, -8], [17, 20, 7], [39, 6, -5], [64, 7, 6], [87, 22, -7], [94, 47, 8]];
  $("den").insertAdjacentHTML(
    "beforeend",
    [...apps, ...soon]
      .filter((p) => p.icon)
      .slice(0, SPOTS.length)
      .map(
        (p, i) => `
        <button class="orbit" type="button" data-open="${esc(p.id)}" aria-label="${esc(p.title)} 자세히 보기" title="${esc(p.title)}"
          style="--x:${SPOTS[i][0]}%;--y:${SPOTS[i][1]}%;--r:${SPOTS[i][2]}deg;--d:${-i * 1.3}s"><img src="${esc(p.icon)}" alt="" /></button>`
      )
      .join("")
  );

  // 곰의 눈동자 반짝임이 커서를 따라갑니다
  const shines = document.querySelectorAll(".shine");
  if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
    addEventListener("pointermove", (e) => {
      const box = $("den").getBoundingClientRect();
      if (box.bottom < 0) return;
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const reach = Math.min(8, d / 30);
      const move = `translate(${((dx / d) * reach).toFixed(1)} ${((dy / d) * reach).toFixed(1)})`;
      shines.forEach((s) => s.setAttribute("transform", move));
    }, { passive: true });
  }

  // ===== 상세 창 (주소: #항목id) =====
  const detail = $("detail");
  const body = $("detailBody");
  let current = null;
  let pushed = false;

  function rich(text) {
    return esc(text)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\n/g, "<br />");
  }

  function show(p) {
    current = p;
    const yt = youtubeId(p.videoUrl);
    const gallery = p.gallery && p.gallery.length ? p.gallery : [{ src: p.imageUrl, alt: `${p.title} 화면`, portrait: p.portrait }];
    const useVideo = Boolean(p.videoUrl);
    const fill = p.category === "game" && !p.portrait && !useVideo;

    body.innerHTML = `
      <div style="${tileStyle(p)}">
        <div class="view${fill ? " fill" : ""}" id="view">${
          yt
            ? `<iframe src="https://www.youtube.com/embed/${yt}?autoplay=1&mute=1&loop=1&playlist=${yt}&playsinline=1" title="${esc(p.title)} 영상" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
            : useVideo
              ? `<video src="${esc(p.videoUrl)}" autoplay muted loop playsinline controls></video>`
              : gallery[0].src
                ? `<img src="${esc(gallery[0].src)}" alt="${esc(gallery[0].alt)}" />`
                : ""
        }</div>
        ${
          gallery.length > 1
            ? `<div class="thumbs">${gallery
                .map((g, i) => `<button type="button" data-shot="${i}" aria-label="${esc(g.alt)}" aria-current="${!useVideo && i === 0}"><img src="${esc(g.src)}" alt="" /></button>`)
                .join("")}</div>`
            : ""
        }
      </div>
      <div class="info">
        <div class="name">${p.icon ? `<img src="${esc(p.icon)}" alt="" />` : ""}<h2 id="detailTitle">${esc(p.title)}</h2></div>
        <p class="desc">${rich(p.description)}</p>
        ${
          p.warning
            ? `<div class="warn"><h3>${esc(p.warningTitle || "받기 전에 확인하세요")}</h3><ul>${p.warning.map((t) => `<li>${rich(t)}</li>`).join("")}</ul></div>`
            : ""
        }
        <div class="acts">${p.soon ? BADGE : ""}${(p.links || []).map(linkBtn).join("")}${p.inbox ? inboxBtn(p) : ""}${osIcons(p)}<span class="release" id="release"></span></div>
        ${
          p.features && p.features.length
            ? `<div class="feats">${p.features.map((f) => `<div><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div>`).join("")}</div>`
            : ""
        }
        ${
          p.steps && p.steps.length
            ? `<div class="start"><h3>${esc(p.stepsTitle || "시작하는 방법")}</h3><ol>${p.steps.map((s) => `<li>${rich(s)}</li>`).join("")}</ol></div>`
            : ""
        }
        <dl class="facts">
          ${(p.stats || []).map((s) => `<dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd>`).join("")}
          ${(p.tags || []).length ? `<dt>키워드</dt><dd>${p.tags.map(esc).join(" · ")}</dd>` : ""}
        </dl>
        ${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}
      </div>`;

    body.querySelectorAll("[data-shot]").forEach((b) =>
      b.addEventListener("click", () => {
        const g = gallery[Number(b.dataset.shot)];
        $("view").classList.toggle("fill", fill);
        $("view").innerHTML = `<img src="${esc(g.src)}" alt="${esc(g.alt)}" />`;
        body.querySelectorAll("[data-shot]").forEach((x) => x.setAttribute("aria-current", String(x === b)));
      })
    );

    if (!detail.open) detail.showModal();
    detail.scrollTop = 0;
    showRelease(p);
    localVideoUrl(p).then((url) => {
      if (url && current === p) $("view").innerHTML = `<video src="${url}" autoplay muted loop playsinline controls></video>`;
    });
  }

  // 최신 버전은 GitHub에서 바로 읽습니다. 실패하면 표시하지 않습니다.
  const releases = {};
  async function showRelease(p) {
    const link = (p.links || []).find((l) => /github\.com\/[^/]+\/[^/]+\/releases/.test(l.url));
    if (!link) return;
    const repo = link.url.match(/github\.com\/([^/]+\/[^/]+)\/releases/)[1];
    try {
      releases[repo] ||= fetch(`https://api.github.com/repos/${repo}/releases/latest`).then((r) => (r.ok ? r.json() : null));
      const rel = await releases[repo];
      if (rel && rel.tag_name && current === p) {
        $("release").textContent = `최신 ${rel.tag_name} · ${new Date(rel.published_at).toLocaleDateString("ko-KR")}`;
      }
    } catch {
      delete releases[repo];
    }
  }

  function syncToHash() {
    let id = "";
    try {
      id = decodeURIComponent(location.hash.slice(1));
    } catch {
      // 잘못된 주소는 무시
    }
    const p = projects.find((x) => String(x.id) === id);
    if (p) {
      if (p !== current) show(p);
    } else if (detail.open) {
      detail.close();
    }
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-open]");
    if (!b) return;
    pushed = true;
    location.hash = encodeURIComponent(b.dataset.open);
  });
  $("detailClose").addEventListener("click", () => detail.close());
  detail.addEventListener("click", (e) => {
    if (e.target === detail) detail.close();
  });
  detail.addEventListener("close", () => {
    const wasOnDetail = current && decodeURIComponent(location.hash.slice(1)) === String(current.id);
    current = null;
    body.innerHTML = "";
    if (!wasOnDetail) return;
    // 카드에서 열었으면 뒤로 가기로, 주소로 바로 들어왔으면 주소만 정리
    if (pushed) history.back();
    else history.replaceState(null, "", location.pathname + location.search);
    pushed = false;
  });
  addEventListener("hashchange", syncToHash);
  syncToHash();

  // ===== 관리 페이지 진입 (로고 5번 연속 클릭 또는 Ctrl+Shift+A) =====
  let clicks = 0;
  let timer = null;
  $("brand").addEventListener("click", (e) => {
    e.preventDefault();
    scrollTo({ top: 0 });
    clearTimeout(timer);
    if (++clicks >= 5) {
      location.href = "./admin.html";
      return;
    }
    timer = setTimeout(() => { clicks = 0; }, 1500);
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "a") {
      e.preventDefault();
      location.href = "./admin.html";
    }
  });
})();
