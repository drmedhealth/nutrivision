import { expect, test, type Page } from "@playwright/test";

/** Disable WebGL for flows that don't test 3D (headless software GL is slow). */
async function disable3D(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "nutrivision.settings.v1",
      JSON.stringify({ state: { demoMode: true, quality: "off" }, version: 1 }),
    );
  });
}

test.describe("NutriVision smoke", () => {
  test("home page loads with hero, disclaimer and no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Snap a meal");
    await expect(page.getByText(/Estimates only\. Not medical advice\./).first()).toBeVisible();
    expect(errors.filter((e) => !/WebGL|GPU|three/i.test(e))).toEqual([]);
  });

  test("demo mode analyses a sample meal and saves it to the log", async ({ page }) => {
    await disable3D(page);
    await page.goto("/analyze/");
    await page.getByRole("button", { name: /Salmon power bowl/ }).click();
    await expect(page.getByRole("heading", { name: /Salmon, quinoa/ })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText("Meal score for your profile")).toBeVisible();
    await page.getByRole("button", { name: "Save to log" }).click();
    await expect(page.getByText("Saved to today's log")).toBeVisible();
    await page.goto("/dashboard/");
    await expect(page.getByRole("list", { name: "Today's meals" })).toContainText("Salmon, quinoa");
  });

  test("settings drawer opens and shows BYOK providers", async ({ page }) => {
    await disable3D(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Open settings" }).click();
    const dialog = page.getByRole("dialog", { name: "Settings" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("radio", { name: /Anthropic/ })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /Test connection/ })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /Clear keys/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("theme toggle switches between light and dark", async ({ page }) => {
    await disable3D(page);
    await page.goto("/");
    await page.getByRole("radio", { name: "Light theme" }).first().click();
    await expect(page.locator("html")).toHaveClass(/light/);
    await page.getByRole("radio", { name: "Dark theme" }).first().click();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });
});
