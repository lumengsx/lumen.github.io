"use strict";
const paths = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  calendar:
    "M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2m3 10h2m4 0h2m-8 4h2",
  video:
    "m15 10 5-3v10l-5-3M5 5h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2",
  reel: "M3 8h18M7 3l4 5m3-5 4 5M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4m3 9 5 3-5 3z",
  chart: "M4 3v17h17M8 15l4-5 4 3 5-7",
  users:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M14 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  instagram:
    "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4m9 4h.01M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  plus: "M12 5v14M5 12h14",
  chevron: "m9 5 7 7-7 7",
  down: "m7 10 5 5 5-5",
  left: "m15 5-7 7 7 7",
  close: "m6 6 12 12M6 18 18 6",
  check: "m5 12 4 4L19 6",
  shield: "m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z m-4 9 3 3 5-6",
  lock: "M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3",
  spark:
    "m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z M20 2v4m-2-2h4",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  sun: "M12 3v1m0 16v1M3 12h1m16 0h1M5.6 5.6l.7.7m11.4 11.4.7.7M5.6 18.4l.7-.7M17.7 6.3l.7-.7M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  moon: "M20.9 13a9 9 0 1 1-9.9-9.9A7 7 0 0 0 20.9 13z",
  settings:
    "m9 3-1 3-3 1 1 3-2 2 2 2-1 3 3 1 1 3h6l1-3 3-1-1-3 2-2-2-2 1-3-3-1-1-3z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  folder:
    "M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2",
  help: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0m-12-3a3 3 0 0 1 6 0c0 2-3 2-3 4m0 4h.01",
  search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  upload: "M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  edit: "m16 3 5 5-12 12-6 1 1-6z m-3 3 5 5",
  external:
    "M14 3h7v7m0-7L10 14M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5",
  heart:
    "M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8",
  comment:
    "M21 11a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z",
  send: "m22 2-7 20-4-9-9-4z M22 2 11 13",
  bookmark: "M6 3h12v18l-6-4-6 4z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  refresh:
    "M20 7v5h-5M4 17v-5h5M6.1 6.1A8 8 0 0 1 19 9m-14 6a8 8 0 0 0 12.9 2.9",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0m-9-1v6m0-10h.01",
  menu: "M3 6h18M3 12h18M3 18h18",
  download: "M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4",
  logout: "M9 3H4v18h5m5-14 5 5-5 5m-7-5h12",
  mail: "M3 5h18v14H3z m0 0 9 7 9-7",
};
const icon = (name, cls = "") =>
  '<svg class="' +
  cls +
  '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  (paths[name] || paths.grid) +
  '"/></svg>';
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const safeUrl = (s) => {
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? esc(u.href) : "";
  } catch {
    return "";
  }
};
const $ = (s, root = document) => root.querySelector(s),
  $$ = (s, root = document) => [...root.querySelectorAll(s)];
const S = {
  page: "overview",
  boot: null,
  account: null,
  posts: [],
  uploads: [],
  events: [],
  media: [],
  insights: null,
  tab: "all",
  search: "",
  month: new Date().getMonth(),
  year: new Date().getFullYear(),
  composer: null,
  mediaNext: null,
  days: 30,
  loading: false,
};
const labels = {
  draft: "Rascunho",
  scheduled: "Agendado",
  processing: "Processando",
  publishing: "Publicando",
  published: "Publicado",
  failed: "Falhou",
  needs_review: "Conferir envio",
  cancelled: "Cancelado",
};
const statusClass = (s) =>
  ({
    scheduled: "green",
    published: "green",
    processing: "purple",
    publishing: "purple",
    failed: "red",
    needs_review: "orange",
    draft: "orange",
  })[s] || "";
const statusBadge = (s) =>
  '<span class="badge ' +
  statusClass(s) +
  '">' +
  esc(labels[s] || s) +
  "</span>";
const fmt = (n) =>
  n === undefined || n === null
    ? "—"
    : new Intl.NumberFormat("pt-BR", {
        notation: n > 99999 ? "compact" : "standard",
        maximumFractionDigits: 1,
      }).format(n);
const dateFmt = (
  ms,
  opts = { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" },
) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Bahia",
    ...opts,
  }).format(new Date(ms));
const active = () => S.boot?.accounts.find((a) => a.id === S.account);
const btn = (label, action, ic = "", type = "secondary", extra = "") =>
  '<button class="btn btn-' +
  type +
  '" data-action="' +
  action +
  '" ' +
  extra +
  ">" +
  (ic ? icon(ic) : "") +
  label +
  "</button>";
const empty = (ic, title, copy, button = "") =>
  '<div class="big-empty"><div class="round-icon">' +
  icon(ic) +
  "</div><h2>" +
  title +
  "</h2><p>" +
  copy +
  "</p>" +
  button +
  "</div>";
