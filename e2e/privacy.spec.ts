import { expect, test } from "@playwright/test";

const ANALYSIS = {
  meal_name: "Test toast",
  items: [
    {
      name: "Toast",
      estimated_portion_g: 60,
      nutrients: {
        calories: 160,
        protein_g: 5,
        carbs_g: 30,
        fat_g: 2,
        fiber_g: 2,
        sugar_g: 3,
        saturated_fat_g: 0.5,
        sodium_mg: 280,
        potassium_mg: 70,
        phosphorus_mg: 60,
        cholesterol_mg: 0,
        calcium_mg: 40,
        iron_mg: 1.5,
        vitamin_c_mg: 0,
        folate_mcg: 30,
      },
      confidence: 0.9,
      glycemic_index: 70,
      food_group: "grain",
    },
  ],
  overall_confidence: 0.9,
  swap_suggestions: [],
  notes: "",
};

test("uploaded photos are re-encoded without EXIF (GPS) before reaching the provider", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "nutrivision.settings.v1",
      JSON.stringify({
        state: { demoMode: false, quality: "off", activeProvider: "ollama" },
        version: 1,
      }),
    );
    localStorage.setItem(
      "nutrivision.profile.v1",
      JSON.stringify({ state: { onboardingDone: true }, version: 1 }),
    );
  });

  let sentImage: string | undefined;
  await page.route("http://localhost:11434/api/chat", async (route) => {
    const body = route.request().postDataJSON() as { messages: { images?: string[] }[] };
    sentImage = body.messages.flatMap((m) => m.images ?? [])[0];
    await route.fulfill({
      contentType: "application/json",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ message: { content: JSON.stringify(ANALYSIS) }, done: true }),
    });
  });

  await page.goto("/analyze/");

  // Build a real JPEG in the browser and splice in an APP1 Exif segment carrying a GPS marker.
  const jpegWithExif = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 48;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d context");
    ctx.fillStyle = "#c2410c";
    ctx.fillRect(0, 0, 64, 48);
    const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b as Blob), "image/jpeg"));
    const jpeg = new Uint8Array(await blob.arrayBuffer());
    const payload = new TextEncoder().encode("Exif\0\0GPSLatitude=51.5007;GPSLongitude=-0.1246");
    const len = payload.length + 2;
    const app1 = new Uint8Array([0xff, 0xe1, len >> 8, len & 0xff, ...payload]);
    const out = new Uint8Array(jpeg.length + app1.length);
    out.set(jpeg.subarray(0, 2));
    out.set(app1, 2);
    out.set(jpeg.subarray(2), 2 + app1.length);
    return Array.from(out);
  });
  expect(Buffer.from(jpegWithExif).includes("GPSLatitude")).toBe(true);

  await page.getByLabel("Upload a meal photo").setInputFiles({
    name: "meal.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from(jpegWithExif),
  });

  await expect(page.getByRole("heading", { name: "Test toast" })).toBeVisible({ timeout: 15_000 });
  expect(sentImage).toBeTruthy();
  const sent = Buffer.from(sentImage ?? "", "base64");
  expect(sent.subarray(0, 2)).toEqual(Buffer.from([0xff, 0xd8]));
  expect(sent.includes("Exif")).toBe(false);
  expect(sent.includes("GPSLatitude")).toBe(false);
});
