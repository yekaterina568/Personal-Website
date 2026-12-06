import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

const chromePath = process.env.CHROME_BIN ??
  "/ms-playwright/chromium-1187/chrome-linux/chrome";
const baseUrl = process.env.PORTFOLIO_BASE_URL ?? "http://127.0.0.1:8080";
const profile = await mkdtemp(join(tmpdir(), "portfolio-browser-"));
const browser = spawn(chromePath, [
  "--headless=new",
  "--no-sandbox",
  "--disable-dev-shm-usage",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  "--remote-debugging-port=0",
  `--user-data-dir=${profile}`,
  "about:blank"
], { stdio: "ignore" });

let socket;
let sequence = 0;
const pending = new Map();
const browserErrors = [];

async function waitFor(predicate, message, timeout = 10000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(message);
}

async function connectToBrowser() {
  const portFile = join(profile, "DevToolsActivePort");
  await waitFor(async () => {
    try {
      await readFile(portFile, "utf8");
      return true;
    } catch {
      return false;
    }
  }, "Chromium did not expose a DevTools endpoint");
  const [port] = (await readFile(portFile, "utf8")).trim().split("\n");
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const target = targets.find((entry) => entry.type === "page");
  assert.ok(target, "Chromium did not create a page target");
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id) {
      const callbacks = pending.get(message.id);
      if (!callbacks) return;
      pending.delete(message.id);
      if (message.error) callbacks.reject(new Error(message.error.message));
      else callbacks.resolve(message.result);
    } else if (message.method === "Runtime.exceptionThrown") {
      browserErrors.push(message.params.exceptionDetails.text);
    } else if (message.method === "Runtime.consoleAPICalled" &&
        message.params.type === "error") {
      browserErrors.push(message.params.args.map((arg) => arg.value ?? "").join(" "));
    }
  });
}

function send(method, params = {}) {
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const response = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true
  });
  if (response.exceptionDetails) {
    throw new Error(response.exceptionDetails.text);
  }
  return response.result.value;
}

async function pressKey(key, code, keyCode) {
  await send("Input.dispatchKeyEvent", {
    type: "keyDown",
    key,
    code,
    windowsVirtualKeyCode: keyCode,
    text: key === "Enter" ? "\r" : undefined
  });
  await send("Input.dispatchKeyEvent", {
    type: "keyUp",
    key,
    code,
    windowsVirtualKeyCode: keyCode
  });
}

async function clickAt(selector) {
  const { x, y } = await evaluate(
    `(() => { const bounds = document.querySelector('${selector}').getBoundingClientRect(); return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }; })()`
  );
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
}

