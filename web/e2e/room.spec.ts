import { test, expect } from "@playwright/test";

test("two seats can open all 54 games in one room", async ({
  browser,
  page: a,
}) => {
  const b = await browser.newPage({ viewport: { width: 390, height: 844 } });
  for (const page of [a, b])
    await page.emulateMedia({ reducedMotion: "reduce" });
  const errors: string[] = [];
  for (const page of [a, b])
    page.on("pageerror", (e) => errors.push(e.message));
  await a.goto("/");
  await expect(a.locator(".card")).toHaveCount(54);
  const ids = await a
    .locator(".card")
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-id")!));
  await a.click("[data-id=cricket]");
  await a.fill("[name=nick]", "One");
  await a.click("dialog form button");
  await a.waitForSelector("#board");
  const url = a.url();
  await b.goto(url);
  await b.fill("[name=nick]", "Two");
  await b.click("dialog form button");
  await b.waitForSelector("#board");
  for (const id of [
    "cricket",
    ...ids.filter((id) => !["ludo", "cricket"].includes(id)),
    "ludo",
  ]) {
    if (id !== "cricket") {
      await a.click("#switch");
      const pick = a.locator('[data-game="' + id + '"]');
      const name = await pick.innerText();
      await pick.click();
      await a.click("#suggest");
      await b.click("#accept");
      for (const p of [a, b])
        await expect(p.locator(".roomtitle h2")).toHaveText(name);
    }
    if (["archery", "badminton", "racing", "snake", "blocks"].includes(id)) {
      await Promise.all(
        [a, b].map((p) =>
          p.getByRole("button", { name: "Ready", exact: true }).click(),
        ),
      );
      await expect(a.locator("#board canvas")).toBeAttached();
    }
    if (id === "cricket" || id === "penalty") {
      await a.click(".picks button");
      await b.click(".picks button");
      await a.waitForSelector(".choices");
    }
    if (id === "charades") {
      for (const p of [a, b])
        await p.getByText("Mode · direct video", { exact: false }).click();
      await a.getByText("Share camera", { exact: false }).click();
      await b.getByText("Watch partner", { exact: false }).click();
      await expect
        .poll(() =>
          b
            .locator(".relay")
            .evaluate((el: HTMLImageElement) => el.naturalWidth),
        )
        .toBeGreaterThan(0);
    }
    if (id === "jigsaw") {
      await a
        .locator("input[type=file]")
        .setInputFiles("public/assets/covers/ludo.webp");
      await expect(b.locator(".four button").first()).toHaveCSS(
        "background-image",
        /data:image\/jpeg/,
      );
    }
    expect(a.url()).toBe(url);
    await expect(a.locator("#board")).toBeVisible();
  }
  await expect(a.locator("#board.ludoBoard .pawn")).toHaveCount(8);
  await expect(a.locator("#pause")).toBeVisible();
  await a.click("#bubble");
  await a.fill("#chat textarea", "hello");
  await a.click("#chat button[type=submit]");
  await expect(b.locator("#log")).toContainText("hello");
  expect(errors).toEqual([]);
  await b.close();
});

test("a chess move reaches both seats and survives a reload", async ({
  page: a,
  browser,
}) => {
  const b = await browser.newPage();
  await a.goto("/");
  await a.click("[data-id=chess]");
  await a.fill("[name=nick]", "White");
  await a.click("dialog form button");
  await a.waitForSelector("#board [aria-label=e2]");
  await b.goto(a.url());
  await b.fill("[name=nick]", "Black");
  await b.click("dialog form button");
  await b.waitForSelector("#board [aria-label=e2]");
  await expect(a.locator(".players")).toContainText("Black");
  const first = (await a.locator("#board [aria-label=e2]").isEnabled()) ? a : b;
  await first.click("#board [aria-label=e2]");
  await first.click("#board [aria-label=e4]");
  for (const p of [a, b])
    await expect(p.locator("#board [aria-label=e4]")).toHaveText("♟");
  await a.reload();
  await expect(a.locator("#board [aria-label=e4]")).toHaveText("♟");
  await b.close();
});
test("theme persists and the installed lobby opens offline", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "light", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".card")).toHaveCount(54);
  await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
  await context.setOffline(false);
});

test("Ludo keeps the original controls, pauses by agreement and resumes", async ({
  page: a,
  browser,
}) => {
  const b = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await a.goto("/");
  await a.click("[data-id=ludo]");
  await a.fill("[name=nick]", "One");
  await a.click("dialog form button");
  await a.waitForSelector("#board.ludoBoard .pawn");
  await b.goto(a.url());
  await b.fill("[name=nick]", "Two");
  await b.click("dialog form button");
  await b.waitForSelector("#pause");
  for (const p of [a, b]) {
    await expect(p.locator("#board .pawn")).toHaveCount(8);
    await expect(p.locator(".roomactions")).toHaveCount(0);
    await expect(p.locator("#sound")).toBeVisible();
    await p.click("#sound", { timeout: 3000 });
  }
  await a.click("#pause");
  await expect(b.locator("#pause")).toHaveText("Accept pause");
  await b.click("#pause");
  await expect(a.locator(".panel")).toHaveText("Game paused");
  await a.click("#pause");
  await expect(a.locator("#pause")).toHaveText("Pause");
  const mover = (await a.locator(".rollDice").isEnabled()) ? a : b;
  await expect(a.locator(".cube")).toHaveAttribute("aria-label", "Die –");
  const waiting = mover === a ? b : a;
  await expect(mover.locator(".rollDice")).toContainText("Tap to roll");
  await expect(mover.locator(".rollArrow")).toBeVisible();
  await expect(waiting.locator(".rollDice")).toBeDisabled();
  await expect(waiting.locator(".rollArrow")).toHaveCount(0);
  await mover.click("#bubble");
  await mover.click(".chatTurn");
  await expect(mover.locator("#chat")).toBeHidden();
  await expect(mover.locator(".rollDice")).toBeEnabled();
  await mover.locator(".dicePrompt").click();
  await expect(a.locator(".cube")).toHaveAttribute("aria-label", /Die [1-6]/);
  if ((await a.locator(".cube").getAttribute("aria-label")) === "Die 6") {
    await expect(mover.locator(".dicePrompt")).toContainText("Choose a pawn");
    await mover.locator("button.pawn").first().click();
    await expect(mover.locator(".dicePrompt")).toContainText("Roll again");
  } else {
    await expect(waiting.locator(".dicePrompt")).toContainText("Tap to roll");
  }
  await b.close();
});
test("live controls use the negotiated binary format", async ({
  page: a,
  browser,
}) => {
  const b = await browser.newPage();
  const packets: Buffer[] = [];
  a.on("websocket", (socket) =>
    socket.on("framesent", ({ payload }) => {
      if (Buffer.isBuffer(payload)) packets.push(payload);
    }),
  );
  await a.goto("/");
  await a.click("[data-id=pingpong]");
  await a.fill("[name=nick]", "One");
  await a.click("dialog form button");
  await a.waitForSelector("#board.pingpong svg");
  await b.goto(a.url());
  await b.fill("[name=nick]", "Two");
  await b.click("dialog form button");
  for (const p of [a, b])
    await p.getByRole("button", { name: "Ready", exact: true }).click();
  await expect(a.locator(".panel")).not.toContainText("Both players tap Ready");
  await a.click("#board svg");
  await expect
    .poll(() => packets.some((p) => p.length === 15 && p.readUInt8(0) === 1))
    .toBeTruthy();
  await b.close();
});
