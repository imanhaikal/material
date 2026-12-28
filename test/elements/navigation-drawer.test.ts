// test/elements/navigation-drawer.test.ts
// The landmark's name on <m-navigation-drawer> follows live changes: the
// aria-label if there is one, else the headline, else "Navigation".
import { installGlobals } from "../dom-globals";
import { afterAll, afterEach, beforeEach, describe, expect, test } from "bun:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
const globals = {
  window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement,
  Element: dom.window.Element, Node: dom.window.Node, Event: dom.window.Event,
  MouseEvent: dom.window.MouseEvent, KeyboardEvent: dom.window.KeyboardEvent,
  FocusEvent: dom.window.FocusEvent, CustomEvent: dom.window.CustomEvent,
  MutationObserver: dom.window.MutationObserver, customElements: dom.window.customElements,
  getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
};

import { defineNavigationDrawer } from "../../src/elements/navigation-drawer";
import { registerStyles } from "../../src/elements/styles";

let restoreDOM: (() => void) | undefined;
afterAll(() => dom.window.close());
beforeEach(() => {
  restoreDOM = installGlobals(globals);
  registerStyles({ ripple: "", drawer: "" });
  defineNavigationDrawer();
});
afterEach(async () => {
  try {
    document.body.replaceChildren();
    // Disconnected elements finish teardown in a microtask.
    await Promise.resolve();
  } finally {
    restoreDOM?.();
  }
});

const mount = (attributes: Record<string, string>) => {
  const host = document.createElement("m-navigation-drawer");
  for (const [name, value] of Object.entries(attributes)) host.setAttribute(name, value);
  document.body.append(host);
  const name = () => host.shadowRoot!.querySelector('[role="navigation"]')!.getAttribute("aria-label");
  return { host, name };
};

describe("<m-navigation-drawer> landmark name", () => {
  test("follows the headline again once the aria-label is removed", () => {
    const { host, name } = mount({ "aria-label": "Custom", headline: "Mail" });
    expect(name()).toBe("Custom");
    host.removeAttribute("aria-label");
    expect(name()).toBe("Mail");
    host.setAttribute("headline", "Inbox");
    expect(name()).toBe("Inbox");
    host.removeAttribute("headline");
    expect(name()).toBe("Navigation");
  });

  test("an aria-label set live stays when the headline changes", () => {
    const { host, name } = mount({ headline: "Mail" });
    host.setAttribute("aria-label", "Custom");
    host.setAttribute("headline", "Inbox");
    expect(name()).toBe("Custom");
  });

  test("an empty aria-label falls back to the headline, then to the default", () => {
    const { host, name } = mount({ "aria-label": "Custom", headline: "Mail" });
    host.setAttribute("aria-label", "");
    expect(name()).toBe("Mail");
    host.setAttribute("headline", "");
    expect(name()).toBe("Navigation");
  });
});
