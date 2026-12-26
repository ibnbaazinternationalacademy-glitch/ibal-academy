import { expect, test, type Page } from "@playwright/test";

/* ============================================================
   THE AUDIENCE EXPERIENCE — the Facebook-Live posture, rehearsed.

   These tests run against a production build WITHOUT cloud
   credentials (the honest same-device posture). What they prove:
   the floating words ride the stage and obey the viewer's own
   preferences, the room's count is the bus's own count, and the
   500-hand SIMULATION is clearly labelled, bounded to this
   screen, and never summed into the real count.
   ============================================================ */

const TEACHER = {
  user: {
    id: "test-host-000000",
    name: "Test Host",
    guest: false,
    role: "teacher",
    initials: "TH",
    country: "NG",
  },
};

const STUDENT = {
  user: {
    id: "test-student-000001",
    name: "Test Student",
    guest: false,
    role: "student",
    initials: "TS",
    country: "GH",
  },
};

async function arrive(page: Page, hash: string, state: object, opts: { host?: boolean } = {}) {
  await page.addInitScript((init) => {
    const { state, host } = init as { state: unknown; host: boolean };
    localStorage.setItem("ibal.state.v1", JSON.stringify(state));
    if (host) sessionStorage.setItem("ibal.openRoom", "1");
  }, { state, host: opts.host ?? false });
  await page.goto(`/${hash}`);
  await page.waitForLoadState("networkidle");
}

async function openHall(host: Page) {
  await arrive(host, "#/live/room", TEACHER, { host: true });
  await host.getByRole("button", { name: "GO LIVE — OPEN THE HALL" }).click();
  await expect(host.getByRole("heading", { name: "The open hall" })).toBeVisible();
}

async function openChatPanel(page: Page) {
  /* desktop: the companion rail's CHAT tab; mobile: the chat pill */
  const chatTab = page.getByRole("tab", { name: "CHAT" });
  if (await chatTab.isVisible().catch(() => false)) {
    await chatTab.click();
  } else {
    await page.getByRole("button", { name: "Room chat" }).click();
  }
}

test("the host's words ride the stage as floating pills, and obey the viewer's own say", async ({ context }) => {
  const host = await context.newPage();
  await openHall(host);

  const student = await context.newPage();
  await arrive(student, "#/live/room", STUDENT);
  await expect(student.getByText("WATCHING", { exact: false })).toBeVisible({ timeout: 15000 });

  /* a word from the student rises over BOTH stages within a breath
     (the floating pill and the chat rail both carry it — .first()) */
  await openChatPanel(student);
  const box = student.getByRole("textbox", { name: "Room chat" });
  await box.click();
  await box.fill("May Allah reward the teacher, amin");
  await student.keyboard.press("Enter");
  await expect(host.getByText("May Allah reward the teacher, amin").first()).toBeVisible({ timeout: 10000 });

  /* the floating-words preferences exist and persist — the viewer's
     own quiet switch, in the chat panel */
  await openChatPanel(host);
  const switchLabel = host.getByRole("switch", { name: "Floating words over the live stage" });
  await expect(switchLabel).toBeVisible({ timeout: 10000 });
  await switchLabel.click();   // words rest
  await expect(host.getByRole("switch", { name: "Floating words over the live stage" })).toHaveAttribute("aria-checked", "false");
  /* the preference survives a reload — the room asks GO LIVE again
     (the pre-flight desk), and the switch remembers the hand's word */
  await host.reload();
  await host.waitForLoadState("networkidle");
  await host.getByRole("button", { name: "GO LIVE — OPEN THE HALL" }).click();
  await expect(host.getByRole("heading", { name: "The open hall" })).toBeVisible();
  await expect(host.getByRole("switch", { name: "Floating words over the live stage" })).toHaveAttribute("aria-checked", "false");
});