async function request(path, opts = {}) {
  const headers = { "X-Lumen-Request": "1", ...opts.headers };
  if (
    opts.body &&
    typeof opts.body === "object" &&
    !(opts.body instanceof Blob)
  ) {
    headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(opts.body);
  }
  const res = await fetch(path, { ...opts, headers });
  const data = await res.json();
  if (!res.ok) {
    const e = new Error(data.error || "Não foi possível concluir.");
    e.status = res.status;
    throw e;
  }
  return data;
}
function toast(message, error = false) {
  const el = document.createElement("div");
  el.className = "toast" + (error ? " error" : "");
  el.innerHTML =
    icon(error ? "info" : "check") + "<span>" + esc(message) + "</span>";
  $("#toast-root").append(el);
  setTimeout(() => el.remove(), error ? 10000 : 6000);
}
function setTheme(theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  localStorage.setItem("lumen-theme", theme);
  $$('[data-action="theme"]').forEach(
    (x) => (x.innerHTML = icon(theme === "dark" ? "sun" : "moon")),
  );
}
setTheme(localStorage.getItem("lumen-theme") || "light");
function brand() {
  return '<div class="brand"><span class="brand-symbol">l<span></span></span>lumen<span style="font-size:13px;letter-spacing:0;color:#aab59f;margin-left:-5px">®</span></div>';
}
function sculpture() {
  return '<div class="orbit"></div><div class="orbit b"></div><div class="orbit c"></div><div class="sculpture"><div></div><div></div></div>';
}
function renderLogin() {
  const configured = S.boot?.readiness.instagram;
  $("#app").innerHTML =
    '<main class="login"><section class="login-story">' +
    brand() +
    '<div class="eyebrow"><span class="tiny-line"></span> MADE FOR YOUR NEXT CHAPTER</div><h1>Crie com intenção.<br>Publique com<br><em>leveza.</em></h1><p class="intro">Suas ideias merecem o mundo. Seu tempo merece ser seu. Encontre o ritmo do seu conteúdo.</p><div class="orbit-art">' +
    sculpture() +
    '<div class="float-label one">' +
    icon("check") +
    ' Conteúdo no tempo certo</div><div class="float-label two">' +
    icon("spark") +
    ' Um pouco de inteligência. Muito de você.</div></div><div class="login-footer"><span>Um novo jeito de estar presente.</span><span>Est. 2026</span></div></section><section class="login-main"><span class="top-note">' +
    icon("shield") +
    ' Conexão oficial e segura</span><div class="login-content"><div class="login-icon">' +
    icon("instagram") +
    '</div><div class="eyebrow" style="color:#98a08c;font-size:10px;margin-bottom:12px">BEM-VINDO AO SEU ESTÚDIO</div><h2>Seu conteúdo.<br>Seu próximo capítulo.</h2><p>Conecte seu Instagram e transforme ideias em uma presença que faz sentido.</p><button class="btn btn-primary connect" data-action="connect">' +
    icon("instagram") +
    " Conectar com o Instagram</button>" +
    (!configured
      ? '<p class="setup-note">A conexão ficará disponível após configurar o aplicativo da Meta. Seu estúdio já está pronto para receber a conta.</p>'
      : "") +
    '<div class="divider">ou conheça seu espaço</div><button class="btn btn-secondary explore" data-action="enter">Abrir meu estúdio ' +
    icon("grid") +
    '</button><div class="login-assurance">' +
    icon("lock") +
    '<p>Sua senha fica com o Instagram. Usamos a API oficial da Meta para conectar contas profissionais com sua autorização.</p></div></div><div class="legal"><button data-action="privacy">Privacidade</button><button data-action="terms">Termos de uso</button><span>© 2026 Lumen</span></div></section></main>';
}
const navs = [
  ["overview", "grid", "Visão geral"],
  ["calendar", "calendar", "Calendário"],
  ["content", "reel", "Publicações"],
  ["library", "folder", "Mídias"],
  ["analytics", "chart", "Relatórios"],
];
function navHTML() {
  return navs
    .map(
      ([id, ic, label]) =>
        '<button data-page="' +
        id +
        '" class="' +
        (S.page === id ? "active" : "") +
        '">' +
        icon(ic) +
        "<span>" +
        label +
        "</span>" +
        (id === "content" &&
        S.posts.filter((p) => p.status === "scheduled").length
          ? '<span class="count">' +
            S.posts.filter((p) => p.status === "scheduled").length +
            "</span>"
          : "") +
        "</button>",
    )
    .join("");
}
function renderShell() {
  const user = S.boot?.user || {};
  const display = user.name || user.email.split("@")[0] || "Meu estúdio";
  const title = {
    overview: "Visão geral",
    calendar: "Calendário",
    content: "Publicações",
    library: "Mídias",
    analytics: "Relatórios",
    accounts: "Contas conectadas",
    settings: "Configurações",
    ai: "Lumen AI",
  }[S.page];
  $("#app").innerHTML =
    '<div class="shell"><button class="menu-scrim" data-action="close-menu" aria-label="Fechar menu"></button><aside class="sidebar" id="studio-menu" aria-label="Navegação principal"><button class="icon-btn sidebar-close" data-action="close-menu" aria-label="Fechar menu">' +
    icon("close") +
    "</button>" +
    brand() +
    '<div class="workspace-tag"><div class="avatar">' +
    esc(display.slice(0, 1).toUpperCase()) +
    "</div><div><b>Meu workspace</b><small>Instagram Studio</small></div>" +
    icon("down") +
    '</div><div class="nav-label">ESTÚDIO</div><nav class="nav">' +
    navHTML() +
    '</nav><div class="nav-divider"></div><div class="nav-label">WORKSPACE</div><nav class="nav"><button data-page="accounts" class="' +
    (S.page === "accounts" ? "active" : "") +
    '">' +
    icon("users") +
    '<span>Contas conectadas</span></button><button data-page="settings" class="' +
    (S.page === "settings" ? "active" : "") +
    '">' +
    icon("settings") +
    '<span>Configurações</span></button></nav><div class="sidebar-bottom"><div class="studio-card"><div class="spark">' +
    icon("spark") +
    '</div><h3>Uma ideia. Muitas possibilidades.</h3><p>Encontre as palavras certas para o seu próximo Reel.</p><button data-action="ai">Conheça o Lumen AI</button></div><a class="user-card" href="/signout-with-chatgpt?return_to=/" target="_top" title="Sair do estúdio"><div class="avatar">' +
    esc(display.slice(0, 2).toUpperCase()) +
    '</div><div class="user-info"><div class="name">' +
    esc(display) +
    "</div><small>Workspace pessoal</small></div>" +
    icon("logout") +
    '</a></div></aside><main class="main"><header class="topbar"><div class="breadcrumb"><button class="icon-btn mobile-menu" data-action="menu" aria-label="Abrir menu" aria-expanded="false" aria-controls="studio-menu">' +
    icon("menu") +
    '</button><span class="studio-crumb">Workspace</span><span class="studio-crumb">/</span><b>' +
    title +
    '</b></div><div class="top-actions"><button class="help" data-action="help">' +
    icon("help") +
    ' Central de ajuda</button><span class="top-separator"></span><button class="icon-btn" data-action="theme" aria-label="Alternar tema">' +
    icon(document.documentElement.classList.contains("dark") ? "sun" : "moon") +
    '</button><button class="icon-btn notification-btn" data-action="notifications" aria-label="Notificações">' +
    icon("bell") +
    (S.events.some((e) => !e.read_at) ? '<i class="unread"></i>' : "") +
    "</button>" +
    (S.boot.accounts.length
      ? '<select class="account-switch" id="account-switch" aria-label="Selecionar perfil">' +
        S.boot.accounts
          .map(
            (a) =>
              '<option value="' +
              esc(a.id) +
              '" ' +
              (S.account === a.id ? "selected" : "") +
              ">@" +
              esc(a.username) +
              "</option>",
          )
          .join("") +
        "</select>"
      : '<div class="avatar" title="Workspace pessoal">ME</div>') +
    '</div></header><div class="content" id="page-content"></div><nav class="mobile-nav">' +
    navs
      .slice(0, 4)
      .map(
        ([id, ic, label]) =>
          '<button data-page="' +
          id +
          '" class="' +
          (S.page === id ? "active" : "") +
          '">' +
          icon(ic) +
          "<span>" +
          label +
          "</span></button>",
      )
      .join("") +
    '<button data-page="accounts" class="' +
    (S.page === "accounts" ? "active" : "") +
    '">' +
    icon("users") +
    "<span>Contas</span></button></nav></main></div>";
  renderPage();
}
function heading(kicker, title, copy, actions = "") {
  return (
    '<div class="page-heading"><div><div class="eyebrow">' +
    kicker +
    "</div><h1>" +
    title +
    "</h1><p>" +
    copy +
    '</p></div><div class="heading-actions">' +
    actions +
    "</div></div>"
  );
}
function footer() {
  return (
    '<div class="footer-note"><span>' +
    icon("shield") +
    ' Seu espaço de criação. Conectado pela API oficial da Meta.</span><span class="version">Lumen Studio · 1.0</span></div>'
  );
}
function metric(title, value, copy, ic) {
  return (
    '<div class="metric"><div class="metric-top">' +
    title +
    icon(ic) +
    '</div><div class="metric-value">' +
    fmt(value) +
    '</div><div class="metric-bottom">' +
    copy +
    "</div></div>"
  );
}
function renderPage() {
  const root = $("#page-content");
  if (!root) return;
  const render = {
    overview: overview,
    calendar: calendar,
    content: content,
    library: library,
    analytics: analytics,
    accounts: accounts,
    settings: settings,
    ai: aiPage,
  }[S.page];
  root.innerHTML = (render || overview)() + footer();
}
function chartHTML() {
  const data = S.insights?.data?.find((x) => x.name === "reach")?.values;
  let graph = "";
  if (data?.length) {
    const vals = data.map((x) => Number(x.value) || 0),
      max = Math.max(1, ...vals);
    graph =
      '<svg class="chart-svg" viewBox="0 0 600 155" preserveAspectRatio="none" aria-label="Alcance diário"><polyline points="' +
      vals
        .map(
          (v, i) =>
            (i * 600) / Math.max(1, vals.length - 1) +
            "," +
            (145 - (v / max) * 130),
        )
        .join(" ") +
      '"/></svg>';
  }
  return (
    '<div class="chart-space"><div class="chart-lines">' +
    [3, 2, 1, 0]
      .map(
        (v) =>
          '<span data-value="' +
          (data?.length
            ? Math.round(
                (Math.max(...data.map((x) => Number(x.value) || 0)) * v) / 3,
              )
            : "—") +
          '"></span>',
      )
      .join("") +
    "</div>" +
    (graph ||
      '<div class="chart-empty"><div class="round-icon">' +
        icon("chart") +
        "</div><b>" +
        (active()
          ? "Aguardando métricas disponíveis"
          : "Seu alcance começa aqui") +
        "</b><p>" +
        (active()
          ? "Atualize o relatório para consultar a Meta."
          : "Conecte um perfil para acompanhar os resultados.") +
        "</p></div>") +
    '<div class="chart-labels">' +
    [29, 23, 17, 11, 5, 0]
      .map(
        (d) =>
          "<span>" +
          dateFmt(Date.now() - d * 86400000, {
            day: "2-digit",
            month: "short",
          }) +
          "</span>",
      )
      .join("") +
    "</div></div>"
  );
}
function overview() {
  const a = active(),
    p = a?.profile;
  const upcoming = S.posts.filter((x) =>
    ["scheduled", "processing", "publishing"].includes(x.status),
  );
  return (
    heading(
      "SEU ESPAÇO CRIATIVO",
      "Tudo pronto para o seu próximo capítulo.",
      "Um olhar sobre o que importa. Mais espaço para criar.",
      btn("Nova publicação", "compose", "plus", "primary"),
    ) +
    (!sessionStorage.getItem("lumen-banner-hidden")
      ? '<section class="hero-banner"><div class="copy"><div class="eyebrow">' +
        icon("spark") +
        " MENOS TAREFAS. MAIS POSSIBILIDADES.</div><h2>Presença constante.<br>Criatividade sem pressa.</h2><p>Planeje seus Reels, encontre as palavras certas e deixe a próxima publicação com o Lumen.</p>" +
        btn(
          a ? "Planejar meu conteúdo" : "Conectar meu Instagram",
          a ? "compose" : "connect",
          a ? "calendar" : "instagram",
          "lime",
        ) +
        '</div><div class="banner-art">' +
        sculpture() +
        '</div><button class="icon-btn close-banner" data-action="dismiss-banner" aria-label="Fechar apresentação">' +
        icon("close") +
        "</button></section>"
      : "") +
    '<section class="metric-grid">' +
    metric(
      "Seguidores",
      p?.followers_count,
      p ? "Último dado consultado" : "Conecte seu Instagram",
      "users",
    ) +
    metric(
      "Seguindo",
      p?.follows_count,
      p ? "Contas que você acompanha" : "Dados reais do seu perfil",
      "heart",
    ) +
    metric(
      "Publicações",
      p?.media_count,
      p ? "Conteúdos no Instagram" : "Seu conteúdo em um só lugar",
      "reel",
    ) +
    metric(
      "Na programação",
      a ? upcoming.length : null,
      a ? "Publicações aguardando envio" : "Seu calendário começa aqui",
      "calendar",
    ) +
    '</section><div class="dashboard-grid"><section class="panel"><div class="panel-header"><div><h2>Conteúdo que encontra pessoas</h2><p>Alcance diário · últimos 30 dias</p></div><span class="badge">' +
    icon("chart") +
    " Alcance</span></div>" +
    chartHTML() +
    '</section><section class="panel"><div class="panel-header"><h2>Seu Instagram</h2>' +
    btn("Gerenciar", "accounts", "", "ghost") +
    "</div>" +
    (p
      ? '<div class="profile-empty"><img src="' +
        safeUrl(p.profile_picture_url) +
        '" width="60" height="60" style="border-radius:50%;object-fit:cover;margin-bottom:12px" alt="Foto de ' +
        esc(p.username) +
        '"><h3>' +
        esc(p.name || p.username) +
        "</h3><p>@" +
        esc(p.username) +
        '</p><p style="margin-top:9px">' +
        esc(
          p.biography ??
            "Biografia não disponibilizada pela API para esta conexão.",
        ) +
        "</p>" +
        btn("Sincronizar perfil", "sync", "refresh", "secondary") +
        "</div>"
      : '<div class="profile-empty"><div class="ig-ring"><span>' +
        icon("instagram") +
        "</span></div><h3>Sua presença, conectada.</h3><p>Traga seu perfil para o estúdio e acompanhe tudo de um só lugar.</p>" +
        btn("Conectar Instagram", "connect", "plus", "secondary") +
        "</div>") +
    '</section></div><div class="dashboard-grid subgrid"><section class="panel"><div class="panel-header"><div><h2>Próximas publicações</h2><p>Ideias que já têm um encontro marcado.</p></div>' +
    btn("Ver calendário", "calendar", "", "ghost") +
    "</div>" +
    (upcoming.length
      ? postsTable(upcoming.slice(0, 3))
      : '<div class="empty-posts"><div class="round-icon">' +
        icon("calendar") +
        '</div><h3>Um calendário cheio de possibilidades.</h3><p>Seu próximo conteúdo pode começar agora.</p><button class="text-link" data-action="compose">Planejar primeira publicação</button></div>') +
    '</section><section class="panel"><div class="panel-header"><h2>Prepare seu estúdio</h2><span class="badge green">' +
    [
      S.boot.readiness.instagram,
      !!a,
      S.boot.readiness.scheduler && S.boot.readiness.media,
    ].filter(Boolean).length +
    '/3</span></div><div class="steps">' +
    step(
      "1",
      "Ative a conexão oficial",
      "Configure seu aplicativo da Meta.",
      S.boot.readiness.instagram,
      "settings",
    ) +
    step(
      "2",
      "Conecte seu primeiro perfil",
      "Dê um lugar para suas ideias.",
      !!a,
      "connect",
    ) +
    step(
      "3",
      "Deixe o Lumen publicar",
      "Ative a mídia e o agendador em nuvem.",
      S.boot.readiness.scheduler && S.boot.readiness.media,
      "settings",
    ) +
    "</div></section></div>"
  );
}
function step(n, title, copy, done, action) {
  return (
    '<div class="step ' +
    (done ? "done" : "") +
    '"><div class="step-index">' +
    (done ? icon("check") : n) +
    "</div><div><b>" +
    title +
    "</b><p>" +
    copy +
    '</p></div><button class="step-action" data-action="' +
    action +
    '" aria-label="' +
    title +
    '">' +
    icon(done ? "check" : "plus") +
    "</button></div>"
  );
}
function postsTable(data) {
  return (
    batchProgress(data) +
    '<div class="bulk-actions"><label><input type="checkbox" data-select-all> Selecionar todas</label>' +
    btn("Publicar selecionadas agora", "selected-now", "", "secondary") +
    btn("Reagendar selecionadas", "selected-reschedule", "", "secondary") +
    btn("Cancelar selecionadas", "selected-cancel", "", "secondary") +
    '</div><div class="table-scroll"><table class="post-table"><thead><tr><th>PUBLICAÇÃO</th><th>DATA · BAHIA</th><th>STATUS</th><th></th></tr></thead><tbody>' +
    data
      .map(
        (p) =>
          '<tr><td><label><input type="checkbox" data-select-post="' +
          esc(p.id) +
          '" ' +
          (selectedPosts.has(p.id) ? "checked" : "") +
          ' aria-label="Selecionar publicação"></label><div class="post-title">' +
          esc(p.caption || "Reel sem legenda") +
          "</div><small>" +
          icon("reel") +
          " Reel" +
          (p.first_comment ? " · Primeiro comentário" : "") +
          "</small></td><td>" +
          (p.scheduled_at ? esc(dateFmt(p.scheduled_at)) : "Sem data") +
          "<small>America/Bahia</small></td><td>" +
          statusBadge(p.status) +
          "<small>" +
          esc(waitReason(p)) +
          "</small>" +
          (p.error
            ? '<small style="max-width:210px;white-space:normal" title="' +
              esc(p.error) +
              '">' +
              esc(p.error) +
              "</small>"
            : "") +
          (p.comment_status === "needs_review"
            ? "<small>Comentário: conferir no Instagram</small>"
            : "") +
          "</td><td>" +
          (p.status === "failed"
            ? btn(
                "Tentar novamente",
                "retry-post",
                "refresh",
                "secondary",
                'data-id="' + p.id + '"',
              )
            : "") +
          (["draft", "scheduled", "failed"].includes(p.status)
            ? btn(
                "Publicar agora",
                "post-now-direct",
                "",
                "secondary",
                'data-id="' + p.id + '"',
              )
            : "") +
          (["draft", "scheduled", "failed"].includes(p.status)
            ? '<button class="icon-btn" data-action="edit-post" data-id="' +
              p.id +
              '" title="Editar publicação">' +
              icon("edit") +
              '</button><button class="icon-btn" data-action="delete-post" data-id="' +
              p.id +
              '" title="Cancelar publicação">' +
              icon("trash") +
              "</button>"
            : '<button class="icon-btn" data-action="post-detail" data-id="' +
              p.id +
              '" title="Detalhes da publicação">' +
              icon("info") +
              "</button>") +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function content() {
  let list = S.posts.filter(
    (p) =>
      S.tab === "all" ||
      (S.tab === "scheduled"
        ? ["scheduled", "processing", "publishing"].includes(p.status)
        : p.status === S.tab),
  );
  if (S.search)
    list = list.filter((p) =>
      (p.caption + " " + p.hashtags)
        .toLowerCase()
        .includes(S.search.toLowerCase()),
    );
  return (
    heading(
      "DO RASCUNHO AO MUNDO",
      "Seu conteúdo, bem cuidado.",
      "Organize, acompanhe e dê vida às suas próximas ideias.",
      btn("Nova publicação", "compose", "plus", "primary"),
    ) +
    '<div class="toolbar"><div class="tabs">' +
    [
      ["all", "Todas"],
      ["scheduled", "Programadas"],
      ["draft", "Rascunhos"],
      ["published", "Publicadas"],
      ["failed", "Falhas"],
      ["instagram", "No Instagram"],
    ]
      .map(
        ([id, l]) =>
          '<button data-tab="' +
          id +
          '" class="' +
          (S.tab === id ? "active" : "") +
          '">' +
          l +
          "</button>",
      )
      .join("") +
    '</div><label class="search">' +
    icon("search") +
    '<input id="post-search" placeholder="Buscar publicação…" value="' +
    esc(S.search) +
    '" aria-label="Buscar publicação"></label></div>' +
    (S.tab === "instagram"
      ? instagramMedia()
      : list.length
        ? '<section class="panel">' + postsTable(list) + "</section>"
        : '<section class="panel">' +
          empty(
            "reel",
            S.search
              ? "Nenhuma publicação encontrada."
              : "Toda presença começa com uma ideia.",
            S.search
              ? "Tente outra palavra na busca."
              : "Seus rascunhos, agendamentos e publicações automáticas vão aparecer aqui.",
            btn("Criar publicação", "compose", "plus", "primary"),
          ) +
          "</section>")
  );
}
function instagramMedia() {
  if (!active())
    return (
      '<section class="panel">' +
      empty(
        "instagram",
        "Seu feed, dentro do estúdio.",
        "Conecte seu perfil para consultar as publicações e os Reels existentes.",
        btn("Conectar Instagram", "connect", "instagram", "primary"),
      ) +
      "</section>"
    );
  if (S.loading) return skeletons();
  if (S.mediaError)
    return (
      '<div class="error-panel">' +
      esc(S.mediaError) +
      "<br>" +
      btn("Tentar novamente", "load-media", "refresh") +
      "</div>"
    );
  if (!S.media.length)
    return (
      '<section class="panel">' +
      empty(
        "reel",
        "Ainda não há conteúdo para mostrar.",
        "As publicações disponíveis da sua conta aparecerão aqui.",
        btn("Atualizar conteúdo", "load-media", "refresh"),
      ) +
      "</section>"
    );
  return (
    '<div class="media-grid">' +
    S.media
      .map(
        (m) =>
          '<article class="media-card">' +
          (m.thumbnail_url || m.media_type === "IMAGE"
            ? '<img src="' +
              safeUrl(m.thumbnail_url || m.media_url) +
              '" loading="lazy" alt="' +
              esc((m.caption || "Publicação no Instagram").slice(0, 100)) +
              '">'
            : '<video src="' +
              safeUrl(m.media_url) +
              '" controls preload="metadata"></video>') +
          '<div class="media-info"><div class="media-caption">' +
          esc(m.caption || "Sem legenda") +
          "</div>" +
          btn(
            "Ver detalhes",
            "media-detail",
            "",
            "secondary",
            'data-id="' + m.id + '"',
          ) +
          '<div class="media-meta"><span>' +
          icon("heart") +
          " " +
          fmt(m.like_count) +
          "</span><span>" +
          icon("comment") +
          " " +
          fmt(m.comments_count) +
          '</span><a href="' +
          safeUrl(m.permalink) +
          '" target="_blank" rel="noopener noreferrer" aria-label="Abrir no Instagram">' +
          icon("external") +
          "</a></div></div></article>",
      )
      .join("") +
    "</div>" +
    (S.mediaNext
      ? '<div style="text-align:center;margin-top:22px">' +
        btn("Carregar mais", "more-media", "plus") +
        "</div>"
      : "")
  );
}
function calendar() {
  const firstDay = new Date(S.year, S.month, 1),
    start = new Date(S.year, S.month, 1 - ((firstDay.getDay() + 6) % 7));
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bahia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const toDay = (p) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Bahia",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(p));
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key =
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0");
    const items = S.posts.filter(
      (p) =>
        p.scheduled_at &&
        toDay(p.scheduled_at) === key &&
        p.status !== "cancelled",
    );
    cells.push(
      '<div class="calendar-day ' +
        (d.getMonth() !== S.month ? "outside " : "") +
        (key === today ? "is-today" : "") +
        '" data-date="' +
        key +
        '" tabindex="0" role="button" aria-label="Planejar conteúdo em ' +
        dateFmt(d, { day: "numeric", month: "long", year: "numeric" }) +
        '"><span class="day-number">' +
        d.getDate() +
        '</span><span class="day-add">' +
        icon("plus") +
        "</span>" +
        items
          .map(
            (p) =>
              '<button class="calendar-post ' +
              (p.status === "published"
                ? "published"
                : p.status === "draft"
                  ? "draft"
                  : "") +
              '" data-action="edit-post" data-id="' +
              p.id +
              '" title="' +
              esc(p.caption || "Reel") +
              " · " +
              esc(labels[p.status]) +
              '">' +
              dateFmt(p.scheduled_at, { hour: "2-digit", minute: "2-digit" }) +
              " " +
              esc(p.caption || "Reel") +
              "</button>",
          )
          .join("") +
        "</div>",
    );
  }
  return (
    heading(
      "ESPAÇO PARA O QUE VEM",
      "Seu ritmo. Seu calendário.",
      "Uma visão clara para transformar intenção em constância.",
      btn("Nova publicação", "compose", "plus", "primary"),
    ) +
    '<section class="panel"><div class="calendar-toolbar"><h2>' +
    new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(
      firstDay,
    ) +
    '</h2><button class="icon-btn" data-action="prev-month" aria-label="Mês anterior">' +
    icon("left") +
    '</button><button class="icon-btn" data-action="next-month" aria-label="Próximo mês">' +
    icon("chevron") +
    "</button>" +
    btn("Hoje", "today", "", "secondary") +
    '</div><div class="calendar-week">' +
    ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"]
      .map((d) => "<div>" + d + "</div>")
      .join("") +
    '</div><div class="calendar-grid">' +
    cells.join("") +
    '</div><div class="calendar-legend"><span class="legend-item"><i></i>Programadas</span><span class="legend-item"><i class="published"></i>Publicadas</span><span class="legend-item"><i class="draft"></i>Rascunhos</span><span style="margin-left:auto">America/Bahia · UTC−3</span></div></section>'
  );
}
function library() {
  return (
    heading(
      "SUA MATÉRIA-PRIMA",
      "Ideias ganham movimento.",
      "Seus vídeos, organizados e prontos para o próximo capítulo.",
      btn("Enviar vídeos", "upload", "upload", "primary"),
    ) +
    (S.uploads.length
      ? '<div class="file-grid">' +
        S.uploads
          .map(
            (f) =>
              '<article class="file-card">' +
              (f.mime === "image/jpeg"
                ? '<img src="/api/uploads/' +
                  f.id +
                  '" alt="Capa personalizada">'
                : '<video src="/api/uploads/' +
                  f.id +
                  '" controls preload="metadata"></video>') +
              '<div class="file-info"><h3 title="' +
              esc(f.name) +
              '">' +
              esc(f.name) +
              "</h3><p>" +
              fmt(f.size / 1024 / 1024) +
              " MB · " +
              dateFmt(f.created_at, { day: "2-digit", month: "short" }) +
              '</p><div class="file-actions">' +
              (f.mime === "image/jpeg"
                ? ""
                : btn(
                    "Criar publicação",
                    "use-upload",
                    "plus",
                    "secondary",
                    'data-id="' + f.id + '"',
                  )) +
              '<button class="icon-btn" data-action="delete-upload" data-id="' +
              f.id +
              '" aria-label="Excluir arquivo">' +
              icon("trash") +
              "</button></div></div></article>",
          )
          .join("") +
        "</div>"
      : '<section class="panel">' +
        empty(
          "folder",
          "Grandes ideias precisam de um lugar.",
          "Envie um ou vários vídeos. Seus arquivos ficam salvos com segurança para você criar no seu tempo.",
          btn("Enviar meus primeiros vídeos", "upload", "upload", "primary"),
        ) +
        "</section>") +
    '<p class="muted" style="font-size:12px;margin-top:20px">MP4 ou MOV · Até 1 GB por arquivo · ' +
    fmt(S.uploads.reduce((sum, x) => sum + x.size, 0) / 1024 / 1024) +
    " MB de 2 GB usados</p>"
  );
}
function analytics() {
  const p = active()?.profile;
  const vals = S.insights?.data?.find((x) => x.name === "reach")?.values;
  const total = vals?.reduce((sum, x) => sum + Number(x.value || 0), 0);
  return (
    heading(
      "ALÉM DOS NÚMEROS",
      "Entenda o que conecta.",
      "Métricas oficiais para criar com mais clareza.",
      btn("Atualizar métricas", "load-insights", "refresh", "secondary"),
    ) +
    '<section class="metric-grid">' +
    metric(
      "Seguidores",
      p?.followers_count,
      "Último dado consultado",
      "users",
    ) +
    metric("Publicações", p?.media_count, "Total do perfil conectado", "reel") +
    metric(
      "Alcance diário somado",
      total,
      "Pode incluir as mesmas pessoas em dias diferentes",
      "chart",
    ) +
    metric(
      "Dias com dados",
      vals?.length,
      "Disponibilidade informada pela Meta",
      "calendar",
    ) +
    "</section>" +
    (S.insightsError
      ? '<div class="status-strip">' +
        icon("info") +
        esc(S.insightsError) +
        "</div>"
      : "") +
    '<section class="panel"><div class="panel-header"><div><h2>Alcance ao longo do tempo</h2><p>Últimos 30 dias · Dados retornados pela API oficial</p></div></div>' +
    chartHTML() +
    '</section><div class="settings-description">Algumas métricas dependem do tipo de conta, do número de seguidores e das permissões concedidas. Ausência de dados é exibida como “—”, nunca como um resultado inventado.</div>'
  );
}
function accounts() {
  return (
    heading(
      "PRESENÇAS QUE VOCÊ CUIDA",
      "Cada perfil, seu próprio espaço.",
      "Conecte suas contas profissionais e alterne entre elas com facilidade.",
      btn("Conectar perfil", "connect", "plus", "primary"),
    ) +
    '<div class="account-list">' +
    S.boot.accounts
      .map(
        (a) =>
          '<article class="account-card">' +
          (a.profile.profile_picture_url
            ? '<img class="profile-photo" src="' +
              safeUrl(a.profile.profile_picture_url) +
              '" alt="Foto do perfil">'
            : '<div class="avatar" style="width:62px;height:62px;margin-bottom:15px">' +
              icon("instagram") +
              "</div>") +
          '<span class="badge ' +
          (a.expires_at > Date.now() ? "green" : "red") +
          '" style="float:right">' +
          (a.expires_at > Date.now() ? "Conectado" : "Reconectar") +
          "</span><h2>" +
          esc(a.profile.name || a.username) +
          "</h2><p>@" +
          esc(a.username) +
          '</p><p style="margin-top:10px">' +
          esc(
            a.profile.biography ??
              "Biografia não disponibilizada pela API para esta conexão.",
          ) +
          '</p><div class="account-stats"><div><b>' +
          fmt(a.profile.followers_count) +
          "</b><span>seguidores</span></div><div><b>" +
          fmt(a.profile.follows_count) +
          "</b><span>seguindo</span></div><div><b>" +
          fmt(a.profile.media_count) +
          '</b><span>publicações</span></div></div><div class="actions">' +
          btn(
            S.account === a.id ? "Perfil selecionado" : "Gerenciar perfil",
            "select-account",
            "grid",
            S.account === a.id ? "lime" : "secondary",
            'data-id="' + a.id + '"',
          ) +
          btn(
            "Desconectar",
            "disconnect",
            "",
            "danger",
            'data-id="' + a.id + '"',
          ) +
          '</div><p style="font-size:10px;margin-top:15px">Conexão válida até ' +
          dateFmt(a.expires_at, {
            day: "2-digit",
            month: "long",
            year: "numeric",
          }) +
          "</p></article>",
      )
      .join("") +
    '<button class="add-account" data-action="connect">' +
    icon("plus") +
    '<b>Mais uma presença para cuidar.</b><p>Conectar perfil profissional</p></button></div><div class="settings-description">Use uma conta Business ou Creator. A autorização acontece no site oficial do Instagram e pode ser revogada a qualquer momento.</div>'
  );
}
function integration(ic, title, copy, ready) {
  return (
    '<div class="integration-row"><div class="round-icon">' +
    icon(ic) +
    "</div><div><h3>" +
    title +
    "</h3><p>" +
    copy +
    '</p></div><span class="badge ' +
    (ready ? "green" : "orange") +
    '">' +
    (ready
      ? ["instagram", "video", "spark"].includes(ic)
        ? "Configurado"
        : "Ativo"
      : "Pendente") +
    "</span></div>"
  );
}
let diagnosticResult = null;
function diagnosticPanel() {
  const names = {
    turso: "Turso",
    blob: "Vercel Blob",
    blob_cleanup: "Limpeza do arquivo de diagnóstico",
    media: "Entrega de mídia",
    instagram: "Instagram",
    scheduler: "Agendador",
    ai: "OpenAI (opcional)",
  };
  return (
    '<section class="panel"><div class="panel-header"><h2>Diagnóstico real das integrações</h2></div><p>Testa os serviços no servidor, sem publicar conteúdo.</p>' +
    btn("Testar integrações agora", "diagnose", "refresh", "primary") +
    (diagnosticResult
      ? "<p>Verificado: " +
        esc(dateFmt(diagnosticResult.checkedAt)) +
        "</p>" +
        Object.entries(diagnosticResult.services)
          .map(([k, v]) =>
            integration("check", names[k] || k, esc(v.message), v.ok).replace(
              v.ok ? "Ativo" : "Pendente",
              v.ok ? "Verificado" : "Falhou",
            ),
          )
          .join("")
      : "<p>Teste ainda não executado. Execute o teste para verificar cada serviço separadamente.</p>") +
    "</section>"
  );
}
function settings() {
  const r = S.boot.readiness;
  return (
    heading(
      "A BASE DA SUA PRESENÇA",
      "Tudo no seu lugar.",
      "Conexões, preferências e transparência em cada detalhe.",
      btn("Verificar status", "refresh", "refresh"),
    ) +
    diagnosticPanel() +
    '<div class="settings-grid"><section class="panel"><div class="panel-header"><h2>Ative sua conexão</h2>' +
    icon("lock") +
    '</div><div class="settings-description"><p>Configure o aplicativo Meta para a API do Instagram com Login Unificado. Cadastre este endereço de redirecionamento:</p><code class="config-code">' +
    esc(S.boot.redirect_uri) +
    "</code>" +
    btn(
      "Copiar endereço",
      "copy-redirect",
      "bookmark",
      "secondary",
      'style="margin-top:12px;font-size:11px"',
    ) +
    '<p style="margin-top:20px">Configure as credenciais em Settings → Environment Variables do projeto na Vercel. Elas nunca são solicitadas em formulários do navegador.</p><code class="config-code">INSTAGRAM_APP_ID<br>INSTAGRAM_APP_SECRET<br>TOKEN_ENCRYPTION_KEY<br>PUBLIC_MEDIA_BASE_URL<br>MEDIA_SIGNING_SECRET<br>CRON_SECRET<br>TURSO_DATABASE_URL<br>TURSO_AUTH_TOKEN<br>BLOB_READ_WRITE_TOKEN<br>ALLOW_PUBLIC_MEDIA=true<br>OPENAI_API_KEY (opcional)</code><p>Para atender clientes, solicite acesso avançado às permissões de perfil, publicação, comentários e insights. O acesso padrão permite começar com contas de teste autorizadas.</p><a href="https://developers.facebook.com/documentation/instagram-platform/" target="_blank" rel="noopener noreferrer">Documentação oficial da Meta</a></div></section><section class="panel"><div class="panel-header"><h2>Seu jeito de trabalhar</h2></div><div class="panel-content"><div class="toggle-row"><div><h3>Tema escuro</h3><p class="muted" style="font-size:12px;margin-top:5px">Um ambiente confortável para criar.</p></div><button class="switch ' +
    (document.documentElement.classList.contains("dark") ? "on" : "") +
    '" data-action="theme" aria-label="Alternar tema escuro" role="switch" aria-checked="' +
    document.documentElement.classList.contains("dark") +
    '"></button></div><div class="field"><label>Fuso do calendário</label><input value="America/Bahia (UTC−3)" readonly><small>Os horários são salvos em UTC e apresentados no fuso indicado. No editor você pode escolher outro fuso para cada publicação.</small></div></div></section><section class="panel"><div class="panel-header"><h2>Limites claros. Confiança de verdade.</h2></div><div class="settings-description"><p><b>Fixação de comentários:</b> não disponível nesta integração oficial. O primeiro comentário pode ser enviado após a publicação; fixe manualmente pelo Instagram.</p><p><b>Envios incertos:</b> se a Meta não confirmar o resultado, o Lumen pausa o envio e pede conferência para evitar duplicatas.</p><p><b>Agendamentos:</b> só ficam disponíveis com mídia pública configurada e um agendador em nuvem ativo.</p><p><b>Notificações:</b> sucesso, falhas e avisos ficam na central do aplicativo.</p></div></section></div>'
  );
}
function aiPage() {
  return (
    heading(
      "INTELIGÊNCIA COM INTENÇÃO",
      "Sua voz, com um novo impulso.",
      "Ideias que partem do seu vídeo e continuam com você.",
      btn("Criar com IA", "compose-ai", "spark", "primary"),
    ) +
    '<section class="hero-banner" style="min-height:260px"><div class="copy"><div class="eyebrow">' +
    icon("spark") +
    " LUMEN AI</div><h2>O vídeo é seu.<br>As palavras também.</h2><p>Analise quadros do seu conteúdo, experimente legendas, encontre hashtags e prepare o primeiro comentário. Edite tudo antes de publicar.</p>" +
    btn("Abrir estúdio de criação", "compose-ai", "spark", "lime") +
    '</div><div class="banner-art" style="top:40px">' +
    sculpture() +
    '</div></section><section class="panel">' +
    empty(
      "spark",
      "Um parceiro para destravar ideias.",
      "A IA analisa até quatro quadros do vídeo e o contexto que você fornecer. O áudio não é transcrito automaticamente. Nenhum texto é publicado sem sua revisão.",
    ) +
    "</section>"
  );
}
async function refreshData() {
  const [b, p, f, ev] = await Promise.all([
    request("/api/bootstrap"),
    request("/api/posts" + (S.account ? "?account=" + S.account : "")),
    request("/api/uploads"),
    request("/api/events"),
  ]);
  S.boot = b;
  S.posts = p.data;
  S.uploads = f.data;
  S.events = ev.data;
  if (!S.account || !b.accounts.some((a) => a.id === S.account))
    S.account = b.accounts[0]?.id || null;
}
async function go(page) {
  setMenu(false);
  S.page = page;
  S.tab = "all";
  S.search = "";
  history.replaceState(null, "", "#" + page);
  renderShell();
  if (page === "analytics" && active()) loadInsights();
}
async function connect() {
  if (!S.boot) {
    location.href = "/signin-with-chatgpt?return_to=/";
    return;
  }
  if (!S.boot.readiness.instagram) {
    showSetup();
    return;
  }
  try {
    const d = await request("/api/auth/instagram", { method: "POST" });
    window.location.assign(d.url);
  } catch (e) {
    toast(e.message, true);
  }
}
function showModal(title, subtitle, body, footer = "", small = false) {
  $("#modal-root").innerHTML =
    '<div class="modal-backdrop"><section class="modal ' +
    (small ? "small" : "") +
    '" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1"><header class="modal-header"><div><h2 id="modal-title">' +
    title +
    "</h2>" +
    (subtitle ? "<p>" + subtitle + "</p>" : "") +
    '</div><button class="icon-btn" data-action="close-modal" aria-label="Fechar janela">' +
    icon("close") +
    '</button></header><div class="modal-body">' +
    body +
    "</div>" +
    (footer ? '<footer class="modal-footer">' + footer + "</footer>" : "") +
    "</section></div>";
  $(".modal").focus();
  lockOverlay();
}
function closeModal() {
  if (S.composer?.busy) {
    toast("Aguarde o envio do arquivo terminar.");
    return;
  }
  if (S.composer?.objectURL) URL.revokeObjectURL(S.composer.objectURL);
  S.composer = null;
  $("#modal-root").innerHTML = "";
  lockOverlay();
}
function showSetup() {
  showModal(
    "Seu estúdio está preparado.",
    "Falta ativar a conexão oficial do Instagram.",
    '<div class="legal-copy"><p>O login precisa de um aplicativo Meta com as permissões do Instagram. Assim que o App ID e o App Secret estiverem configurados no servidor, este botão abrirá a autorização oficial.</p><h3>Você já pode explorar seu espaço</h3><p>Abra o estúdio para conhecer o calendário, enviar vídeos e acompanhar o status das integrações. Nenhum perfil ou resultado será simulado.</p></div>',
    btn("Abrir meu estúdio", "enter", "grid", "primary"),
    true,
  );
}
function legal(which) {
  const privacy = which === "privacy";
  showModal(
    privacy ? "Privacidade, sem letras miúdas." : "Termos de uso do estúdio.",
    "Lumen Studio · versão de desenvolvimento",
    privacy
      ? '<div class="legal-copy"><h3>Dados que o Lumen utiliza</h3><p>Identidade de acesso, dados profissionais autorizados do Instagram, vídeos enviados e textos preparados para publicação. Tokens de acesso são criptografados no servidor.</p><h3>Conteúdo e inteligência artificial</h3><p>Ao solicitar uma geração, até quatro imagens do vídeo e o contexto informado são enviados à OpenAI. O uso de IA é opcional.</p><h3>Controle da conexão</h3><p>Você pode desconectar um perfil em Contas conectadas e remover a autorização nas configurações do Instagram. Para exclusão integral dos dados, contate o responsável por esta instalação.</p><h3>Antes do lançamento comercial</h3><p>O operador desta instalação precisa definir a razão social, contato de privacidade, prazos de retenção e processo de atendimento à LGPD antes de oferecer o serviço a clientes.</p></div>'
      : '<div class="legal-copy"><h3>Uso autorizado</h3><p>Conecte apenas perfis profissionais que você tem autorização para gerenciar e publique conteúdo sobre o qual tenha direitos.</p><h3>Dependências externas</h3><p>A publicação depende de disponibilidade da Meta, permissões, validade da conexão e serviços de processamento. Horários podem variar pelo processamento de vídeo.</p><h3>Revisão editorial</h3><p>Você é responsável pela revisão do conteúdo e das sugestões de IA antes de programar ou publicar.</p><h3>Estado do produto</h3><p>Esta instalação deve concluir configuração de serviços, validação com contas reais e políticas comerciais antes de ser comercializada como SaaS.</p></div>',
    btn("Entendi", "close-modal", "", "primary"),
    true,
  );
}
function localDate(ms, tz = "America/Bahia") {
  if (!ms) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(ms));
  return parts.replace(" ", "T");
}
function zonedMillis(s, tz) {
  if (!s) return null;
  const base = Date.parse(s + "Z");
  let guess = base;
  for (let i = 0; i < 3; i++) {
    const shown = localDate(guess, tz);
    const delta = base - Date.parse(shown + "Z");
    guess += delta;
    if (!delta) break;
  }
  if (localDate(guess, tz) !== s)
    throw Error("Este horário não existe nesse fuso. Escolha outro horário.");
  return guess;
}
function openComposer(post = null, date = null, upload = null, ai = false) {
  if (!S.boot.accounts.length) {
    showModal(
      "Primeiro, conecte seu perfil.",
      "Cada conteúdo precisa de um destino.",
      '<div class="legal-copy"><p>Conecte uma conta profissional para preparar legendas e programar Reels. Você também pode enviar seus vídeos para a área de Mídias enquanto ativa a integração.</p></div>',
      btn("Ver integrações", "settings", "settings", "secondary") +
        btn("Conectar Instagram", "connect", "instagram", "primary"),
      true,
    );
    return;
  }
  if (post && !["draft", "scheduled", "failed"].includes(post.status)) {
    postDetail(post);
    return;
  }
  const tz = post?.timezone || "America/Bahia";
  S.composer = {
    id: post?.id || null,
    request_key: crypto.randomUUID(),
    upload_id: post?.upload_id || upload?.id || null,
    files: [],
    busy: false,
    frames: [],
    post,
  };
  const account = S.boot.accounts.find(
    (a) => a.id === (post?.account_id || S.account),
  );
  const body =
    '<div class="composer-grid"><div><div class="field"><label for="composer-account">Publicar em</label><select id="composer-account" ' +
    (post ? "disabled" : "") +
    ">" +
    S.boot.accounts
      .map(
        (a) =>
          '<option value="' +
          a.id +
          '" ' +
          (a.id === account?.id ? "selected" : "") +
          ">@" +
          esc(a.username) +
          "</option>",
      )
      .join("") +
    '</select></div><div class="form-section-title">Vídeo do Reel</div><label class="dropzone" id="dropzone">' +
    icon("upload") +
    '<b>Solte seus vídeos aqui ou escolha os arquivos</b><span>MP4 ou MOV · Até 1 GB · Vários vídeos geram publicações individuais</span><input id="video-input" type="file" accept="video/mp4,video/quicktime,.mp4,.mov" ' +
    (post ? "disabled" : "") +
    ' aria-label="Enviar vídeos"></label><div class="upload-list" id="composer-uploads">' +
    (S.composer.upload_id
      ? '<div class="upload-item selected">' +
        icon("video") +
        "<span>" +
        esc(
          S.uploads.find((f) => f.id === S.composer.upload_id)?.name ||
            "Vídeo selecionado",
        ) +
        '</span><span class="badge green">Salvo</span></div>'
      : "") +
    '</div><div class="ai-bar"><b>' +
    icon("spark") +
    ' Lumen AI</b><button data-action="generate-ai">Gerar legenda e hashtags</button></div><div class="field"><label for="caption">Legenda <span class="muted" id="caption-count">' +
    (post?.caption.length || 0) +
    '/2200</span></label><textarea id="caption" placeholder="Qual história seu vídeo conta?" maxlength="2200">' +
    esc(post?.caption || "") +
    '</textarea></div><div class="field"><label for="hashtags">Hashtags</label><input id="hashtags" placeholder="#suamarca #suahistória" value="' +
    esc(post?.hashtags || "") +
    '" maxlength="1000"></div><div class="field"><label for="first-comment">Primeiro comentário automático</label><textarea id="first-comment" placeholder="Continue a conversa por aqui…" style="min-height:75px" maxlength="2200">' +
    esc(post?.first_comment || "") +
    '</textarea><small>Enviado após a confirmação da publicação. A fixação deve ser feita manualmente no Instagram.</small></div><div class="row-fields"><div class="field"><label for="publish-date">Data e horário</label><input type="datetime-local" id="publish-date" value="' +
    esc(
      post?.scheduled_at
        ? localDate(post.scheduled_at, tz)
        : date
          ? date + "T18:00"
          : localDate(Date.now() + 86400000, tz),
    ) +
    '"></div><div class="field"><label for="publish-timezone">Fuso horário</label><select id="publish-timezone">' +
    [
      "America/Bahia",
      "America/Sao_Paulo",
      "America/Manaus",
      "America/Recife",
      "America/Rio_Branco",
      "Europe/Lisbon",
      "UTC",
    ]
      .map(
        (t) =>
          "<option " + (t === tz ? "selected" : "") + ">" + t + "</option>",
      )
      .join("") +
    '</select></div></div><div class="composer-note">' +
    icon("info") +
    '<span>O vídeo será publicado como Reel. Os textos serão usados em cada vídeo selecionado. Revise a prévia e a conta antes de enviar.</span></div><div id="composer-error" class="inline-error" role="alert"></div></div><aside class="composer-right"><div class="eyebrow">PRÉVIA DA PUBLICAÇÃO</div><div class="phone-preview"><div class="phone-head"><div class="avatar">' +
    esc(account?.username.slice(0, 1).toUpperCase()) +
    '</div><b id="preview-username">' +
    esc(account?.username) +
    "</b>" +
    icon("more") +
    '</div><div class="video-preview" id="video-preview">' +
    (S.composer.upload_id
      ? '<video src="/api/uploads/' +
        S.composer.upload_id +
        '" controls preload="metadata"></video>'
      : icon("reel")) +
    '</div><div class="phone-icons">' +
    icon("heart") +
    icon("comment") +
    icon("send") +
    icon("bookmark") +
    '</div><div class="phone-caption" id="preview-caption">' +
    esc(post?.caption || "Sua história começa aqui.") +
    '</div></div><p class="preview-disclaimer">Uma prévia para dar forma à sua ideia. A exibição final é definida pelo Instagram.</p><div class="badge ' +
    (S.boot.readiness.scheduler && S.boot.readiness.media
      ? "green"
      : "orange") +
    '" style="margin-top:25px">' +
    icon("clock") +
    (S.boot.readiness.scheduler && S.boot.readiness.media
      ? "Automação ativa"
      : "Automação pendente") +
    "</div></aside></div>";
  showModal(
    post ? "Editar publicação" : "Uma nova ideia para o mundo.",
    "Reels · Crie, revise e escolha o momento certo.",
    body,
    btn("Salvar rascunho", "save-draft", "", "secondary") +
      '<div class="footer-actions">' +
      btn("Publicar agora", "publish-now", "", "secondary") +
      btn("Agendar publicação", "schedule", "calendar", "primary") +
      "</div>",
  );
  if (ai) setTimeout(() => showAIInputs(), 50);
}
function postDetail(p) {
  showModal(
    "Detalhes da publicação",
    labels[p.status],
    '<div class="legal-copy"><p>' +
      esc(p.caption || "Sem legenda") +
      "</p><p>" +
      esc(p.hashtags) +
      "</p><h3>Status do envio</h3><p>" +
      esc(
        p.error || "O status é atualizado pelo processamento em segundo plano.",
      ) +
      "</p>" +
      (p.status === "failed"
        ? btn(
            "Tentar novamente",
            "retry-post",
            "refresh",
            "primary",
            'data-id="' + p.id + '"',
          )
        : "") +
      (p.media_id
        ? '<code class="config-code">Instagram Media ID: ' +
          esc(p.media_id) +
          "</code>"
        : "") +
      "<h3>Primeiro comentário</h3><p>" +
      esc(p.first_comment || "Nenhum comentário configurado.") +
      "</p><p>Status: " +
      esc(
        {
          pending: "Aguardando envio",
          sending: "Enviado; aguardando confirmação",
          posted: "Publicado",
          needs_review: "Confira o comentário no Instagram",
        }[p.comment_status] || p.comment_status,
      ) +
      "</p><p>Fixação automática não disponível na API oficial consultada.</p>" +
      (p.permalink
        ? '<a class="btn btn-secondary" href="' +
          esc(p.permalink) +
          '" target="_blank" rel="noopener noreferrer">Abrir publicação no Instagram para fixar manualmente</a>'
        : p.media_id
          ? "<p>O link da publicação será consultado automaticamente. ID: " +
            esc(p.media_id) +
            "</p>"
          : "") +
      "</div>",
    btn("Fechar", "close-modal", "", "primary"),
    true,
  );
}
async function filesSelected(files, libraryOnly = false) {
  if (!libraryOnly) files = files.slice(0, 1);
  if (!files.length) return;
  let progressRoot = libraryOnly
    ? $("#upload-progress")
    : $("#composer-uploads");
  if (!libraryOnly) S.composer.busy = true;
  let succeeded = 0;
  for (const file of files) {
    if (file.size > 1024 ** 3 || !/\.(mp4|mov)$/i.test(file.name)) {
      toast(file.name + ": envie MP4 ou MOV até 1 GB.", true);
      continue;
    }
    const mime =
      file.type ||
      (/\.mov$/i.test(file.name) ? "video/quicktime" : "video/mp4");
    const node = document.createElement("div");
    node.className = "upload-item";
    node.innerHTML =
      icon("video") +
      "<span>" +
      esc(file.name) +
      '</span><span class="badge"><i class="spinner"></i></span>';
    progressRoot.append(node);
    try {
      const id = await uploadFile(file, mime, node);
      const record = {
        id,
        name: file.name,
        size: file.size,
        mime,
        created_at: Date.now(),
      };
      S.uploads.unshift(record);
      succeeded++;
      node.classList.add("selected");
      node.innerHTML =
        icon("check") +
        "<span>" +
        esc(file.name) +
        '</span><span class="badge green">Salvo</span>';
      if (!libraryOnly) {
        S.composer.files.push({ id, file });
        if (!S.composer.upload_id) {
          S.composer.upload_id = id;
          S.composer.objectURL = URL.createObjectURL(file);
          $("#video-preview").innerHTML =
            '<video src="' +
            S.composer.objectURL +
            '" controls preload="metadata"></video>';
        }
      }
    } catch (e) {
      node.innerHTML =
        icon("info") +
        "<span>" +
        esc(file.name) +
        '</span><span class="badge red">Falhou</span>';
      toast(e.message, true);
    }
  }
  if (!libraryOnly && S.composer) S.composer.busy = false;
  if (libraryOnly && succeeded) {
    toast(succeeded + " vídeo(s) enviado(s).");
    await refreshData();
    renderPage();
  }
}
function uploadFile(file, mime, node) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/uploads");
    xhr.timeout = 300000;
    xhr.setRequestHeader("Content-Type", mime);
    xhr.setRequestHeader("X-Filename", encodeURIComponent(file.name));
    xhr.setRequestHeader("X-Lumen-Request", "1");
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        const badge = $(".badge", node);
        badge.textContent = Math.round((ev.loaded / ev.total) * 100) + "%";
      }
    };
    xhr.onload = () => {
      try {
        const d = JSON.parse(xhr.responseText);
        xhr.status < 300
          ? resolve(d.id)
          : reject(Error(d.error || "Falha no envio."));
      } catch {
        reject(Error("Não foi possível ler a confirmação do arquivo."));
      }
    };
    xhr.onerror = () => reject(Error("Conexão interrompida durante o envio."));
    xhr.ontimeout = () =>
      reject(Error("O envio excedeu o tempo. Tente novamente."));
    xhr.send(file);
  });
}
async function savePost(action) {
  const c = S.composer;
  if (!c || c.busy) return;
  if (!c.upload_id) {
    $("#composer-error").textContent = "Selecione ou envie um vídeo primeiro.";
    return;
  }
  try {
    const tz = $("#publish-timezone").value;
    const d = {
      account_id: $("#composer-account").value,
      upload_id: c.upload_id,
      caption: $("#caption").value,
      hashtags: $("#hashtags").value,
      first_comment: $("#first-comment").value,
      scheduled_at:
        action === "scheduled"
          ? zonedMillis($("#publish-date").value, tz)
          : null,
      timezone: tz,
      action,
      request_key: c.request_key,
      cover_upload_id: c.cover?.id || null,
      thumb_offset: c.thumb_offset ?? null,
    };
    if (
      action !== "draft" &&
      (!S.boot.readiness.scheduler || !S.boot.readiness.media)
    )
      throw Error(
        "A automação precisa do agendador e do servidor de mídia ativos. Salve como rascunho enquanto configura os serviços.",
      );
    if (
      action === "scheduled" &&
      (!d.scheduled_at || d.scheduled_at < Date.now() + 60000)
    )
      throw Error("Escolha uma data e horário pelo menos um minuto no futuro.");
    c.busy = true;
    $$(".modal-footer button").forEach((b) => (b.disabled = true));
    const uploads = c.files.length ? c.files.map((x) => x.id) : [c.upload_id];
    for (let i = 0; i < uploads.length; i++) {
      const key = c.request_key + "-" + uploads[i];
      await request(c.id ? "/api/posts/" + c.id : "/api/posts", {
        method: c.id ? "PATCH" : "POST",
        body: { ...d, upload_id: uploads[i], request_key: key },
      });
    }
    c.busy = false;
    closeModal();
    await refreshData();
    renderShell();
    toast(
      action === "draft"
        ? "Rascunho salvo. Sua ideia tem um lugar."
        : action === "now"
          ? "Publicação enviada para processamento."
          : "Conteúdo agendado. O Lumen cuida do próximo passo.",
    );
  } catch (e) {
    c.busy = false;
    $("#composer-error").textContent = e.message;
    $$(".modal-footer button").forEach((b) => (b.disabled = false));
  }
}
function showAIInputs() {
  if (!S.boot.readiness.ai) {
    toast("Configure a chave OpenAI no servidor para ativar o Lumen AI.", true);
    return;
  }
  if (!S.composer?.upload_id) {
    toast("Envie um vídeo primeiro para gerar textos com contexto.", true);
    return;
  }
  if ($("#ai-inputs")) return;
  const el = document.createElement("div");
  el.id = "ai-inputs";
  el.innerHTML =
    '<div class="field" style="margin-top:16px"><label for="ai-context">Contexto e objetivo do vídeo</label><textarea id="ai-context" placeholder="Sobre o que é o vídeo? Qual mensagem e chamada para ação você deseja?" maxlength="4000" style="min-height:80px"></textarea><small>Analisamos quadros visuais. Se a fala for importante, inclua um resumo ou transcrição aqui.</small></div><div class="row-fields"><div class="field"><label for="ai-tone">Tom de voz</label><select id="ai-tone"><option>Natural e próximo</option><option>Inspirador</option><option>Profissional</option><option>Divertido</option><option>Minimalista</option></select></div><div style="display:flex;align-items:center">' +
    btn("Gerar sugestões", "run-ai", "spark", "primary") +
    "</div></div>";
  $(".ai-bar").after(el);
  $("#ai-context").focus();
}
async function extractFrames() {
  const v = $("#video-preview video");
  if (!v) return [];
  await new Promise((resolve, reject) => {
    if (v.readyState >= 1) resolve();
    else {
      v.addEventListener("loadedmetadata", resolve, { once: true });
      v.addEventListener(
        "error",
        () => reject(Error("Não foi possível analisar este vídeo.")),
        { once: true },
      );
    }
  });
  if (!Number.isFinite(v.duration)) return [];
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(640, v.videoWidth);
  canvas.height = Math.round((v.videoHeight * canvas.width) / v.videoWidth);
  if (!canvas.height) return [];
  const context = canvas.getContext("2d");
  const frames = [];
  const original = v.currentTime;
  v.pause();
  for (const f of [0.1, 0.35, 0.6, 0.85]) {
    const target = v.duration * f;
    if (Math.abs(target - v.currentTime) > 0.01)
      await new Promise((resolve, reject) => {
        const timer = setTimeout(
          () =>
            reject(Error("A prévia demorou para carregar. Tente novamente.")),
          8000,
        );
        v.addEventListener(
          "seeked",
          () => {
            clearTimeout(timer);
            resolve();
          },
          { once: true },
        );
        v.currentTime = target;
      });
    context.drawImage(v, 0, 0, canvas.width, canvas.height);
    frames.push(canvas.toDataURL("image/jpeg", 0.65));
  }
  v.currentTime = original;
  return frames;
}
async function runAI() {
  const b = $('[data-action="run-ai"]');
  if (!b || S.composer.busy) return;
  try {
    S.composer.busy = true;
    b.disabled = true;
    b.innerHTML = '<i class="spinner"></i> Criando…';
    const frames = await extractFrames();
    const d = await request("/api/ai", {
      method: "POST",
      body: {
        context: $("#ai-context").value,
        tone: $("#ai-tone").value,
        frames,
      },
    });
    $("#caption").value = d.caption;
    $("#hashtags").value = d.hashtags;
    $("#first-comment").value = d.first_comment;
    updatePreview();
    toast("Sugestões prontas. Revise e deixe com a sua voz.");
  } catch (e) {
    toast(e.message, true);
  } finally {
    if (S.composer) S.composer.busy = false;
    if (b.isConnected) {
      b.disabled = false;
      b.innerHTML = icon("spark") + "Gerar sugestões";
    }
  }
}
function updatePreview() {
  if (!$("#caption")) return;
  $("#caption-count").textContent =
    $("#caption").value.length + $("#hashtags").value.length + "/2200";
  $("#preview-caption").textContent =
    ($("#caption").value + "\n" + $("#hashtags").value).trim() ||
    "Sua história começa aqui.";
}
async function loadMedia(more = false) {
  if (!active()) return;
  S.loading = true;
  S.mediaError = null;
  renderPage();
  try {
    const d = await request(
      "/api/media?account=" +
        S.account +
        (more && S.mediaNext
          ? "&after=" + encodeURIComponent(S.mediaNext)
          : ""),
    );
    if (d.error && !d.fetched_at) throw Error(d.error);
    S.feedSync = d;
    S.media = more ? [...S.media, ...d.data] : d.data;
    S.mediaNext = d.paging?.next ? d.paging?.cursors?.after : null;
  } catch (e) {
    S.mediaError = e.message;
  } finally {
    S.loading = false;
    renderPage();
  }
}
async function loadInsights() {
  if (!active()) {
    toast("Conecte um perfil para consultar as métricas.");
    return;
  }
  try {
    S.insights = await request("/api/insights?account=" + S.account);
    S.insightsError = null;
    renderPage();
  } catch (e) {
    S.insightsError = e.message;
    renderPage();
    toast("A Meta não disponibilizou o relatório: " + e.message, true);
  }
}
function confirmAction(title, copy, action, id) {
  showModal(
    title,
    "Esta ação será aplicada ao item selecionado.",
    '<div class="legal-copy"><p>' + copy + "</p></div>",
    btn("Voltar", "close-modal", "", "secondary") +
      btn("Confirmar", action, "trash", "danger", 'data-id="' + id + '"'),
    true,
  );
}
async function handle(action, el) {
  switch (action) {
    case "diagnose":
      el.disabled = true;
      try {
        diagnosticResult = await request("/api/diagnostics", {
          method: "POST",
          body: {},
        });
        renderPage();
      } catch (e) {
        toast(e.message, true);
      } finally {
        el.disabled = false;
      }
      break;
    case "enter":
      closeModal();
      sessionStorage.setItem("lumen-entered", "1");
      go("overview");
      break;
    case "connect":
      await connect();
      break;
    case "close-modal":
      closeModal();
      break;
    case "privacy":
      legal("privacy");
      break;
    case "terms":
      legal("terms");
      break;
    case "theme":
      setTheme(
        document.documentElement.classList.contains("dark") ? "light" : "dark",
      );
      if (S.page === "settings") renderPage();
      break;
    case "compose":
      openComposer();
      break;
    case "compose-ai":
      openComposer(null, null, null, true);
      break;
    case "generate-ai":
      showAIInputs();
      break;
    case "run-ai":
      await runAI();
      break;
    case "save-draft":
      await savePost("draft");
      break;
    case "schedule":
      await savePost("scheduled");
      break;
    case "publish-now":
      showPublishConfirm();
      break;
    case "confirm-publish":
      await savePost("now");
      break;
    case "ai":
      go("ai");
      break;
    case "calendar":
      go("calendar");
      break;
    case "accounts":
      go("accounts");
      break;
    case "settings":
    case "help":
      closeModal();
      sessionStorage.setItem("lumen-entered", "1");
      go("settings");
      break;
    case "dismiss-banner":
      sessionStorage.setItem("lumen-banner-hidden", "1");
      renderPage();
      break;
    case "notifications":
      showModal(
        "O que acontece no seu estúdio.",
        "Publicações, avisos e atualizações.",
        S.events.length
          ? '<div class="event-list">' +
              S.events
                .map(
                  (e) =>
                    '<div class="event-item">' +
                    icon(e.kind === "success" ? "check" : "info") +
                    "<div><p>" +
                    esc(e.message) +
                    "</p><small>" +
                    dateFmt(e.created_at) +
                    "</small></div></div>",
                )
                .join("") +
              "</div>"
          : '<div class="notification-empty">Tudo tranquilo por aqui. As atualizações das suas publicações aparecerão neste espaço.</div>',
        btn("Marcar como lidas", "read-events", "check", "secondary"),
        true,
      );
      break;
    case "read-events":
      await request("/api/events/read", { method: "POST" });
      S.events.forEach((e) => (e.read_at = Date.now()));
      closeModal();
      renderShell();
      break;
    case "menu":
      setMenu(!document.body.classList.contains("menu-open"));
      break;
    case "close-menu":
      setMenu(false);
      break;
    case "prev-month":
      S.month--;
      if (S.month < 0) {
        S.month = 11;
        S.year--;
      }
      renderPage();
      break;
    case "next-month":
      S.month++;
      if (S.month > 11) {
        S.month = 0;
        S.year++;
      }
      renderPage();
      break;
    case "today":
      S.month = new Date().getMonth();
      S.year = new Date().getFullYear();
      renderPage();
      break;
    case "refresh":
      await refreshData();
      renderShell();
      toast("Status atualizado.");
      break;
    case "copy-redirect":
      await navigator.clipboard.writeText(S.boot.redirect_uri);
      toast("Endereço copiado.");
      break;
    case "sync":
      if (active()) {
        await request("/api/accounts/sync", {
          method: "POST",
          body: { id: S.account },
        });
        await refreshData();
        renderShell();
        toast("Perfil atualizado com os dados da Meta.");
      }
      break;
    case "select-account":
      S.account = el.dataset.id;
      S.insights = null;
      await refreshData();
      renderShell();
      toast("Perfil selecionado.");
      break;
    case "disconnect":
      confirmAction(
        "Desconectar este perfil?",
        "Os agendamentos pendentes serão cancelados. Você poderá conectar o perfil novamente quando quiser.",
        "confirm-disconnect",
        el.dataset.id,
      );
      break;
    case "confirm-disconnect":
      await request("/api/accounts/" + el.dataset.id, { method: "DELETE" });
      closeModal();
      await refreshData();
      renderShell();
      toast("Perfil desconectado.");
      break;
    case "upload":
      showUpload();
      break;
    case "use-upload":
      openComposer(
        null,
        null,
        S.uploads.find((f) => f.id === el.dataset.id),
      );
      break;
    case "delete-upload":
      confirmAction(
        "Excluir este vídeo?",
        "O arquivo será removido do armazenamento. Vídeos vinculados a publicações em andamento precisam ser mantidos.",
        "confirm-delete-upload",
        el.dataset.id,
      );
      break;
    case "confirm-delete-upload":
      await request("/api/uploads/" + el.dataset.id, { method: "DELETE" });
      closeModal();
      await refreshData();
      renderShell();
      toast("Vídeo removido.");
      break;
    case "edit-post":
      openComposer(S.posts.find((p) => p.id === el.dataset.id));
      break;
    case "post-detail":
      postDetail(S.posts.find((p) => p.id === el.dataset.id));
      break;
    case "delete-post":
      confirmAction(
        "Cancelar esta publicação?",
        "O envio será cancelado antes de iniciar o processamento. Conteúdos já publicados no Instagram não serão excluídos.",
        "confirm-delete-post",
        el.dataset.id,
      );
      break;
    case "confirm-delete-post":
      await request("/api/posts/" + el.dataset.id, { method: "DELETE" });
      closeModal();
      await refreshData();
      renderShell();
      toast("Publicação cancelada.");
      break;
    case "load-media":
      await loadMedia();
      break;
    case "more-media":
      await loadMedia(true);
      break;
    case "load-insights":
      await loadInsights();
      break;
  }
}
function showPublishConfirm() {
  const target = $('[data-action="publish-now"]');
  if (!target || !S.composer) return;
  target.dataset.action = "confirm-publish";
  target.textContent = "Confirmar envio agora";
  target.classList.add("btn-danger");
  $("#composer-error").textContent =
    "A publicação será enviada agora para a conta selecionada. Clique novamente para confirmar.";
}
function showUpload() {
  showModal(
    "Espaço para suas próximas ideias.",
    "Envie vídeos para o seu acervo.",
    '<label class="dropzone">' +
      icon("upload") +
      '<b>Escolha ou solte seus vídeos aqui</b><span>MP4 ou MOV · Até 1 GB por arquivo</span><input id="library-input" type="file" accept="video/mp4,video/quicktime,.mp4,.mov" multiple aria-label="Enviar arquivos para o acervo"></label><div class="upload-list" id="upload-progress"></div>',
    btn("Concluir", "close-modal", "", "primary"),
    true,
  );
}
document.addEventListener("click", async (ev) => {
  const page = ev.target.closest("[data-page]");
  if (page) {
    go(page.dataset.page);
    return;
  }
  const tab = ev.target.closest("[data-tab]");
  if (tab) {
    S.tab = tab.dataset.tab;
    renderPage();
    if (S.tab === "instagram") loadMedia();
    return;
  }
  const el = ev.target.closest("[data-action]");
  if (el) {
    try {
      await handle(el.dataset.action, el);
    } catch (e) {
      toast(e.message, true);
    }
    return;
  }
  const day = ev.target.closest("[data-date]");
  if (day) {
    openComposer(null, day.dataset.date);
    return;
  }
  if (ev.target.classList.contains("modal-backdrop")) closeModal();
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "caption" || ev.target.id === "hashtags")
    updatePreview();
  if (ev.target.id === "post-search") {
    S.search = ev.target.value;
    const start = ev.target.selectionStart;
    renderPage();
    const input = $("#post-search");
    input.focus();
    input.setSelectionRange(start, start);
  }
});
document.addEventListener("change", async (ev) => {
  if (ev.target.id === "account-switch") {
    S.account = ev.target.value;
    S.insights = null;
    S.media = [];
    try {
      await refreshData();
      renderShell();
    } catch (e) {
      toast(e.message, true);
    }
  }
  if (ev.target.id === "video-input") await filesSelected([...ev.target.files]);
  if (ev.target.id === "library-input")
    await filesSelected([...ev.target.files], true);
  if (ev.target.id === "composer-account")
    $("#preview-username").textContent =
      S.boot.accounts.find((a) => a.id === ev.target.value)?.username || "";
});
document.addEventListener("dragover", (ev) => {
  if (ev.target.closest(".dropzone")) {
    ev.preventDefault();
    ev.target.closest(".dropzone").classList.add("dragover");
  }
});
document.addEventListener("dragleave", (ev) =>
  ev.target.closest(".dropzone")?.classList.remove("dragover"),
);
document.addEventListener("drop", (ev) => {
  const zone = ev.target.closest(".dropzone");
  if (zone) {
    ev.preventDefault();
    zone.classList.remove("dragover");
    filesSelected([...ev.dataTransfer.files], !S.composer);
  }
});
document.addEventListener("keydown", (ev) => {
  if ($("dialog[open]")) return;
  if (ev.key === "Escape") {
    setMenu(false);
    closeModal();
  }
  if (ev.key === "Enter" && ev.target.matches("[data-date]"))
    openComposer(null, ev.target.dataset.date);
  if (
    ev.key === "Tab" &&
    ($(".modal") || document.body.classList.contains("menu-open"))
  ) {
    const focusable = $$(
      'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]',
      $(".modal") || $(".sidebar"),
    );
    if (!focusable.length) return;
    const first = focusable[0],
      last = focusable.at(-1);
    if (ev.shiftKey && document.activeElement === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault();
      first.focus();
    }
  }
});
async function init() {
  try {
    S.boot = await request("/api/bootstrap");
    S.account = S.boot.accounts[0]?.id || null;
    await refreshData();
    if (new URLSearchParams(location.search).get("connected")) {
      sessionStorage.setItem("lumen-entered", "1");
      history.replaceState(null, "", "/#overview");
      toast("Instagram conectado. Bem-vindo ao seu estúdio.");
    }
    if (location.search.includes("connection=denied"))
      toast(
        "A autorização foi cancelada. Você pode conectar novamente quando quiser.",
      );
    const initial = location.hash.slice(1);
    if (
      initial ||
      S.boot.accounts.length ||
      sessionStorage.getItem("lumen-entered")
    ) {
      S.page = [
        "overview",
        "calendar",
        "content",
        "library",
        "analytics",
        "accounts",
        "settings",
        "ai",
      ].includes(initial)
        ? initial
        : "overview";
      renderShell();
    } else renderLogin();
  } catch (e) {
    if (e.status === 401) {
      $("#app").innerHTML =
        '<main class="boot">' +
        brand() +
        '<h2>Seu estúdio espera por você.</h2><p class="muted">Entre para acessar seu espaço com segurança.</p><a class="btn btn-primary" href="/auth/login" target="_top">Entrar no estúdio</a></main>';
    } else {
      $("#app").innerHTML =
        '<main class="boot">' +
        brand() +
        '<h2>Estamos preparando seu espaço.</h2><p class="muted">' +
        esc(e.message) +
        '</p><button class="btn btn-primary" onclick="location.reload()">Tentar novamente</button></main>';
    }
  }
}
init();
setInterval(async () => {
  if (!S.boot || document.hidden) return;
  try {
    const ev = await request("/api/events");
    const fresh = ev.data.filter(
      (e) => !S.events.some((old) => old.id === e.id),
    );
    S.events = ev.data;
    fresh.slice(0, 3).forEach((e) => toast(e.message, e.kind === "error"));
    const p = await request(
      "/api/posts" + (S.account ? "?account=" + S.account : ""),
    );
    const changed = JSON.stringify(p.data) !== JSON.stringify(S.posts);
    S.posts = p.data;
    if (
      (changed || S.posts.some((x) => x.batch_id)) &&
      !S.composer &&
      !$(".modal") &&
      $("#page-content")
    )
      renderPage();
  } catch {}
}, 5000);
