// The whole pilot journey, with three separate people in three browsers: a
// pharmacy asks to join, a NearShelf admin approves, and the pharmacy opens
// its private demo link. Run it with `npm run test:e2e`, or watch it step by
// step with `npm run test:e2e:ui`.
import { expect, test } from "@playwright/test";
import { ADMIN_EMAIL } from "./global-setup";

test("a pharmacy requests the pilot, is approved and opens its demo", async ({ browser }) => {
  // Unique each run, so we always find this request and not an older one.
  const pharmacyName = `E2E Test Pharmacy ${Date.now()}`;
  let demoLink = "";

  await test.step("the pharmacy fills in the pilot form", async () => {
    // The form allows 5 requests an hour per visitor, so each run is a new one.
    const page = await browser.newPage({ extraHTTPHeaders: { "x-forwarded-for": pharmacyName } });
    await page.goto("/pilot");
    await page.getByLabel("Your name").fill("Test Pharmacist");
    await page.getByLabel("Your role").selectOption("Pharmacist");
    await page.getByLabel("Pharmacy name").fill(pharmacyName);
    await page.getByLabel("Postcode").fill("NG1 5FS");
    await page.getByLabel("Email").fill("test@example.com");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Request a demo" }).click();
    await expect(page.getByText("Thank you, request received")).toBeVisible();
    await page.close();
  });

  await test.step("an admin approves it and gets the demo link", async () => {
    const page = await browser.newPage();
    await page.goto("/sign-in?next=/admin");
    await page.getByText("Demo accounts (password sign-in)").click();
    const passwordForm = page.locator("details");
    await passwordForm.getByLabel("Email").fill(ADMIN_EMAIL);
    await passwordForm.getByLabel("Password").fill(process.env.E2E_ADMIN_PASSWORD!);
    await passwordForm.getByRole("button", { name: "Sign in with password" }).click();

    await expect(page.getByRole("heading", { name: "Pilot requests" })).toBeVisible();
    const request = page.getByRole("listitem").filter({ hasText: pharmacyName });
    await request.getByRole("button", { name: "Approve" }).click();

    // Once approved, it moves to the list of links to send.
    const approved = page
      .getByRole("listitem")
      .filter({ hasText: pharmacyName })
      .filter({ hasText: "/demo/" });
    await expect(approved).toBeVisible();
    demoLink = (await approved.locator(".font-mono").textContent()) ?? "";
    expect(demoLink).toContain("/demo/");
    await page.close();
  });

  await test.step("the pharmacy opens its demo", async () => {
    const page = await browser.newPage();
    await page.goto(demoLink);
    await expect(page.getByRole("heading", { name: /your demo is ready/ })).toBeVisible();
    // The postcode was in Nottingham, so the demo pharmacy should be too.
    await expect(page.getByRole("main")).toContainText("in Nottingham");
    await page.getByRole("button", { name: "Open the demo" }).click();
    await expect(page).toHaveURL(/\/search$/);

    // Signed in as demo staff: search works, and the stock is fresh.
    await page.getByRole("combobox", { name: "Medicine" }).fill("sertraline");
    await page.getByRole("option", { name: /Sertraline 50mg/ }).click();
    await page.getByRole("button", { name: "Nottingham centre" }).click();
    await expect(page.getByRole("heading", { name: /near Nottingham centre/ })).toBeVisible();
    await expect(page.getByText(/^Confirmed /).first()).toBeVisible();
    await expect(page.getByText("Unverified")).toHaveCount(0);
    await page.close();
  });
});
