import { expect, test, type Page } from "@playwright/test";

/**
 * Demo mode, 3D off (headless software GL is slow), metric units and
 * onboarding already done, so flows that don't test those features start on a
 * clean page. `units: null` leaves units unsaved so the locale default applies.
 */
async function setup(
  page: Page,
  opts: { onboarded?: boolean; units?: "metric" | "imperial" | null } = {},
) {
  const onboarded = opts.onboarded ?? true;
  const units = opts.units === undefined ? "metric" : opts.units;
  await page.addInitScript(
    ([done, u]) => {
      localStorage.setItem(
        "nutrivision.settings.v1",
        JSON.stringify({
          state: { demoMode: true, quality: "off", ...(u ? { units: u } : {}) },
          version: 1,
        }),
      );
      if (done)
        localStorage.setItem(
          "nutrivision.profile.v1",
          JSON.stringify({ state: { onboardingDone: true }, version: 1 }),
        );
    },
    [onboarded, units] as const,
  );
}

test.describe("NutriVision smoke", () => {
  test("home page loads with hero, disclaimer and no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await setup(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Snap a meal");
    await expect(page.getByText(/Estimates only\. Not medical advice\./).first()).toBeVisible();
    expect(errors.filter((e) => !/WebGL|GPU|three/i.test(e))).toEqual([]);
  });

  test("first run shows onboarding and can save a quick profile", async ({ page }) => {
    await setup(page, { onboarded: false });
    await page.goto("/");
    const dialog = page.getByRole("dialog", { name: "Welcome to NutriVision" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /Get started/ }).click();
    await page.getByRole("button", { name: /Save and continue/ }).click();
    await page.getByRole("button", { name: /Use the demo/ }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await page.goto("/dashboard/");
    await expect(page.getByText("Using a default profile")).toBeHidden();
  });

  test.describe("in a US browser", () => {
    test.use({ locale: "en-US" });

    test("onboarding defaults to imperial and stores the metric equivalent", async ({ page }) => {
      await setup(page, { onboarded: false, units: null });
      await page.goto("/");
      await page
        .getByRole("dialog", { name: "Welcome to NutriVision" })
        .getByRole("button", { name: /Get started/ })
        .click();
      const units = page.getByRole("radiogroup", { name: "Units" });
      await expect(units.getByRole("radio", { name: /Imperial/ })).toHaveAttribute(
        "aria-checked",
        "true",
      );
      await page.getByLabel("Height, feet").fill("5");
      await page.getByLabel("Height, inches").fill("10");
      await page.getByLabel("Weight (lb)").fill("180");
      await page.getByRole("button", { name: /Save and continue/ }).click();
      await page.getByRole("button", { name: /Use the demo/ }).click();
      await expect(page.getByRole("dialog")).toBeHidden();

      const stored = await page.evaluate(() => ({
        profile: JSON.parse(localStorage.getItem("nutrivision.profile.v1") ?? "{}").state?.profile,
        units: JSON.parse(localStorage.getItem("nutrivision.settings.v1") ?? "{}").state?.units,
      }));
      expect(stored.units).toBe("imperial");
      expect(stored.profile.heightCm).toBe(177.8); // 70 in × 2.54
      expect(stored.profile.weightKg).toBe(81.65); // 180 lb × 0.45359237

      // The profile page reads the same values back in ft/in and lb.
      await page.goto("/profile/");
      await expect(page.getByLabel("Height, feet")).toHaveValue("5");
      await expect(page.getByLabel("Height, inches")).toHaveValue("10");
      await expect(page.getByLabel("Weight (lb)")).toHaveValue("180");
      await page.getByRole("radio", { name: /Metric/ }).click();
      await expect(page.getByLabel("Height (cm)")).toHaveValue("177.8");
      await expect(page.getByLabel("Weight (kg)")).toHaveValue("81.7");
    });
  });

  test("demo mode analyzes a sample meal and saves it to the log", async ({ page }) => {
    await setup(page);
    await page.goto("/analyze/");
    await page.getByRole("button", { name: /Salmon power bowl/ }).click();
    await expect(page.getByRole("heading", { name: /Salmon, quinoa/ })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText("Meal score for your profile")).toBeVisible();
    await expect(page.getByText("Using a default profile").first()).toBeVisible();
    await page.getByRole("button", { name: "Save to log" }).click();
    await expect(page.getByText("Saved to today's log")).toBeVisible();
    await page.goto("/dashboard/");
    await expect(page.getByRole("list", { name: "Today's meals" })).toContainText("Salmon, quinoa");
  });

  test("a meal can be logged by hand to a past day and edited from the log", async ({ page }) => {
    await setup(page);
    await page.goto("/analyze/");
    await page.getByRole("button", { name: /Log food by hand/ }).click();
    await expect(page.getByRole("heading", { name: "Log a meal by hand" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save to log" })).toBeDisabled();
    await page.getByRole("radio", { name: "Manual" }).click();
    await page.getByLabel("Food name").fill("Banana");
    await page.getByLabel("Portion (g)").fill("120");
    await page.getByLabel("Calories (kcal)").fill("89");
    await page.getByRole("button", { name: "Add item" }).click();
    await expect(page.getByText("Meal score for your profile")).toBeVisible();
    await page.getByLabel("Date & time").fill("2026-01-15T08:30");
    await page.getByRole("button", { name: "Save to log" }).click();
    await expect(page.getByText(/Saved to/)).toBeVisible();

    await page.goto("/dashboard/?day=2026-01-15");
    const list = page.getByRole("list", { name: /Meals on/ });
    await expect(list).toContainText("Banana");
    await list.getByRole("button", { name: "Edit Banana" }).click();
    const editor = page.getByRole("dialog", { name: "Edit meal" });
    await editor.getByLabel("Meal name").fill("Banana snack");
    await editor.getByRole("button", { name: "Save changes" }).click();
    await expect(list).toContainText("Banana snack");
    await page.getByRole("button", { name: "Next day" }).click();
    await expect(page).toHaveURL(/day=2026-01-16/);
  });

  test("settings drawer opens and shows BYOK providers and data controls", async ({ page }) => {
    await setup(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Open settings", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Settings" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("radio", { name: /Anthropic/ })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /Test connection/ })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /Clear keys/ })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /Export backup/ })).toBeVisible();
    await dialog.getByRole("button", { name: /Delete all my data/ }).click();
    const confirm = page.getByRole("alertdialog", { name: "Delete all my data?" });
    await expect(confirm.getByRole("button", { name: "Delete everything" })).toBeDisabled();
    await confirm.getByRole("button", { name: "Cancel" }).click();
    await expect(confirm).toBeHidden();
  });

  test("theme toggle switches between light and dark", async ({ page, isMobile }) => {
    test.skip(isMobile, "On phones the theme toggle lives in the menu");
    await setup(page);
    await page.goto("/");
    await page.getByRole("radio", { name: "Light theme" }).first().click();
    await expect(page.locator("html")).toHaveClass(/light/);
    await page.getByRole("radio", { name: "Dark theme" }).first().click();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });
});

