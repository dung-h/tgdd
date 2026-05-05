import { test, expect } from "@playwright/test";

test("admin creates a product, customer can search and see it", async ({ page }) => {
  const uniq = `E2E Product ${Date.now()}`;

  // Login
  await page.goto("http://localhost:3001/login");
  await page.getByLabel("Email").fill("admin@example.com");
  await page.getByLabel("Password").fill("Admin@12345");
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page.getByText(/Logged in as/i)).toBeVisible();

  // Create product in admin catalog
  await page.goto("http://localhost:3001/catalog");
  await expect(page.getByRole("heading", { name: "Catalog CRUD" })).toBeVisible();
  await page.getByLabel("Product name").fill(uniq);
  await expect(page.getByTestId("create-product")).toBeEnabled();
  const createRespPromise = page.waitForResponse(
    (r) => r.url().includes("http://localhost:4000/api/admin/products") && r.request().method() === "POST",
    { timeout: 30_000 },
  );
  await page.getByTestId("create-product").click();
  const createResp = await createRespPromise;
  expect(createResp.ok()).toBeTruthy();

  // Customer search
  await page.goto(`http://localhost:3000/products?q=${encodeURIComponent(uniq)}`);
  await expect(page.getByText(uniq)).toBeVisible();
});
