import { test, expect } from "@playwright/test";

test("two seats can open all 34 games in one room", async ({
  browser,
  page: a,
}) => {
  const b = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors: string[] = [];
  for (const page of [a, b])
    page.on("pageerror", (e) => errors.push(e.message));
  await a.goto("/");
  await expect(a.locator(".card")).toHaveCount(34);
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
  await a.fill("#chat input", "hello");
  await a.click("#chat form button");
  await expect(b.locator("#log")).toContainText("hello");
  expect(errors).toEqual([]);
  await b.close();
});
