import { test, expect } from "@playwright/test";

test("customer can checkout with sandbox payment and see tracking", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("customer@example.com");
  await page.getByLabel("Password").fill("Customer@12345");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/($|\?)/);

  // Use a stable seeded product slug to avoid flakiness.
  await page.goto("/p/iphone-15");
  await page.getByRole("button", { name: "Add" }).click();

  await page.getByRole("link", { name: /Cart/ }).click();
  await page.getByRole("link", { name: "Proceed to checkout" }).click();

  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page).toHaveURL(/\/pay\?/);

  await page.getByRole("button", { name: "Simulate success" }).click();
  await expect(page).toHaveURL(/\/orders\/.+/);
  await expect(page.getByText("Order details")).toBeVisible();
  await expect(page.getByText(/Status: CONFIRMED \| Payment: PAID/)).toBeVisible();
  await expect(page.getByText(/Shipment created/i)).toBeVisible();
});
