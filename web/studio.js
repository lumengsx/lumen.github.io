// Progressive enhancements for the existing Lumen interface.
let overlayScroll = 0,
  overlayLocked = false,
  menuFocus = null;
function lockOverlay() {
  const locked = document.body.classList.contains("menu-open") || !!$(".modal");
  if (locked && !overlayLocked) {
    overlayScroll = window.scrollY;
    document.body.style.position = "fixed";
    document.body.style.top = -overlayScroll + "px";
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    overlayLocked = true;
  } else if (!locked && overlayLocked) {
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.width = "";
    document.body.style.overflow = "";
    overlayLocked = false;
    window.scrollTo(0, overlayScroll);
  }
}
function setMenu(open) {
  if (open) menuFocus = document.activeElement;
  document.body.classList.toggle("menu-open", open);
  $(".sidebar")?.classList.toggle("open", open);
  $('[data-action="menu"]')?.setAttribute("aria-expanded", String(open));
  $(".main")?.toggleAttribute("inert", open);
  lockOverlay();
  if (open) $(".sidebar-close")?.focus();
  else if (menuFocus?.isConnected) menuFocus.focus();
}
window
  .matchMedia("(min-width:741px)")
  .addEventListener("change", () => setMenu(false));
function skeletons() {
  return (
    '<div class="media-grid" aria-label="Consultando a Meta" role="status">' +
    Array.from(
      { length: 4 },
      () => '<div class="media-card skeleton" style="height:260px"></div>',
    ).join("") +
    "</div>"
  );
}
let syncBusy = false;
function syncStrip() {
  const a = active(),
    r = S.profileSync?.[a?.id];
  if (!a) return "";
  const stale = !r?.fetched_at || Date.now() - r.fetched_at > 90000 || r.stale;
  return (
    '<div class="status-strip sync-strip" role="status">' +
    (syncBusy ? '<i class="spinner"></i>' : icon(stale ? "info" : "check")) +
    "<span>" +
    (syncBusy
      ? "Sincronizando com o Instagram…"
      : r?.fetched_at
        ? "Última consulta bem-sucedida: " +
          dateFmt(r.fetched_at, {
            day: "2-digit",
            month: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        : "Dados armazenados · ainda não consultados nesta sessão") +
    (stale ? " · Dados desatualizados" : "") +
    (r?.error ? " · " + esc(r.error) : "") +
    "</span>" +
    btn("Atualizar", "sync", "refresh", "ghost") +
    "</div>"
  );
}
const originalRenderPage = renderPage;
renderPage = function () {
  originalRenderPage();
  const root = $("#page-content");
  if (root && active()) root.insertAdjacentHTML("afterbegin", syncStrip());
  if (S.tab === "instagram" && S.feedSync?.fetched_at)
    root?.insertAdjacentHTML(
      "beforeend",
      '<p class="muted">Feed consultado em ' +
        dateFmt(S.feedSync.fetched_at) +
        (S.feedSync.stale ? " · Dados desatualizados" : "") +
        "</p>",
    );
};
async function syncInstagram(manual = false) {
  if (syncBusy || !S.boot || !active() || document.hidden) return;
  if (
    !manual &&
    S.detail &&
    Date.now() - (S.profileSync?.[S.account]?.fetched_at || 0) < 90000
  )
    return;
  syncBusy = true;
  const id = S.account;
  const strip = $(".sync-strip");
  if (strip)
    strip.innerHTML = '<i class="spinner"></i> Sincronizando com o Instagram…';
  try {
    const r = await request("/api/accounts/sync", {
      method: "POST",
      body: { id },
    });
    S.profileSync ??= {};
    S.profileSync[id] = r;
    const a = S.boot.accounts.find((a) => a.id === id);
    if (a && r.profile) {
      a.profile = r.profile;
      a.username = r.profile.username;
    }
    if (S.page === "content" && S.tab === "instagram" && !$(".modal"))
      await loadMedia();
    if (S.page === "analytics" && !$(".modal")) {
      const insights = await request("/api/insights?account=" + id);
      S.insights = insights;
      S.insightsError = insights.error || null;
    }
    if (manual && r.error) toast(r.error, true);
    else if (manual)
      toast(
        r.cached
          ? "Dados do cache da última consulta."
          : "Perfil consultado na Meta.",
      );
  } catch (e) {
    S.profileSync ??= {};
    S.profileSync[id] = { ...S.profileSync[id], stale: true, error: e.message };
    if (manual) toast(e.message, true);
  } finally {
    syncBusy = false;
    if (!$(".modal") && !document.body.classList.contains("menu-open"))
      renderPage();
  }
}
const baseRefresh = refreshData;
refreshData = async function () {
  await baseRefresh();
  if (!S.profileSync?.[S.account]) queueMicrotask(() => syncInstagram());
};
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) syncInstagram();
});
window.addEventListener("focus", () => syncInstagram());
setInterval(() => syncInstagram(), 30000);
uploadFile = async function (file, mime, node) {
  if (!window.lumenBlobUpload)
    throw Error("O serviço de envio não foi carregado. Reabra o estúdio.");
  const session = await request("/api/uploads/prepare", {
    method: "POST",
    body: { name: file.name, size: file.size, mime },
  });
  await window.lumenBlobUpload(session.pathname, file, (ev) => {
    if (node) {
      const badge = $(".badge", node);
      if (badge) badge.textContent = Math.floor(ev.percentage) + "%";
    }
  });
  await request("/api/uploads/complete", {
    method: "POST",
    body: { id: session.id },
  });
  return session.id;
};
let B = null;
function choice() {
  if (!active()) {
    toast("Conecte um perfil para publicar.", true);
    return;
  }
  showModal(
    "Nova publicação",
    "Escolha o ritmo do seu conteúdo.",
    '<div class="choice-grid">' +
      btn("Publicação individual", "single", "reel", "primary") +
      btn("Publicação em lote", "batch", "video", "secondary") +
      "</div>",
    btn("Fechar", "close-modal"),
    true,
  );
}
function startBatch() {
  B = {
    step: 1,
    count: 2,
    items: [],
    key: crypto.randomUUID(),
    account: S.account,
    caption: "",
    comment: "",
    hashtags: "",
    start: "10",
    mode: "now",
    interval: 30,
    share: true,
    busy: false,
  };
  drawBatch();
}
const option = (v, label, selected) =>
  '<option value="' +
  v +
  '" ' +
  (String(v) === String(selected) ? "selected" : "") +
  ">" +
  label +
  "</option>";
