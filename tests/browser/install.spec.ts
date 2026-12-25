import { expect, test } from "@playwright/test";

for (const lang of ["en", "es"]) {
  test(`/${lang}/ can be added to the home screen`, async ({ page }) => {
    await page.goto(`/${lang}/`);
    const href = await page.locator('link[rel="manifest"]').getAttribute("href");
    const address = new URL(href!, page.url());
    const manifest = await (await page.request.get(address.href)).json();
    expect(manifest).toMatchObject({ name: "AirAware", lang, display: "standalone", background_color: "#f3f6f8" });
    // Relative to the manifest, so it also works under /AirAware.
    expect(new URL(manifest.start_url, address).pathname).toBe(`/${lang}/`);

    const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
    const icons = [...manifest.icons.map((i: { src: string; sizes: string }) => [new URL(i.src, address).href, i.sizes]), [new URL(apple!, page.url()).href, "180x180"]];
    expect(icons.map(([, size]) => size)).toEqual(expect.arrayContaining(["192x192", "512x512", "180x180"]));
    for (const [url, size] of icons) {
      const png = await (await page.request.get(url)).body();
      // A PNG states its width and height at bytes 16 and 20.
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(size);
    }
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  });
}
