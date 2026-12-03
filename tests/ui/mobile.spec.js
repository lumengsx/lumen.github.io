import { test, expect } from "@playwright/test";
const boot = {
  user: { name: "Teste", email: "test@example.com" },
  accounts: [
    {
      id: "a",
      username: "test",
      expires_at: Date.now() + 86400000,
      profile: { followers_count: 2881, media_count: 2 },
    },
  ],
  readiness: {
    instagram: true,
    storage: true,
    media: true,
    scheduler: true,
    ai: false,
  },
  redirect_uri: "http://127.0.0.1:4173/auth/instagram/callback",
};
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => console.log("BROWSER ERROR", error.message));
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    let data = { data: [] };
    if (path === "/api/bootstrap") data = boot;
    if (path === "/api/accounts/sync")
      data = {
        profile: boot.accounts[0].profile,
        fetched_at: Date.now(),
        stale: false,
      };
    if (path === "/api/posts/batch") data = { ids: ["p1", "p2"] };
    await route.fulfill({ json: data });
  });
  await page.goto("/");
  await expect(page.locator(".shell")).toBeVisible();
});
test("mobile drawer scrolls independently, closes outside and on navigation", async ({
  page,
}) => {
  await page.evaluate(() => window.scrollTo(0, 200));

  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(
    page.getByRole("button", { name: "Fechar menu", exact: true }).last(),
  ).toBeVisible();
  await expect(page.locator("body")).toHaveClass(/menu-open/);
  expect(
    await page.locator("body").evaluate((x) => getComputedStyle(x).position),
  ).toBe("fixed");
  const drawer = page.locator(".sidebar");
  const metrics = await drawer.evaluate((x) => ({
    height: x.clientHeight,
    scroll: x.scrollHeight,
  }));
  expect(metrics.scroll).toBeGreaterThan(metrics.height);
  await drawer.evaluate((x) => (x.scrollTop = x.scrollHeight));
  await expect(
    drawer.getByRole("button", { name: "Configurações", exact: true }),
  ).toBeVisible();
  await drawer
    .getByRole("button", { name: "Configurações", exact: true })
    .click();
  await expect(page.locator("body")).not.toHaveClass(/menu-open/);
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.mouse.click(375, 200);
  await expect(page.locator("body")).not.toHaveClass(/menu-open/);
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).not.toHaveClass(/menu-open/);
});
test("wizard reaches review with real progress callback and custom schedules", async ({
  page,
}) => {
  await page.evaluate(() => {
    window.lumenBlobUpload = async (path, file, progress) => {
      progress({ loaded: file.size, total: file.size, percentage: 100 });
      return { pathname: path };
    };
  });
  await page.route("**/api/uploads/prepare", (route) =>
    route.fulfill({
      json: { id: crypto.randomUUID(), pathname: "lumen/test" },
    }),
  );
  await page.route("**/api/uploads/complete", (route) =>
    route.fulfill({ json: { id: crypto.randomUUID() } }),
  );
  await page
    .getByRole("button", { name: "Nova publicação", exact: true })
    .click();
  await page.getByRole("button", { name: "Publicação em lote" }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.locator("#batch-files").setInputFiles([
    {
      name: "a.mp4",
      mimeType: "video/mp4",
      buffer: Buffer.from("video fixture"),
    },
    {
      name: "b.mp4",
      mimeType: "video/mp4",
      buffer: Buffer.from("video fixture"),
    },
  ]);
  await expect(page.locator(".sequence-item")).toHaveCount(2);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Enviar / tentar novamente" }).click();
  await expect(page.locator("#batch-caption")).toBeVisible();
  await page.locator("#batch-caption").fill("Legenda de teste");
  await page
    .getByRole("button", { name: "Aplicar legenda e comentário a todos" })
    .click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.locator("#batch-schedule .sequence-item")).toHaveCount(2);
  await page.locator("#batch-mode").selectOption("sequence");
  await page.locator("#batch-interval").selectOption("60");
  await expect(page.locator("#batch-schedule .sequence-item")).toHaveCount(2);
  await page.getByRole("button", { name: "Confirmar cronograma" }).click();
  await expect(page.locator(".modal")).toHaveCount(0);
  await expect(page.locator(".toast").last()).toContainText("Lote salvo");
});
test("no horizontal overflow and details action is reachable", async ({
  page,
}) => {
  await page.route("**/api/media?*", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: "m",
            caption: "Teste",
            media_type: "IMAGE",
            media_url: "https://example.com/image.jpg",
            timestamp: new Date().toISOString(),
            like_count: 0,
            comments_count: 0,
          },
        ],
        fetched_at: Date.now(),
      },
    }),
  );
  await page.locator('.mobile-nav [data-page="content"]').click();
  await page.locator('[data-tab="instagram"]').click();
  await expect(
    page.getByRole("button", { name: "Ver detalhes" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("detail modal shows real zero, unavailable metrics and comment replies", async ({
  page,
}) => {
  await page.route("**/api/media?*", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: "m",
            media_type: "VIDEO",
            caption: "Legenda completa",
            timestamp: new Date().toISOString(),
          },
        ],
        fetched_at: Date.now(),
      },
    }),
  );
  await page.route("**/api/media/details?*", (route) =>
    route.fulfill({
      json: {
        media: {
          id: "m",
          media_type: "VIDEO",
          caption: "Legenda completa",
          timestamp: new Date(Date.now() - 300000).toISOString(),
          like_count: 0,
          comments_count: 1,
          permalink: "https://www.instagram.com/p/test/",
        },
        metrics: { views: 100, reach: null, shares: 3, saved: null },
        fetched_at: Date.now(),
      },
    }),
  );
  await page.route("**/api/comments?*", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: "c",
            username: "comentador",
            text: "Comentário real na fixture",
            timestamp: new Date().toISOString(),
          },
        ],
        fetched_at: Date.now(),
      },
    }),
  );
  let action = null;
  await page.route("**/api/comments/action", async (route) => {
    action = route.request().postDataJSON();
    await route.fulfill({ json: { id: "response" } });
  });
  await page.locator('.mobile-nav [data-page="content"]').click();
  await page.locator('[data-tab="instagram"]').click();
  await page.getByRole("button", { name: "Ver detalhes" }).click();
  await expect(page.locator(".detail-stats")).toContainText("Indisponível");
  await expect(page.locator("[data-elapsed]")).toContainText(
    "Publicado há 5 minutos",
  );
  await expect(page.locator(".real-comment")).toContainText("@comentador");
  await page.getByRole("button", { name: "Responder", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Resposta", exact: true })
    .fill("Resposta do titular");
  await page
    .getByRole("button", { name: "Enviar resposta", exact: true })
    .click();
  await expect.poll(() => action?.message).toBe("Resposta do titular");
  expect(action.action).toBe("reply");
});
test("responsive layouts remain within the viewport and X closes drawer", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 568],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page
      .locator(
        width <= 740
          ? '.mobile-nav [data-page="content"]'
          : '.sidebar [data-page="content"]',
      )
      .click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.locator(".sidebar-close").click();
  await expect(page.locator("body")).not.toHaveClass(/menu-open/);
});