function itemPreview(x) {
  return x.url
    ? '<video src="' +
        esc(x.url) +
        '#t=0.1" preload="metadata" muted playsinline aria-label="Prévia de ' +
        esc(x.file.name) +
        '"></video>'
    : "";
}
function moveButtons(i) {
  return (
    btn(
      "↑",
      "batch-up",
      "",
      "ghost",
      'data-index="' +
        i +
        '" aria-label="Mover para cima" ' +
        (i === 0 ? "disabled" : ""),
    ) +
    btn(
      "↓",
      "batch-down",
      "",
      "ghost",
      'data-index="' +
        i +
        '" aria-label="Mover para baixo" ' +
        (i === B.items.length - 1 ? "disabled" : ""),
    ) +
    btn("Remover", "batch-remove", "", "danger", 'data-index="' + i + '"')
  );
}
function drawBatch() {
  if (!B) return;
  const n = B.step;
  let body =
    '<ol class="wizard-steps">' +
    ["Quantidade", "Vídeos", "Envio", "Textos", "Agenda"]
      .map(
        (x, i) =>
          '<li class="' +
          (n === i + 1 ? "current" : "") +
          '">' +
          (i + 1) +
          ". " +
          x +
          "</li>",
      )
      .join("") +
    "</ol>";
  if (n === 1)
    body +=
      '<div class="field"><label for="batch-count">Quantidade de vídeos</label><select id="batch-count">' +
      [2, 3, 4, 5, 6, 10]
        .map((x) => option(x, x + " vídeos", B.count))
        .join("") +
      option(
        "custom",
        "Personalizada",
        ![2, 3, 4, 5, 6, 10].includes(B.count) ? "custom" : "",
      ) +
      '</select></div><div class="field"><label for="batch-custom">Quantidade personalizada (2–100, conforme cota da Meta)</label><input id="batch-custom" type="number" min="2" max="100" value="' +
      B.count +
      '"></div><p>Antes de gravar, consultaremos a cota oficial disponível para esta conta.</p>';
  if (n === 2)
    body +=
      '<label class="dropzone"><b>Selecione ' +
      B.count +
      ' vídeos na galeria</b><span>MP4 ou MOV · até 1 GB por vídeo</span><input id="batch-files" type="file" multiple accept="video/mp4,video/quicktime,.mp4,.mov"></label><div class="sequence-list">' +
      B.items
        .map(
          (x, i) =>
            '<article class="sequence-item">' +
            itemPreview(x) +
            "<div><b>" +
            esc(x.file.name) +
            "</b><p>" +
            fmt(x.file.size / 1024 ** 2) +
            " MB · " +
            (x.duration
              ? fmt(x.duration) + " segundos"
              : "Duração indisponível") +
            '</p><div class="sequence-actions">' +
            moveButtons(i) +
            '<label class="btn btn-secondary">Substituir<input type="file" class="batch-replace" data-index="' +
            i +
            '" accept="video/mp4,video/quicktime,.mp4,.mov" hidden></label></div></div></article>',
        )
        .join("") +
      "</div><p>" +
      B.items.length +
      " de " +
      B.count +
      " selecionados</p>";
  if (n === 3)
    body +=
      '<h3>Carregando seus vídeos. Aguarde enquanto preparamos suas publicações.</h3><div id="batch-total"></div><div>' +
      B.items
        .map(
          (x, i) =>
            '<div class="upload-item"><span>' +
            esc(x.file.name) +
            '</span><div id="batch-progress-' +
            i +
            '"></div></div>',
        )
        .join("") +
      "</div><p>O processamento no Instagram começa próximo ao horário agendado, para preservar a validade do contêiner.</p>";
  if (n === 4)
    body +=
      coverControls("shared", B.cover) +
      '<div class="field"><label for="batch-caption">Legenda padrão</label><textarea id="batch-caption" maxlength="2200">' +
      esc(B.caption) +
      '</textarea></div><div class="field"><label for="batch-comment">Primeiro comentário padrão</label><textarea id="batch-comment" maxlength="2200">' +
      esc(B.comment) +
      '</textarea></div><div class="field"><label for="batch-hashtags">Hashtags</label><textarea id="batch-hashtags" maxlength="1000">' +
      esc(B.hashtags) +
      '</textarea></div><label><input id="batch-share" type="checkbox" ' +
      (B.share ? "checked" : "") +
      "> Compartilhar Reels também no feed</label><p>O primeiro comentário será enviado após a confirmação da publicação, conforme as permissões da conta.</p>" +
      btn(
        "Aplicar legenda e comentário a todos",
        "batch-apply",
        "check",
        "secondary",
      ) +
      '<div class="sequence-list">' +
      B.items
        .map(
          (x, i) =>
            "<details><summary>" +
            esc(x.file.name) +
            "</summary>" +
            coverControls(
              String(i),
              x.coverRemoved ? null : x.cover || B.cover,
            ) +
            '<div class="field"><label>Legenda personalizada (vazio usa padrão)</label><textarea data-batch-caption="' +
            i +
            '" maxlength="2200">' +
            esc(x.caption || "") +
            '</textarea></div><div class="field"><label>Primeiro comentário personalizado (vazio usa padrão)</label><textarea data-batch-comment="' +
            i +
            '" maxlength="2200">' +
            esc(x.comment || "") +
            "</textarea></div></details>",
        )
        .join("") +
      "</div>";
  if (n === 5) {
    body +=
      '<div class="field"><label for="batch-mode">Modo de publicação</label><select id="batch-mode">' +
      [
        ["now", "Publicar todos agora"],
        ["together", "Agendar todos juntos"],
        ["sequence", "Publicar em sequência"],
        ["individual", "Agendamento individual"],
      ]
        .map(([v, l]) => option(v, l, B.mode))
        .join("") +
      '</select></div><div class="row-fields"><div class="field" ' +
      (B.mode === "now" ? "hidden" : "") +
      '><label for="batch-start">Início do lote</label><select id="batch-start">' +
      [
        [0, "Publicar agora"],
        [5, "Daqui a 5 minutos"],
        [10, "Daqui a 10 minutos"],
        [15, "Daqui a 15 minutos"],
        [30, "Daqui a 30 minutos"],
        [60, "Daqui a 1 hora"],
        [120, "Daqui a 2 horas"],
        ["custom", "Data e horário personalizados"],
      ]
        .map(([v, l]) => option(v, l, B.start))
        .join("") +
      '</select><input type="datetime-local" id="batch-date" value="' +
      esc(B.customDate || "") +
      '" ' +
      (B.start === "custom" ? "" : "hidden") +
      ' aria-label="Data e hora em America/Bahia"></div><div class="field" ' +
      (B.mode === "sequence" ? "" : "hidden") +
      '><label for="batch-interval">Intervalo</label><select id="batch-interval">' +
      [1, 2, 5, 10, 15, 30, 60, 120]
        .map((v) =>
          option(v, v < 60 ? v + " minutos" : v / 60 + " hora(s)", B.interval),
        )
        .join("") +
      option("custom", "Personalizado", B.intervalMode) +
      '</select><input type="number" id="batch-minutes" min="1" value="' +
      B.interval +
      '" aria-label="Intervalo personalizado em minutos" ' +
      (B.intervalMode === "custom" ? "" : "hidden") +
      '></div></div><p>America/Bahia (UTC−3). A publicação pode ocorrer depois do horário por causa do processamento da Meta e da execução do agendador a cada minuto.</p><div id="batch-schedule">' +
      schedulePreview() +
      "</div>";
  }
  body += '<p id="batch-error" class="inline-error" role="alert"></p>';
  showModal(
    "Publicação em lote",
    "Etapa " +
      n +
      " de 5 · @" +
      esc(S.boot.accounts.find((x) => x.id === B.account)?.username),
    body,
    (n > 1 && n !== 3 ? btn("Voltar", "batch-back") : "") +
      (n === 3
        ? btn("Enviar / tentar novamente", "batch-upload", "upload", "primary")
        : btn(
            n === 5 ? "Confirmar cronograma" : "Continuar",
            "batch-next",
            "chevron",
            "primary",
          )),
  );
  if (n === 3) updateUploadUI();
}
function captureBatch() {
  if (!B) return;
  if (B.step === 1) {
    const custom = $("#batch-count").value === "custom";
    B.count = Number(
      custom ? $("#batch-custom").value : $("#batch-count").value,
    );
    if (!Number.isInteger(B.count) || B.count < 2 || B.count > 100)
      throw Error("Escolha entre 2 e 100 vídeos.");
  }
  if (B.step === 4) {
    B.caption = $("#batch-caption").value;
    B.comment = $("#batch-comment").value;
    B.hashtags = $("#batch-hashtags").value;
    B.share = $("#batch-share").checked;
    $$("[data-batch-caption]").forEach(
      (x) => (B.items[+x.dataset.batchCaption].caption = x.value),
    );
    $$("[data-batch-comment]").forEach(
      (x) => (B.items[+x.dataset.batchComment].comment = x.value),
    );
  }
}
function batchTime(x, i) {
  const base = B.mode === "now" ? B.baseTime : baseSchedule();
  return B.mode === "individual"
    ? (x.time ?? base)
    : base + (B.mode === "sequence" ? i * B.interval * 60000 : 0);
}
function baseSchedule() {
  if (B.start === "custom") return zonedMillis(B.customDate, "America/Bahia");
  return (B.baseTime || Date.now()) + Number(B.start) * 60000;
}
function schedulePreview() {
  return B.items
    .map((x, i) => {
      const time = batchTime(x, i);
      return (
        '<article class="sequence-item">' +
        itemPreview(x) +
        "<div><b>Vídeo " +
        (i + 1) +
        " · " +
        esc(x.file.name) +
        "</b><p>" +
        (Number.isFinite(time)
          ? dateFmt(time, {
              day: "2-digit",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          : "Selecione a data") +
        "</p><input " +
        (B.mode === "individual" ? "" : "hidden") +
        ' type="datetime-local" data-batch-time="' +
        i +
        '" value="' +
        (Number.isFinite(time) ? localBahia(time) : "") +
        '" aria-label="Horário do vídeo ' +
        (i + 1) +
        '"><div class="sequence-actions">' +
        moveButtons(i) +
        "</div></div></article>"
      );
    })
    .join("");
}
function localBahia(ms) {
  const p = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Bahia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ms));
  return p.replace(" ", "T");
}
async function addBatchFiles(files, index = null) {
  for (const file of files) {
    if (
      !/\.(mp4|mov)$/i.test(file.name) ||
      file.size > 1024 ** 3 ||
      !file.size
    ) {
      toast("Selecione MP4 ou MOV de até 1 GB.", true);
      continue;
    }
    if (index === null && B.items.length >= B.count) break;
    const x = {
      file,
      url: URL.createObjectURL(file),
      duration: null,
      loaded: 0,
    };
    await new Promise((resolve) => {
      const v = document.createElement("video");
      v.preload = "metadata";
      const timer = setTimeout(() => done(), 8000);
      const done = () => {
        clearTimeout(timer);
        if (Number.isFinite(v.duration)) x.duration = v.duration;
        v.removeAttribute("src");
        v.load();
        resolve();
      };
      v.onloadedmetadata = done;
      v.onerror = done;
      v.src = x.url;
    });
    if (index !== null) {
      URL.revokeObjectURL(B.items[index].url);
      B.items[index] = x;
      break;
    } else B.items.push(x);
  }
  drawBatch();
}
function updateUploadUI() {
  if (!B || B.step !== 3) return;
  const size = B.items.reduce((s, x) => s + x.file.size, 0),
    loaded = B.items.reduce((s, x) => s + (x.loaded || 0), 0),
    done = B.items.filter((x) => x.id).length;
  $("#batch-total").innerHTML =
    '<progress max="' +
    size +
    '" value="' +
    loaded +
    '"></progress><p>' +
    Math.floor((loaded / size) * 100) +
    "% · " +
    done +
    " enviados · " +
    (B.items.length - done) +
    " restantes</p>";
  B.items.forEach((x, i) => {
    const node = $("#batch-progress-" + i);
    if (node)
      node.innerHTML =
        '<progress max="' +
        x.file.size +
        '" value="' +
        (x.loaded || 0) +
        '"></progress><small>' +
        esc(x.error || x.status || (x.id ? "Armazenado" : "Aguardando envio")) +
        "</small>" +
        (x.error
          ? btn(
              "Tentar novamente",
              "batch-retry",
              "refresh",
              "secondary",
              'data-index="' + i + '"',
            )
          : "");
  });
}
async function uploadBatch(onlyIndex = null) {
  if (B.busy) return;
  B.busy = true;
  $$(".modal-footer button,.modal-header button").forEach(
    (b) => (b.disabled = true),
  );
  try {
    await browserPool([...B.items.entries()], 3, async ([index, x]) => {
      if (x.id || (onlyIndex !== null && index !== onlyIndex)) return;
      x.error = null;
      try {
        x.status = "Autorizando envio";
        updateUploadUI();
        x.session ??= await request("/api/uploads/prepare", {
          method: "POST",
          body: {
            name: x.file.name,
            size: x.file.size,
            mime:
              x.file.type ||
              (/\.mov$/i.test(x.file.name) ? "video/quicktime" : "video/mp4"),
            duration: x.duration,
          },
        });
        x.status = "Enviando vídeo";
        await window.lumenBlobUpload(x.session.pathname, x.file, (ev) => {
          x.loaded = ev.loaded;
          x.status = "Enviando vídeo · " + Math.floor(ev.percentage) + "%";
          updateUploadUI();
        });
        x.status = "Confirmando arquivo no Blob";
        updateUploadUI();
        const r = await request("/api/uploads/complete", {
          method: "POST",
          body: { id: x.session.id },
        });
        x.id = r.id;
        x.status = "Armazenado";
        x.loaded = x.file.size;
      } catch (e) {
        x.error = e.message;
        x.status = "Falhou"; // Retry may only need to confirm an upload that already finished.
        try {
          if (x.session) {
            const r = await request("/api/uploads/complete", {
              method: "POST",
              body: { id: x.session.id },
            });
            x.id = r.id;
            x.error = null;
            x.status = "Armazenado";
            x.loaded = x.file.size;
          }
        } catch {
          x.session = null;
        }
      }
      updateUploadUI();
    });
  } finally {
    B.busy = false;
    $$(".modal-footer button,.modal-header button").forEach(
      (b) => (b.disabled = false),
    );
  }
  if (B.items.every((x) => x.id)) {
    B.step = 4;
    drawBatch();
  }
}
async function nextBatch() {
  try {
    captureBatch();
    if (B.step === 2 && B.items.length !== B.count)
      throw Error("Selecione exatamente " + B.count + " vídeos.");
    if (B.step === 4) {
      for (const x of B.items) {
        if (
          ((x.caption || B.caption) + "\n\n" + B.hashtags).trim().length > 2200
        )
          throw Error("Legenda e hashtags devem ter até 2.200 caracteres.");
      }
      B.baseTime = Date.now();
    }
    if (B.step === 5) {
      if (!B.items.length)
        throw Error("Mantenha pelo menos um vídeo na sequência.");
      if (B.busy) return;
      if (B.start === "0" || B.mode === "now") B.baseTime = Date.now();
      const base = baseSchedule();
      if (!Number.isFinite(base))
        throw Error("Escolha data e horário válidos.");
      B.busy = true;
      $$(".modal-footer button").forEach((x) => (x.disabled = true));
      const items = B.items.map((x, i) => ({
        upload_id: x.id,
        caption: x.caption || B.caption,
        first_comment: x.comment || B.comment,
        hashtags: B.hashtags,
        scheduled_at: batchTime(x, i),
        share_to_feed: B.share,
        cover_upload_id:
          (x.coverRemoved ? null : x.cover || B.cover)?.id || null,
        thumb_offset: x.thumb_offset ?? null,
      }));
      await request("/api/posts/batch", {
        method: "POST",
        body: {
          account_id: B.account,
          request_key: B.key,
          mode: B.mode,
          scheduled_at: B.mode === "now" ? B.baseTime : base,
          interval_minutes: B.interval,
          items,
        },
      });
      B.busy = false;
      releaseBatch();
      closeModal();
      await refreshData();
      go("content");
      toast("Lote salvo. O processamento continuará com o navegador fechado.");
      return;
    }
    B.step++;
    drawBatch();
  } catch (e) {
    if (B) B.busy = false;
    const err = $("#batch-error");
    if (err) err.textContent = e.message;
    $$(".modal-footer button").forEach((x) => (x.disabled = false));
  }
}
function releaseBatch() {
  if (B) {
    B.items.forEach((x) => URL.revokeObjectURL(x.url));
    B = null;
  }
}
const baseClose = closeModal;
closeModal = function () {
  if (B?.busy) {
    toast("Aguarde o envio terminar.");
    return;
  }
  releaseBatch();
  S.detail = null;
  baseClose();
};
let detailGeneration = 0,
  commentBusy = false;
