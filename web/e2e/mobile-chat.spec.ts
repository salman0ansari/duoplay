import { expect, test, type Page } from "@playwright/test";

test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
});

async function join(a: Page, b: Page) {
  await a.goto("/");
  await a.tap("[data-id=ludo]");
  await a.fill("[name=nick]", "One");
  await a.tap("dialog form button");
  await a.waitForSelector("#board.ludoBoard");
  await b.goto(a.url());
  await b.fill("[name=nick]", "LongPlayerNameHere");
  await b.click("dialog form button");
  await Promise.all([a.waitForSelector("#pause"), b.waitForSelector("#pause")]);
}
async function send(page: Page, text: string) {
  await page.fill("#chat textarea", text);
  await page.click("#chat .sendMessage");
}

test("mobile chat keeps drafts and its composer in the visible viewport", async ({
  page: a,
  browser,
}) => {
  const b = await browser.newPage();
  await join(a, b);
  await a.tap("#bubble");
  await a.tap(".sheetHandle");
  await expect(a.locator("#chat")).toHaveClass("expanded");
  await a.tap(".sheetHandle");
  await expect(a.locator("#chat")).toBeVisible();
  await expect(a.locator("#chat")).not.toHaveClass("expanded");
  const input = a.locator("#chat textarea");
  const draft = "first line\nsecond line";
  await input.fill(draft);
  // Safari can pan the visible area without resizing the layout viewport.
  await a.evaluate(() => {
    const view = window.visualViewport!;
    Object.defineProperties(view, {
      height: { configurable: true, value: 320 },
      offsetTop: { configurable: true, value: 80 },
    });
    view.dispatchEvent(new Event("resize"));
    view.dispatchEvent(new Event("scroll"));
  });
  for (const selector of ["#log", "#chat textarea", "#chat .sendMessage"]) {
    const box = await a.locator(selector).boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(80);
    expect(box!.y + box!.height).toBeLessThanOrEqual(400);
  }
  await a.tap("#closeChat");
  await a.tap("#bubble");
  await expect(input).toHaveValue(draft);
  await a.tap(".sendMessage");
  await expect(b.locator("#log .messageText")).toHaveText(draft);
  await a.evaluate(() => {
    const view = window.visualViewport!;
    Reflect.deleteProperty(view, "height");
    Reflect.deleteProperty(view, "offsetTop");
    view.dispatchEvent(new Event("resize"));
  });
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [390, 844],
  ]) {
    await a.setViewportSize({ width, height });
    await expect(input).toBeInViewport({ ratio: 1 });
    await expect
      .poll(() =>
        a.locator("#chat").evaluate((el) => el.scrollWidth - el.clientWidth),
      )
      .toBe(0);
    await expect(a.locator(".sendMessage")).toBeInViewport({ ratio: 1 });
  }
  await a.touchscreen.tap(340, 75);
  await expect(a.locator("#chat")).toBeHidden();
  await expect(a.locator("#pause")).toHaveText("Pause");
  await b.close();
});

test("reading older messages does not steal focus or acknowledge unseen messages", async ({
  page: a,
  browser,
}) => {
  const b = await browser.newPage();
  await join(a, b);
  await a.tap("#bubble");
  await b.click("#bubble");
  for (let i = 0; i < 7; i++)
    await send(b, "Message " + i + " · " + "long line ".repeat(18));
  await expect(a.locator("#log .theirs")).toHaveCount(7);
  await expect(b.locator(".tick").last()).toHaveAttribute("aria-label", "Seen");
  await a.locator("#log").evaluate((el) => {
    el.scrollTop = 0;
  });
  await expect(a.locator(".jumpLatest")).toBeVisible();
  await send(b, "New message");
  await expect(a.locator(".jumpLatest")).toHaveText("1");
  await expect(a.locator("textarea")).not.toBeFocused();
  expect(await a.locator("#log").evaluate((el) => el.scrollTop)).toBe(0);
  await expect(b.locator(".tick").last()).toHaveAttribute(
    "aria-label",
    "Delivered",
  );
  await a.tap(".jumpLatest");
  await expect(b.locator(".tick").last()).toHaveAttribute("aria-label", "Seen");
  await expect(a.locator("#log .theirs").last()).toBeInViewport();
  await Promise.all([send(a, "One here"), send(b, "Two here")]);
  for (const p of [a, b])
    await expect(p.locator("#log .messageText")).toHaveCount(10);
  await b.close();
});