test.describe("static pages", () => {
  test("privacy, terms and support pages render", async ({ page }) => {
    await setup(page);
    await page.goto("/privacy/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your data stays with you");
    await expect(page.getByText(/Render keeps standard/)).toBeVisible();

    await page.goto("/terms/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Terms of use");
    await expect(page.getByRole("heading", { name: "Accessibility statement" })).toBeVisible();

    await page.goto("/support/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Support NutriVision");
    await expect(page.getByText("bc1q9zzd3725w54uxh6wuty4cw2ua0myk8m42hr86t")).toBeVisible();
    await expect(page.getByText("0xDaE66ac4dB7FF14EE7ceEEBaAa6d5a916fB30E0d")).toBeVisible();
    await expect(page.getByText(/Forks may change them/)).toBeVisible();
    await expect(page.getByRole("link", { name: "GitHub Sponsors" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ko-fi" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Buy Me a Coffee" })).toBeVisible();
  });

  test("unknown routes show the branded 404 with noindex", async ({ page }) => {
    await setup(page);
    const res = await page.goto("/this-page-does-not-exist/");
    expect(res?.status()).toBe(404);
    await expect(page).toHaveTitle(/Page not found/);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute("content")));
    expect(robots.length).toBeGreaterThan(0);
    expect(robots.every((c) => c?.includes("noindex"))).toBe(true);
    await expect(page.getByRole("link", { name: "Go home" })).toBeVisible();
  });
});

test.describe("mobile 390px", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("no horizontal overflow; menu and mode badge are reachable", async ({ page }) => {
    await setup(page);
    for (const path of ["/", "/analyze/", "/dashboard/", "/support/"]) {
      await page.goto(path);
      await expect(page.locator("main")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0);
    }
    await expect(page.getByRole("button", { name: /AI mode: Demo/ })).toBeVisible();
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.getByRole("dialog", { name: "Menu" });
    await menu.getByRole("link", { name: "Privacy" }).click();
    await expect(page).toHaveURL(/\/privacy\/$/);
  });
});