function elapsed(timestamp) {
  if (!timestamp || !Number.isFinite(new Date(timestamp).getTime()))
    return "Data indisponível";
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(timestamp).getTime()) / 60000),
  );
  if (minutes < 1) return "Publicado agora";
  const [n, label] =
    minutes < 60
      ? [minutes, "minuto"]
      : minutes < 1440
        ? [Math.floor(minutes / 60), "hora"]
        : [Math.floor(minutes / 1440), "dia"];
  return "Publicado há " + n + " " + label + (n === 1 ? "" : "s");
}
async function mediaDetail(id) {
  const generation = ++detailGeneration,
    account = S.account;
  S.detail = { id, account };
  showModal(
    "Detalhes da publicação",
    "Consultando o Instagram…",
    skeletons(),
    btn("Fechar", "close-modal"),
  );
  try {
    const r = await request(
      "/api/media/details?account=" + account + "&id=" + id,
    );
    if (
      generation !== detailGeneration ||
      !S.detail ||
      S.detail.account !== account ||
      !$(".modal")
    )
      return;
    if (!r.media) throw Error(r.error || "Detalhes indisponíveis.");
    const m = r.media,
      metric = (label, v) =>
        '<div class="detail-stat"><b>' +
        label +
        "</b><span>" +
        (v == null ? "Indisponível" : fmt(v)) +
        "</span></div>";
    showModal(
      "Detalhes da publicação",
      "Consulta: " +
        dateFmt(r.fetched_at) +
        (r.stale ? " · Dados desatualizados" : ""),
      '<div class="detail-grid"><div class="detail-preview">' +
        (m.media_type === "VIDEO" && m.media_url
          ? '<video controls playsinline src="' +
            safeUrl(m.media_url) +
            '" poster="' +
            safeUrl(m.thumbnail_url) +
            '"></video>'
          : '<img src="' +
            safeUrl(m.thumbnail_url || m.media_url) +
            '" alt="Publicação">') +
        '</div><div><p class="full-caption">' +
        esc(m.caption || "Sem legenda") +
        "</p><p>" +
        dateFmt(new Date(m.timestamp), {
          day: "2-digit",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }) +
        ' · America/Bahia</p><p data-elapsed="' +
        esc(m.timestamp) +
        '">' +
        elapsed(m.timestamp) +
        "</p><p>Tipo: " +
        esc(m.media_product_type || m.media_type) +
        '</p><div class="detail-stats">' +
        metric("Curtidas", m.like_count) +
        metric("Comentários", m.comments_count) +
        [
          ["Visualizações", "views"],
          ["Alcance", "reach"],
          ["Compartilhamentos", "shares"],
          ["Salvamentos", "saved"],
        ]
          .map(([l, k]) => metric(l, r.metrics[k]))
          .join("") +
        '</div><a class="btn btn-secondary" href="' +
        safeUrl(m.permalink) +
        '" target="_blank" rel="noopener noreferrer">Abrir no Instagram</a></div></div>' +
        (r.error ? '<p class="inline-error">' + esc(r.error) + "</p>" : "") +
        '<h3>Comentários</h3><div id="real-comments" aria-live="polite"><i class="spinner"></i></div>',
      btn("Atualizar detalhes", "media-refresh", "refresh") +
        btn("Atualizar comentários", "comments-refresh", "refresh") +
        btn("Fechar", "close-modal"),
    );
    await loadComments();
  } catch (e) {
    if (S.detail && generation === detailGeneration) {
      $(".modal-body").innerHTML =
        '<p class="inline-error">' + esc(e.message) + "</p>";
    }
  }
}
async function loadComments(more = false) {
  const detail = S.detail;
  if (!detail || commentBusy || !$("#real-comments")) return;
  commentBusy = true;
  try {
    const r = await request(
      "/api/comments?account=" +
        detail.account +
        "&media=" +
        detail.id +
        (more && detail.next
          ? "&after=" + encodeURIComponent(detail.next)
          : ""),
    );
    if (S.detail !== detail || !$("#real-comments")) return;
    detail.comments = more ? [...(detail.comments || []), ...r.data] : r.data;
    detail.next = r.paging?.next ? r.paging?.cursors?.after : null;
    $("#real-comments").innerHTML =
      '<p class="muted">' +
      (r.fetched_at
        ? "Consultado em " + dateFmt(r.fetched_at)
        : "Consulta indisponível") +
      (r.error ? " · " + esc(r.error) : "") +
      "</p>" +
      (detail.comments.length
        ? detail.comments
            .map(
              (c) =>
                '<article class="real-comment"><b>@' +
                esc(c.username || "Indisponível") +
                "</b><p>" +
                esc(c.text) +
                "</p><small>" +
                dateFmt(new Date(c.timestamp), {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                }) +
                '</small><div class="sequence-actions">' +
                btn(
                  "Responder",
                  "comment-reply",
                  "",
                  "ghost",
                  'data-id="' + c.id + '"',
                ) +
                btn(
                  "Ver respostas",
                  "comment-replies",
                  "",
                  "ghost",
                  'data-id="' + c.id + '"',
                ) +
                btn(
                  c.hidden ? "Reexibir" : "Ocultar",
                  "comment-hide",
                  "",
                  "ghost",
                  'data-id="' + c.id + '" data-hidden="' + !!c.hidden + '"',
                ) +
                btn(
                  "Excluir",
                  "comment-delete",
                  "",
                  "danger",
                  'data-id="' + c.id + '"',
                ) +
                '</div><div id="replies-' +
                c.id +
                '"></div><div id="reply-' +
                c.id +
                '"></div></article>',
            )
            .join("")
        : "<p>" +
          (r.error
            ? "Comentários indisponíveis."
            : "Nenhum comentário retornado pela API.") +
          "</p>") +
      (detail.next ? btn("Mais comentários", "comments-more", "plus") : "");
  } catch (e) {
    if (S.detail === detail && $("#real-comments"))
      $("#real-comments").innerHTML =
        '<p class="inline-error">' + esc(e.message) + "</p>";
  } finally {
    commentBusy = false;
  }
}
const baseHandle = handle;
handle = async function (action, el) {
  if (action === "compose") {
    choice();
    return;
  }
  if (action === "single") {
    baseClose();
    openComposer();
    return;
  }
  if (action === "batch") {
    startBatch();
    return;
  }
  if (action === "sync") {
    await syncInstagram(true);
    return;
  }
  if (action === "media-refresh") {
    await refreshDetailMetrics();
    return;
  }
  if (action === "media-detail") {
    await mediaDetail(el.dataset.id);
    return;
  }
  if (action === "comments-refresh" || action === "comments-more") {
    await loadComments(action === "comments-more");
    return;
  }
  if (action.startsWith("comment-")) {
    const id = el.dataset.id,
      d = S.detail;
    if (!d) return;
    if (action === "comment-reply") {
      const root = $("#reply-" + id);
      root.innerHTML =
        '<textarea maxlength="2200" aria-label="Resposta" id="reply-text-' +
        id +
        '"></textarea>' +
        btn(
          "Enviar resposta",
          "comment-send",
          "send",
          "primary",
          'data-id="' + id + '"',
        );
      $("textarea", root).focus();
      return;
    }
    if (action === "comment-replies") {
      const r = await request(
        "/api/comments/replies?account=" +
          d.account +
          "&id=" +
          id +
          (el.dataset.after
            ? "&after=" + encodeURIComponent(el.dataset.after)
            : ""),
      );
      const root = $("#replies-" + id);
      root.innerHTML +=
        (r.data || [])
          .map(
            (x) =>
              "<p><b>@" +
              esc(x.username || "Indisponível") +
              "</b> " +
              esc(x.text) +
              "<br><small>" +
              dateFmt(new Date(x.timestamp)) +
              "</small></p>",
          )
          .join("") +
        (r.paging?.next
          ? btn(
              "Mais respostas",
              "comment-replies",
              "",
              "ghost",
              'data-id="' +
                id +
                '" data-after="' +
                esc(r.paging.cursors.after) +
                '"',
            )
          : "") +
        (r.error ? "<p>" + esc(r.error) + "</p>" : "");
      el.disabled = true;
      return;
    }
    if (action === "comment-delete" && el.dataset.confirm !== "yes") {
      el.dataset.confirm = "yes";
      el.textContent = "Confirmar exclusão";
      return;
    }
    el.disabled = true;
    try {
      await request("/api/comments/action", {
        method: "POST",
        body: {
          account_id: d.account,
          id,
          action:
            action === "comment-send"
              ? "reply"
              : action === "comment-hide"
                ? el.dataset.hidden === "true"
                  ? "unhide"
                  : "hide"
                : "delete",
          message: $("#reply-text-" + id)?.value,
        },
      });
      await loadComments();
      toast("Comentário atualizado.");
    } finally {
      el.disabled = false;
    }
    return;
  }
  if (action === "retry-post") {
    await request("/api/posts/" + el.dataset.id + "/retry", {
      method: "POST",
      body: {},
    });
    await refreshData();
    renderShell();
    toast("Nova tentativa programada.");
    return;
  }
  if (action.startsWith("batch-")) {
    try {
      if (action === "batch-next") await nextBatch();
      else if (action === "batch-back") {
        captureBatch();
        B.step = B.step === 4 ? 2 : B.step - 1;
        drawBatch();
      } else if (action === "batch-upload") await uploadBatch();
      else if (action === "batch-retry") await uploadBatch(+el.dataset.index);
      else if (action === "batch-apply") {
        captureBatch();
        B.items.forEach((x) => {
          x.caption = B.caption;
          x.comment = B.comment;
        });
        drawBatch();
      } else {
        const i = +el.dataset.index;
        if (action === "batch-remove") {
          URL.revokeObjectURL(B.items[i].url);
          B.items.splice(i, 1);
        } else {
          const j = action === "batch-up" ? i - 1 : i + 1;
          if (j < 0 || j >= B.items.length) return;
          [B.items[i], B.items[j]] = [B.items[j], B.items[i]];
        }
        if (B.step === 5) {
          if (B.mode !== "individual") B.items.forEach((x) => delete x.time);
          $("#batch-schedule").innerHTML = schedulePreview();
        } else drawBatch();
      }
    } catch (e) {
      $("#batch-error").textContent = e.message;
    }
    return;
  }
  return baseHandle(action, el);
};
document.addEventListener("change", async (ev) => {
  const t = ev.target;
  try {
    if (t.id === "batch-count") {
      if (t.value !== "custom") $("#batch-custom").value = t.value;
    }
    if (t.id === "batch-files") await addBatchFiles([...t.files]);
    if (t.classList.contains("batch-replace"))
      await addBatchFiles([...t.files], +t.dataset.index);
    if (
      t.id === "batch-mode" ||
      t.id === "batch-start" ||
      t.id === "batch-interval" ||
      t.id === "batch-date" ||
      t.id === "batch-minutes"
    ) {
      B.mode = $("#batch-mode").value;
      B.start = $("#batch-start").value;
      B.customDate = $("#batch-date").value;
      B.intervalMode = $("#batch-interval").value;
      B.interval = Number(
        B.intervalMode === "custom"
          ? $("#batch-minutes").value
          : B.intervalMode,
      );
      if (!Number.isFinite(B.interval) || B.interval < 1)
        throw Error("Escolha intervalo de pelo menos 1 minuto.");
      B.baseTime = Date.now();
      B.items.forEach((x) => delete x.time);
      drawBatch();
    }
    if (t.dataset.batchTime !== undefined) {
      const time = zonedMillis(t.value, "America/Bahia");
      B.items[+t.dataset.batchTime].time = time;
      const preview = t.closest(".sequence-item")?.querySelector("p");
      if (preview && Number.isFinite(time)) preview.textContent = dateFmt(time);
    }
  } catch (e) {
    toast(e.message, true);
  }
});
setInterval(() => {
  $$("[data-elapsed]").forEach(
    (el) => (el.textContent = elapsed(el.dataset.elapsed)),
  );
}, 15000);
setInterval(() => {
  if (!document.hidden && S.detail) loadComments();
}, 60000);
// Close on outside pointer activation even during the opening transition.
document.addEventListener(
  "click",
  (ev) => {
    if (
      document.body.classList.contains("menu-open") &&
      !ev.target.closest('.sidebar,[data-action="menu"]')
    ) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      setMenu(false);
    }
  },
  true,
);