try {
  await connectToBrowser();
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Page.navigate", { url: `${baseUrl}/ru/index.html` });
  await waitFor(
    async () => (await evaluate("document.querySelectorAll('.chess-square').length")) === 64,
    "Chessboard did not render 64 squares"
  );

  assert.match(
    await evaluate("document.querySelector('[data-square=\"e2\"]').getAttribute('aria-label')"),
    /e2, белая пешка/
  );
  await evaluate("document.querySelector('[data-square=\"e2\"]').click()");
  assert.equal(await evaluate("document.querySelectorAll('.chess-square.possible').length"), 2);
  await evaluate("document.querySelector('[data-square=\"e4\"]').click()");
  assert.equal(
    await evaluate("document.querySelector('.chess-status').textContent"),
    await evaluate("document.querySelector('.chess-game').dataset.statusBlack")
  );
  assert.match(await evaluate("document.querySelector('.chess-moves').textContent"), /1\. e4/);
  await evaluate("document.querySelector('.chess-undo').click()");
  assert.equal(
    await evaluate("document.querySelector('.chess-status').textContent"),
    await evaluate("document.querySelector('.chess-game').dataset.statusWhite")
  );

  await evaluate("document.querySelector('[data-square=\"e2\"]').focus()");
  await pressKey("Enter", "Enter", 13);
  assert.equal(await evaluate("document.querySelector('[data-square=\"e2\"]').classList.contains('selected')"), true);
  await pressKey("ArrowUp", "ArrowUp", 38);
  await pressKey("Enter", "Enter", 13);
  assert.match(await evaluate("document.querySelector('.chess-moves').textContent"), /1\. e3/);

  await evaluate("document.querySelector('.chess-reset').click()");
  await evaluate("window.fetch = async () => ({ ok: true, json: async () => ({ results: [] }) }); document.querySelector('.music-button').click()");
  await waitFor(
    async () => await evaluate("document.querySelector('.music-track').textContent") ===
      await evaluate("document.querySelector('.music-player').dataset.statusEmpty"),
    "Music empty-result message did not appear"
  );
  assert.equal(await evaluate("document.querySelector('.music-fallback').hidden"), false);
  assert.equal(await evaluate("document.querySelector('.music-audio').controls"), true);

  await evaluate("window.location.hash = '#chess'");
  await waitFor(
    async () => (await evaluate("document.querySelector('.language-switcher a[hreflang=\"en\"]').href")).endsWith("#chess"),
    "Language switch did not preserve the current section hash"
  );
  await evaluate("document.querySelector('.language-switcher a[hreflang=\"en\"]').click()");
  await waitFor(
    async () => await evaluate("location.pathname") === "/en/index.html" &&
      await evaluate("location.hash") === "#chess",
    "Language switch did not keep the visitor on the same section"
  );
  await waitFor(
    async () => await evaluate("document.querySelector('.primary-nav a[href=\"#chess\"]').classList.contains('active')"),
    "Active navigation did not follow the current section"
  );

  await send("Emulation.setDeviceMetricsOverride", {
    width: 360,
    height: 800,
    deviceScaleFactor: 1,
    mobile: true
  });
  await send("Page.navigate", { url: `${baseUrl}/en/index.html` });
  await waitFor(
    async () => (await evaluate("document.querySelectorAll('.chess-square').length")) === 64,
    "Mobile page did not render"
  );
  assert.ok(await evaluate("document.documentElement.scrollWidth <= 360"));
  assert.ok(await evaluate("document.querySelector('.hero h1').getBoundingClientRect().right <= 360"));
  assert.ok(await evaluate("document.querySelector('.hero h1').scrollWidth <= document.querySelector('.hero h1').clientWidth"));
  assert.ok(await evaluate("document.querySelector('.hero .lead').getBoundingClientRect().right <= 360"));
  assert.ok(await evaluate("document.querySelector('.hero .lead').scrollWidth <= document.querySelector('.hero .lead').clientWidth"));
  await evaluate("document.querySelector('.menu-button').click()");
  assert.equal(await evaluate("document.querySelector('.menu-button').getAttribute('aria-expanded')"), "true");
  await pressKey("Escape", "Escape", 27);
  assert.equal(await evaluate("document.querySelector('.menu-button').getAttribute('aria-expanded')"), "false");
  await evaluate("document.querySelector('.menu-button').click()");
  await clickAt('.primary-nav a[href="#music"]');
  await waitFor(
    async () => await evaluate("location.hash") === "#music" &&
      await evaluate("document.querySelector('.menu-button').getAttribute('aria-expanded')") === "false",
    "Touch navigation did not close the menu and reach its section"
  );
  await waitFor(
    async () => await evaluate("document.querySelector('.primary-nav a[href=\"#music\"]').classList.contains('active')"),
    "Active navigation did not update after a mobile section click"
  );
  await waitFor(
    async () => await evaluate("document.querySelector('.back-to-top').hidden") === false,
    "Back-to-top control did not appear after scrolling"
  );
  await evaluate("document.querySelector('.back-to-top').click()");
  await waitFor(async () => await evaluate("window.scrollY < 10"), "Back-to-top did not return to the page start");

  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value: "dark" }]
  });
  await send("Page.navigate", { url: `${baseUrl}/en/index.html` });
  await waitFor(
    async () => (await evaluate("document.querySelectorAll('.chess-square').length")) === 64,
    "Dark-theme page did not render"
  );
  assert.equal(await evaluate("getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()"), "#191824");
  await evaluate("document.querySelector('.theme-toggle').click()");
  assert.equal(await evaluate("document.documentElement.dataset.theme"), "light");

  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }]
  });
  assert.equal(await evaluate("getComputedStyle(document.documentElement).scrollBehavior"), "auto");
  assert.deepEqual(browserErrors, []);
} finally {
  if (socket?.readyState === WebSocket.OPEN) {
    try {
      await send("Browser.close");
    } catch {
      browser.kill();
    }
  } else {
    browser.kill();
  }
  await new Promise((resolve) => browser.once("exit", resolve));
  await rm(profile, { recursive: true, force: true });
}