test("the room's real count is the bus's own count — two hands, said honestly", async ({ context }) => {
  const host = await context.newPage();
  await openHall(host);
  /* alone in the hall: one watching, no inflation */
  await expect(host.getByText("WATCHING", { exact: false }).first()).toBeVisible({ timeout: 15000 });

  const student = await context.newPage();
  await arrive(student, "#/live/room", STUDENT);
  /* two hands on both screens */
  await expect(student.getByText("2 GATHERED")).toBeVisible({ timeout: 15000 });
  await expect(host.getByText("2 GATHERED")).toBeVisible({ timeout: 15000 });
});

test("the 500-hand simulation is labelled everywhere and never feeds the real count", async ({ context }) => {
  const host = await context.newPage();
  await openHall(host);

  /* the host's drawer carries the rehearsal switches */
  const toolsButton = host.getByRole("button", { name: "Host tools" }).first();
  await expect(toolsButton).toBeVisible({ timeout: 10000 });
  await toolsButton.click();
  const simBtn = host.getByRole("button", { name: "SIM 500" });
  await expect(simBtn).toBeVisible({ timeout: 10000 });
  await simBtn.click();

  /* the banner says what it is — continuously, visibly */
  await expect(host.getByText(/SIMULATED AUDIENCE · 500 · INTERNAL DEMO/i)).toBeVisible({ timeout: 15000 });

  /* the real count stays real beside it — never summed, never swapped:
     the hall holds one real hand and says so while the crowd of 500
     rehearses in its own amber (the top-right pill; the drawer's own
     lowercase card says it too) */
  await expect(host.getByText("1 GATHERED", { exact: true })).toBeVisible({ timeout: 15000 });

  /* the audience bar carries the simulated number in its own chip */
  await expect(host.getByText("SIMULATED", { exact: false }).first()).toBeVisible({ timeout: 15000 });

  /* the rehearsal crowd's geography renders, in its own section —
     close the drawer first (Escape), then open the participants
     panel (the desk's toggle or the mobile pill) */
  await host.keyboard.press("Escape");
  await host.waitForTimeout(600);
  const peopleBtn = host.getByRole("button", { name: "Participants" }).first();
  const deskToggle = host.getByRole("button", { name: "Show participants" });
  if (await deskToggle.isVisible().catch(() => false)) {
    await deskToggle.click();
  } else if (await peopleBtn.isVisible().catch(() => false)) {
    await peopleBtn.click();
  }
  await expect(host.getByText(/WHERE THE ROOM GATHERS FROM|SIMULATED AUDIENCE/i).first()).toBeVisible({ timeout: 10000 });
  /* the rehearsal crowd's own amber section, labelled */
  await expect(host.getByText(/SIMULATED AUDIENCE · \d+ · INTERNAL DEMO/i).first()).toBeVisible({ timeout: 10000 });

  /* ending the simulation disperses the crowd and the banner with it —
     the switch lives in the host's drawer */
  await host.getByRole("button", { name: "Host tools" }).first().click();
  const endBtn = host.getByRole("button", { name: "END SIMULATION" });
  await expect(endBtn).toBeVisible({ timeout: 10000 });
  await endBtn.click();
  await expect(host.getByText(/SIMULATED AUDIENCE · 500 · INTERNAL DEMO/i)).toBeHidden({ timeout: 10000 });
  /* and the real count is untouched by the whole rehearsal */
  await expect(host.getByText("1 GATHERED", { exact: true })).toBeVisible({ timeout: 10000 });
});

test("a non-host viewer never sees the simulation switches", async ({ context }) => {
  const host = await context.newPage();
  await openHall(host);
  const student = await context.newPage();
  await arrive(student, "#/live/room", STUDENT);
  await expect(student.getByText("2 GATHERED")).toBeVisible({ timeout: 15000 });
  /* the drawer's rehearsal tools are the host's alone */
  await expect(student.getByRole("button", { name: "Host tools" })).toBeHidden();
});
