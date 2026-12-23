import assert from "node:assert/strict";

// Exercise rendered controls; fixture APIs remain responsible for behavior and permissions.
export async function checkPresentation(page) {
  const view = await page.evaluate(() => ({
    links: [...document.querySelectorAll("a[href]")]
      .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden")
      .map((el) => ({
        text: el.textContent.trim(),
        decoration: getComputedStyle(el).textDecorationLine,
        height: el.getBoundingClientRect().height,
      })),
    primary: [
      ...document.querySelectorAll(
        ".action-pill-dark:not(:disabled), .admin-nav button[aria-current=page], .ui-nav-item[aria-current=page]",
      ),
    ]
      .filter((el) => el.getClientRects().length)
      .map((el) => ({
        text: el.textContent.trim(),
        foreground: getComputedStyle(el).color,
        background: getComputedStyle(el).backgroundColor,
      })),
    badges: [...document.querySelectorAll(".ui-status")]
      .filter((el) => el.getClientRects().length)
      .map((el) => ({
        text: el.textContent.trim(),
        foreground: getComputedStyle(el).color,
        background: getComputedStyle(el).backgroundColor,
        tone: el.dataset.tone,
      })),
  }));
  for (const link of view.links) {
    assert.equal(link.decoration, "none", `Link is still underlined: ${link.text}`);
    assert.ok(
      // DOMRect may report a 40px control as 39.999996px during a transform.
      Number(link.height.toFixed(4)) >= 40,
      `Link lacks a button-sized target: ${link.text} (${link.height}px)`,
    );
  }
  function luminance(rgb) {
    const channels = rgb
      .match(/[\d.]+/g)
      .slice(0, 3)
      .map(Number)
      .map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  for (const button of view.primary) {
    const a = luminance(button.foreground),
      b = luminance(button.background);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    assert.ok(ratio >= 4.5, `${button.text} contrast is ${ratio.toFixed(2)}:1`);
  }
  const colours = new Map();
  for (const badge of view.badges) {
    assert.ok(badge.text, "Statuses retain a text label");
    assert.ok(!/^[A-Z0-9]+(?:_[A-Z0-9]+)+$/.test(badge.text), `Raw status enum: ${badge.text}`);
    const a = luminance(badge.foreground),
      b = luminance(badge.background);
    const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    assert.ok(contrast >= 4.5, `${badge.text} contrast is ${contrast.toFixed(2)}:1`);
    colours.set(badge.tone, badge.background);
  }
  assert.equal(
    new Set(colours.values()).size,
    colours.size,
    "Status categories use distinct colours",
  );
}