test("all four batch modes preview exact shared timestamps, one-minute slots and preserve individual times when reordered", async ({
  page,
}) => {
  await page.evaluate(() => {
    startBatch();
    B.step = 5;
    B.baseTime = Date.now();
    B.items = Array.from({ length: 6 }, (_, i) => ({
      file: { name: "video" + i + ".mp4" },
      id: "u" + i,
      url: "",
      caption: "Reel " + i,
    }));
    drawBatch();
  });
  await expect(page.locator("#batch-mode")).toHaveValue("now");
  await page.locator("#batch-mode").selectOption("together");
  await page.locator("#batch-start").selectOption("10");
  const shared = await page.evaluate(() => B.items.map(batchTime));
  expect(new Set(shared).size).toBe(1);
  expect(shared[0]).toBeGreaterThan(Date.now() + 590000);
  await page.locator("#batch-mode").selectOption("sequence");
  await page.locator("#batch-interval").selectOption("1");
  const sequence = await page.evaluate(() => B.items.map(batchTime));
  expect(sequence[1] - sequence[0]).toBe(60000);
  await page.locator("#batch-mode").selectOption("individual");
  await page.locator('[data-batch-time="0"]').fill("2027-01-04T15:00");
  const individual = await page.evaluate(() => B.items[0].time);
  await page.locator('[data-action="batch-down"][data-index="0"]').click();
  expect(await page.evaluate(() => B.items[1].time)).toBe(individual);
});