let detailSyncBusy = false;
async function refreshDetailMetrics() {
  const d = S.detail;
  if (!d || detailSyncBusy) return;
  detailSyncBusy = true;
  const button = $('[data-action="media-refresh"]');
  if (button) button.disabled = true;
  try {
    const r = await request(
      "/api/media/details?account=" + d.account + "&id=" + d.id,
    );
    if (S.detail !== d) return;
    if (!r.media) throw Error(r.error || "Métricas indisponíveis.");
    const values = [
      r.media.like_count,
      r.media.comments_count,
      r.metrics.views,
      r.metrics.reach,
      r.metrics.shares,
      r.metrics.saved,
    ];
    $$(".detail-stat span").forEach((node, i) => {
      const value = values[i];
      node.textContent = value == null ? "Indisponível" : fmt(value);
      if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
        node.animate(
          [
            { opacity: 0.45, transform: "translateY(3px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 220 },
        );
    });
    const subtitle = $(".modal-header p");
    if (subtitle)
      subtitle.textContent =
        "Consulta: " +
        dateFmt(r.fetched_at) +
        (r.stale ? " · Dados desatualizados" : "") +
        (r.error ? " · " + r.error : "");
  } catch (e) {
    toast(e.message, true);
  } finally {
    detailSyncBusy = false;
    if (button?.isConnected) button.disabled = false;
  }
}
setInterval(() => {
  if (!document.hidden && S.detail) refreshDetailMetrics();
}, 120000);

async function browserPool(items, limit, fn) {
  let cursor = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (cursor < items.length) await fn(items[cursor++]);
    }),
  );
}
function coverControls(target, cover) {
  return (
    '<section class="cover-controls" data-cover-target="' +
    target +
    '"><b>Capa personalizada</b><label class="btn btn-secondary">Enviar imagem<input type="file" accept="image/*" data-cover-file="' +
    target +
    '"></label>' +
    btn(
      "Selecionar quadro",
      "cover-frame",
      "",
      "secondary",
      'data-target="' + target + '"',
    ) +
    btn(
      "Remover capa",
      "cover-remove",
      "",
      "ghost",
      'data-target="' + target + '"',
    ) +
    (cover?.id
      ? '<img class="cover-mini" src="/api/uploads/' +
        esc(cover.id) +
        '" alt="Capa selecionada">'
      : "") +
    "<small>Capa JPEG em 9:16; recorte central do perfil na prévia.</small></section>"
  );
}
function coverOwner(target) {
  return target === "single"
    ? S.composer
    : target === "shared"
      ? B
      : B.items[Number(target)];
}
let coverEditing = null;
async function editCover(source, target) {
  const owner = coverOwner(target); // Stable reference: moving a video never changes its cover association.
  const img = new Image();
  img.src = source;
  await img.decode();
  const panel = document.createElement("dialog");
  panel.className = "cover-dialog";
  panel.innerHTML =
    '<h2>Ajustar capa</h2><div class="cover-canvas"><canvas width="540" height="960" aria-label="Prévia vertical 9:16"></canvas><div class="profile-crop"></div></div><p>Guia central: perfil 3:4. O Instagram pode variar o recorte; feed central 1:1.</p><label>Zoom<input type="range" min="1" max="3" step="0.01" value="1" data-crop="zoom"></label><label>Posição horizontal<input type="range" min="0" max="1" step="0.01" value="0.5" data-crop="x"></label><label>Posição vertical<input type="range" min="0" max="1" step="0.01" value="0.5" data-crop="y"></label><p role="alert"></p><button type="button" data-save>Salvar capa</button><button type="button" data-close>Voltar</button>';
  document.body.append(panel);
  panel.addEventListener("cancel", () => panel.remove());
  panel.showModal();
  const canvas = panel.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  const draw = () => {
    const z = Number(panel.querySelector('[data-crop="zoom"]').value),
      x = Number(panel.querySelector('[data-crop="x"]').value),
      y = Number(panel.querySelector('[data-crop="y"]').value);
    const scale =
      Math.max(canvas.width / img.width, canvas.height / img.height) * z;
    ctx.drawImage(
      img,
      -(img.width * scale - canvas.width) * x,
      -(img.height * scale - canvas.height) * y,
      img.width * scale,
      img.height * scale,
    );
  };
  panel.addEventListener("input", draw);
  draw();
  panel.querySelector("[data-close]").onclick = () => panel.remove();
  panel.querySelector("[data-save]").onclick = async (ev) => {
    ev.target.disabled = true;
    try {
      const blob = await new Promise((r) =>
        canvas.toBlob(r, "image/jpeg", 0.94),
      );
      const file = new File([blob], "capa.jpg", { type: "image/jpeg" });
      const session = await request("/api/uploads/prepare", {
        method: "POST",
        body: { name: file.name, size: file.size, mime: file.type },
      });
      await window.lumenBlobUpload(session.pathname, file, () => {});
      const cover = await request("/api/uploads/complete", {
        method: "POST",
        body: { id: session.id },
      });
      owner.coverRemoved = false;
      owner.cover = cover;
      owner.cover_upload_id = cover.id;
      owner.thumb_offset = null;
      panel.remove();
      refreshCoverControls(target);
    } catch (e) {
      panel.querySelector('[role="alert"]').textContent = e.message;
      ev.target.disabled = false;
    }
  };
}
function refreshCoverControls(target) {
  const el = document.querySelector('[data-cover-target="' + target + '"]');
  if (el) el.outerHTML = coverControls(target, coverOwner(target).cover);
  if (target === "shared")
    B.items.forEach((x, i) => {
      if (!x.cover && !x.coverRemoved) {
        const child = document.querySelector('[data-cover-target="' + i + '"]');
        if (child) child.outerHTML = coverControls(String(i), B.cover);
      }
    });
}
const composerWithoutCover = openComposer;
openComposer = function (...args) {
  composerWithoutCover(...args);
  if (!S.composer || !$("#composer-uploads")) return;
  S.composer.cover = S.composer.post?.cover_upload_id
    ? { id: S.composer.post.cover_upload_id }
    : null;
  S.composer.thumb_offset = S.composer.post?.thumb_offset ?? null;
  $("#composer-uploads").insertAdjacentHTML(
    "afterend",
    coverControls("single", S.composer.cover),
  );
};
document.addEventListener("change", async (ev) => {
  const target = ev.target.dataset.coverFile;
  if (target === undefined || !ev.target.files?.[0]) return;
  const url = URL.createObjectURL(ev.target.files[0]);
  try {
    await editCover(url, target);
  } catch (e) {
    toast(e.message, true);
  } finally {
    URL.revokeObjectURL(url);
  }
});
const handleBeforeCovers = handle;
handle = async function (action, el) {
  if (action === "cover-remove") {
    const o = coverOwner(el.dataset.target);
    o.cover = null;
    o.coverRemoved = true;
    o.cover_upload_id = null;
    o.thumb_offset = null;
    refreshCoverControls(el.dataset.target);
    return;
  }
  if (action === "cover-frame") {
    const target = el.dataset.target;
    if (target === "shared") {
      toast(
        "Selecione um quadro em cada vídeo ou envie uma capa compartilhada.",
        true,
      );
      return;
    }
    const o = coverOwner(target),
      src =
        target === "single"
          ? o.upload_id
            ? "/api/uploads/" + o.upload_id
            : $("#video-preview video")?.src
          : o.url;
    if (!src) {
      toast("Envie o vídeo antes de selecionar o quadro.", true);
      return;
    }
    const dialog = document.createElement("dialog");
    dialog.className = "cover-dialog";
    dialog.innerHTML =
      '<h2>Selecionar quadro</h2><video controls playsinline preload="metadata" style="max-width:100%;max-height:55vh"></video><p>Pause no quadro desejado e ajuste o enquadramento.</p><button data-frame>Usar este quadro</button><button data-close>Voltar</button><p role="alert"></p>';
    dialog.addEventListener("cancel", () => dialog.remove());
    document.body.append(dialog);
    const v = dialog.querySelector("video");
    v.src = src;
    dialog.showModal();
    dialog.querySelector("[data-close]").onclick = () => dialog.remove();
    dialog.querySelector("[data-frame]").onclick = async () => {
      try {
        if (!v.videoWidth) throw Error("Aguarde o carregamento do vídeo.");
        v.pause();
        const c = document.createElement("canvas");
        c.width = v.videoWidth;
        c.height = v.videoHeight;
        c.getContext("2d").drawImage(v, 0, 0);
        const data = c.toDataURL("image/jpeg", 0.95);
        dialog.remove();
        await editCover(data, target);
      } catch (e) {
        dialog.querySelector('[role="alert"]').textContent = e.message;
      }
    };
    return;
  }
  if (action === "selected-reschedule") {
    showModal(
      "Reagendar selecionadas",
      "Um único horário para todas.",
      '<label>Data e hora · Bahia<input id="bulk-date" type="datetime-local"></label>',
      btn("Confirmar", "selected-confirm-reschedule", "", "primary"),
    );
    return;
  }
  if (action === "post-now-direct" || action.startsWith("selected-")) {
    const ids =
      action === "post-now-direct" ? [el.dataset.id] : [...selectedPosts];
    const kind =
      action === "selected-cancel"
        ? "cancel"
        : action === "selected-confirm-reschedule"
          ? "reschedule"
          : "now";
    const scheduled_at =
      kind === "reschedule"
        ? zonedMillis($("#bulk-date").value, "America/Bahia")
        : undefined;
    const r = await request("/api/posts/actions", {
      method: "POST",
      body: { ids, action: kind, scheduled_at },
    });
    const failed = r.results.filter((x) => !x.ok);
    toast(
      r.results.length -
        failed.length +
        " atualizadas" +
        (failed.length ? " · " + failed.map((x) => x.reason).join("; ") : ""),
      !!failed.length,
    );
    if (kind === "reschedule") closeModal();
    selectedPosts.clear();
    await refreshData();
    renderPage();
    return;
  }
  return handleBeforeCovers(action, el);
};
const selectedPosts = new Set();
document.addEventListener("change", (ev) => {
  if (ev.target.matches("[data-select-post]")) {
    const id = ev.target.dataset.selectPost;
    ev.target.checked ? selectedPosts.add(id) : selectedPosts.delete(id);
  }
  if (ev.target.matches("[data-select-all]")) {
    $$("[data-select-post]").forEach((x) => {
      x.checked = ev.target.checked;
      x.checked
        ? selectedPosts.add(x.dataset.selectPost)
        : selectedPosts.delete(x.dataset.selectPost);
    });
  }
});
function progressStage(p) {
  if (p.status === "published") return "published";
  if (["failed", "needs_review", "cancelled", "draft"].includes(p.status))
    return p.status;
  if (p.status === "publishing") return "publishing";
  if (p.scheduled_at > Date.now()) return "scheduled";
  return p.stage === "retry" ? "waiting" : p.stage || "waiting";
}
function waitReason(p) {
  if (p.error) return p.error;
  if (p.scheduled_at > Date.now()) return "Aguardando horário agendado";
  return (
    {
      meta_processing: "Meta processando o vídeo; consulta independente",
      waiting: "Disponível para processamento",
      sending: "Enviando container à Meta",
      ready: "Container pronto",
      publishing: "Publicando na Meta",
      published: "Publicado",
      scheduled: "Aguardando horário",
    }[progressStage(p)] ||
    labels[p.status] ||
    p.status
  );
}
function batchProgress(data) {
  const groups = Map.groupBy(
    data.filter((p) => p.batch_id),
    (p) => p.batch_id,
  );
  return [...groups]
    .map(([id, items]) => {
      const counts = {};
      items.forEach((p) => {
        const k = progressStage(p);
        counts[k] = (counts[k] || 0) + 1;
      });
      const start = Math.min(...items.map((p) => p.started_at || p.created_at));
      const end = items.every((p) =>
        ["published", "failed", "needs_review", "cancelled"].includes(p.status),
      )
        ? Math.max(...items.map((p) => p.completed_at || p.updated_at))
        : Date.now();
      const states = [
        ["waiting", "Aguardando"],
        ["scheduled", "Agendados"],
        ["sending", "Enviando"],
        ["meta_processing", "Meta processando"],
        ["ready", "Prontos"],
        ["publishing", "Publicando"],
        ["published", "Publicados"],
        ["failed", "Falhas"],
        ["needs_review", "Conferir"],
      ];
      return (
        '<section class="batch-monitor"><h3>Lote · ' +
        items.length +
        " vídeos</h3><p>Tempo total: " +
        Math.floor((end - start) / 1000) +
        ' s</p><div class="batch-counts">' +
        states
          .map(
            ([k, l]) =>
              "<span>" + l + ": <b>" + (counts[k] || 0) + "</b></span>",
          )
          .join("") +
        "</div>" +
        items
          .map(
            (p) =>
              "<details><summary>" +
              esc(p.caption || "Reel") +
              " · " +
              esc(waitReason(p)) +
              "</summary><p>" +
              Math.floor(
                ((p.completed_at || Date.now()) -
                  (p.started_at || p.created_at)) /
                  1000,
              ) +
              " s · " +
              esc(dateFmt(p.scheduled_at)) +
              "</p></details>",
          )
          .join("") +
        "</section>"
      );
    })
    .join("");
}
