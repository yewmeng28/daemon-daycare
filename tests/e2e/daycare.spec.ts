import { expect, test, type Page } from "@playwright/test";

interface Pos {
  id: string;
  x: number;
  y: number;
  height: number;
}
declare global {
  interface Window {
    __daycare: { daemons(): Pos[] };
  }
}

const open = async (page: Page, query = "") => {
  await page.goto(`/?debug${query}`);
  await page.waitForFunction(() => window.__daycare?.daemons().length === 3);
};

/** tap a daemon by its current world position, mapped to screen pixels */
async function tapDaemon(page: Page, id: string) {
  const box = (await page.locator("canvas").boundingBox())!;
  const p = await page.evaluate((i) => window.__daycare.daemons().find((d) => d.id === i)!, id);
  const k = box.width / 768;
  await page.mouse.click(box.x + p.x * k, box.y + (p.y - p.height / 3) * k);
}
const need = (page: Page, name: string) => page.getByRole("progressbar", { name, exact: true }).getAttribute("aria-valuenow").then(Number);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => indexedDB.deleteDatabase("daemon-daycare"));
});

test("1-3: loads, renders the daycare and shows the three daemons", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("heading", { name: "Daemon Daycare" })).toBeVisible();
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  expect((await canvas.boundingBox())!.width).toBeGreaterThan(200);
  expect(await page.evaluate(() => window.__daycare.daemons().map((d) => d.id).sort())).toEqual(["d1", "d2", "d3"]);
});

test("4: a daemon can be selected and shows its profile", async ({ page }) => {
  await open(page);
  await tapDaemon(page, "d1");
  await expect(page.getByRole("complementary", { name: "Pak profile" })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Hunger" })).toBeVisible();
});

test("5-7: feeding consumes the item and restores hunger", async ({ page }) => {
  await open(page, "&select=d1");
  const berry = page.getByRole("button", { name: "Feed Sweet Berry" });
  await expect(berry).toContainText("×5");
  const before = await need(page, "Hunger");
  await berry.click();
  await expect(berry).toContainText("×4", { timeout: 25_000 }); // the daemon walks to the feeding station first
  await expect.poll(() => need(page, "Hunger"), { timeout: 10_000 }).toBeGreaterThan(before);
});

test("8: a daemon can be petted", async ({ page }) => {
  await open(page, "&select=d1");
  expect(await need(page, "Affection")).toBe(0);
  await page.getByRole("button", { name: "Pet" }).click();
  await expect.poll(() => need(page, "Affection")).toBeGreaterThan(0);
  await expect(page.getByText("enjoys the pets")).toBeVisible();
});

test("9: progress survives a reload", async ({ page }) => {
  await open(page, "&select=d1");
  await page.getByRole("button", { name: "Pet" }).click();
  await page.waitForTimeout(2500); // autosave is debounced
  await page.reload();
  await page.waitForFunction(() => window.__daycare?.daemons().length === 3);
  await tapDaemon(page, "d1");
  await expect.poll(() => need(page, "Affection")).toBeGreaterThan(0);
});

test("10: needs progress with elapsed time, including time spent closed", async ({ page }) => {
  await open(page, "&select=d1&speed=3600");
  const start = await need(page, "Hunger");
  await expect.poll(() => need(page, "Hunger"), { timeout: 10_000 }).toBeLessThan(start - 5);

  // pretend the game was closed for 8 hours: rewind the saved timestamp and reload
  await page.getByRole("button", { name: "Pet" }).click();
  await page.waitForTimeout(2500);
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("daemon-daycare");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction("saves", "readwrite");
          const store = tx.objectStore("saves");
          const get = store.get("main");
          get.onsuccess = () => {
            const save = JSON.parse(get.result);
            save.state.daemons.forEach((d: { needs: { hunger: number } }) => (d.needs.hunger = 90));
            save.state.lastSimulatedAt -= 8 * 3600_000;
            store.put(JSON.stringify(save), "main");
          };
          tx.oncomplete = () => resolve();
        };
      }),
  );
  await page.goto("/?debug&select=d1");
  await page.waitForFunction(() => window.__daycare?.daemons().length === 3);
  await expect(page.getByText(/Welcome back! You were away for 8h/)).toBeVisible();
  expect(await need(page, "Hunger")).toBeLessThan(90);
});