test("gallery cover can be cropped, shared, overridden, removed and kept with the video after reorder", async ({
  page,
}) => {
  await page.evaluate(() => {
    window.lumenBlobUpload = async (path, file, progress) => {
      if (file.type !== "image/jpeg") throw Error("JPEG required");
      progress({ loaded: file.size, percentage: 100 });
    };
    startBatch();
    B.step = 4;
    B.items = [0, 1].map((i) => ({
      file: { name: "video" + i + ".mp4" },
      id: "u" + i,
      url: "",
    }));
    drawBatch();
  });
  let count = 0;
  await page.route("**/api/uploads/prepare", (r) =>
    r.fulfill({
      json: { id: "cover" + ++count, pathname: "lumen/cover" + count },
    }),
  );
  await page.route("**/api/uploads/complete", (r) =>
    r.fulfill({ json: { id: JSON.parse(r.request().postData()).id } }),
  );
  const image = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 120;
    c.height = 240;
    c.getContext("2d").fillRect(0, 0, 120, 240);
    return c.toDataURL("image/png").split(",")[1];
  });
  const file = {
    name: "capa.png",
    mimeType: "image/png",
    buffer: Buffer.from(image, "base64"),
  };
  await page.locator('[data-cover-file="shared"]').setInputFiles(file);
  await expect(page.locator("dialog canvas")).toBeVisible();
  await page.locator('[data-crop="zoom"]').fill("1.5");
  await page.getByRole("button", { name: "Salvar capa", exact: true }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  expect(await page.evaluate(() => B.cover.id)).toBe("cover1");
  await page.locator("details").first().locator("summary").click();
  await page.locator('[data-cover-file="0"]').setInputFiles(file);
  await page.getByRole("button", { name: "Salvar capa", exact: true }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.locator('[data-action="batch-down"][data-index="0"]').click();
  expect(await page.evaluate(() => B.items[1].cover.id)).toBe("cover2");
  await page.getByRole("button", { name: "Voltar", exact: true }).click();
  await page.locator("details").nth(1).locator("summary").click();
  await page.locator('[data-action="cover-remove"][data-target="1"]').click();
  expect(await page.evaluate(() => B.items[1].coverRemoved)).toBe(true);
});

test("frame selector uses a decoded video frame and Escape leaves the batch open", async ({
  page,
}) => {
  const { readFile } = await import("node:fs/promises");
  const bytes = (await readFile("tests/fixtures/frame.webm")).toString(
    "base64",
  );
  await page.evaluate((b64) => {
    const bytes = Uint8Array.from(atob(b64), (x) => x.charCodeAt(0));
    startBatch();
    B.step = 4;
    B.items = [
      {
        file: { name: "frame.mp4" },
        id: "u0",
        url: URL.createObjectURL(new Blob([bytes], { type: "video/webm" })),
      },
    ];
    drawBatch();
  }, bytes);
  await page.locator("details summary").click();
  await page.locator('[data-action="cover-frame"][data-target="0"]').click();
  await expect
    .poll(() => page.locator("dialog video").evaluate((v) => v.videoWidth))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Usar este quadro" }).click();
  await expect(page.locator("dialog canvas")).toBeVisible();
  expect(
    await page
      .locator("dialog canvas")
      .evaluate((c) => c.getContext("2d").getImageData(0, 0, 1, 1).data[1]),
  ).toBeGreaterThan(40);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(page.locator("#batch-caption")).toBeVisible();
});

test("mobile publication cards expose bulk actions and live batch states without overflow", async ({
  page,
}) => {
  const posts = Array.from({ length: 6 }, (_, i) => ({
    id: "p" + i,
    caption: "Vídeo " + i,
    hashtags: "",
    first_comment: "Comentário",
    status: i === 0 ? "processing" : "scheduled",
    stage: i === 0 ? "meta_processing" : "waiting",
    scheduled_at: Date.now() + 600000,
    created_at: Date.now(),
    batch_id: "b",
    comment_status: "pending",
  }));
  await page.route("**/api/posts?*", (r) =>
    r.fulfill({ json: { data: posts } }),
  );
  await page.route("**/api/posts", (r) => r.fulfill({ json: { data: posts } }));
  let action;
  await page.route("**/api/posts/actions", (r) => {
    action = r.request().postDataJSON();
    return r.fulfill({
      json: { results: action.ids.map((id) => ({ id, ok: true })) },
    });
  });
  await page.evaluate(async () => {
    await refreshData();
    go("content");
  });
  await expect(page.locator(".batch-monitor")).toContainText("6 vídeos");
  await page.locator("[data-select-all]").check();
  await page
    .getByRole("button", { name: "Publicar selecionadas agora", exact: true })
    .click();
  expect(action.ids).toHaveLength(6);
  expect(action.action).toBe("now");
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 700 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect(
      page.getByRole("button", { name: "Reagendar selecionadas", exact: true }),
    ).toBeVisible();
  }
});

test("stored JPEG covers render as images and cannot be selected as Reel videos", async ({
  page,
}) => {
  await page.evaluate(() => {
    S.uploads = [
      {
        id: "cover",
        name: "capa.jpg",
        mime: "image/jpeg",
        size: 100,
        created_at: Date.now(),
      },
    ];
    go("library");
  });
  await expect(page.locator(".file-card img")).toBeVisible();
  await expect(page.locator(".file-card video")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Criar publicação", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Excluir arquivo", exact: true }),
  ).toBeVisible();
});
