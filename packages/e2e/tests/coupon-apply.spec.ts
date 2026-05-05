import { expect, test } from "@playwright/test";

test("customer can apply coupon in cart and checkout summary", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("customer@example.com");
  await page.getByLabel("Password").fill("Customer@12345");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/($|\?)/);

  await page.goto("/p/iphone-15");
  await page.getByRole("button", { name: "Add" }).click();

  await page.goto("/cart");
  await page.getByLabel("Coupon code").fill("SAVE10");
  await page.getByRole("button", { name: "Apply coupon" }).click();
  await expect(page.getByText("SAVE10")).toBeVisible();

  await page.getByRole("link", { name: "Proceed to checkout" }).click();
  await expect(page.getByText("Coupon code")).toBeVisible();
  await expect(page.locator("aside").getByText("SAVE10")).toBeVisible();
});
