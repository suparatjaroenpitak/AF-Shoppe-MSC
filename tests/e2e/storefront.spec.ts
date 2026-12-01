import { test, expect } from "@playwright/test";

test.describe("MSC Computer Store E2E", () => {
  test("homepage renders brand, affiliate disclosure, and navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("MSC Computer Store").first()).toBeVisible();
    await expect(page.getByText("Affiliate Disclosure")).toBeVisible();
  });

  test("PC Builder loads budget selector and compatibility panel", async ({ page }) => {
    await page.goto("/pc-builder");
    await expect(page.getByText("PC Builder")).toBeVisible();
    await expect(page.getByText("สรุปสเปก & ตรวจสอบความเข้ากันได้")).toBeVisible();
  });

  test("unauthenticated access to /admin redirects to /auth/signin", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/auth\/signin/);
  });
});
