#!/usr/bin/env node
/**
 * Captures high-DPI iPhone screenshots, Poster Press phone-framed PNGs,
 * a landscape overview showcase, and animated GIFs from a running Gleek server.
 *
 * Zero extra npm dependencies: uses Node's built-in WebSocket to drive local
 * Chrome via CDP, plus the repo's existing `sharp` package for GIF encoding.
 *
 * Usage:
 *   node scripts/capture-screenshots.mjs [--url=http://127.0.0.1:3000] [--skip-gifs]
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const args = new Map(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "true"];
  }),
);

const BASE_URL = (args.get("url") || "http://127.0.0.1:3000").replace(/\/$/, "");
const SKIP_GIFS = args.get("skip-gifs") === "true";
const ONLY_PHONE_GIFS = args.get("only-phone-gifs") === "true";
const ROOT = process.cwd();
const OUT_RAW = path.join(ROOT, "screenshots", "raw");
const OUT_FRAMED = path.join(ROOT, "screenshots", "framed");
const OUT_GIFS = path.join(ROOT, "screenshots", "gifs");

for (const dir of [OUT_RAW, OUT_FRAMED, OUT_GIFS]) {
  fs.mkdirSync(dir, { recursive: true });
}

const CHROME_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];

function findChrome() {
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("Could not find Chrome or Edge binary locally.");
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
    this.ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  close() {
    try {
      this.ws.close();
    } catch {}
  }
}

async function launchBrowser() {
  const chromePath = findChrome();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "gleek-shots-"));
  const port = 9222 + Math.floor(Math.random() * 500);

  const proc = spawn(
    chromePath,
    [
      "--headless=new",
      "--disable-gpu-sandbox",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--hide-scrollbars",
      "--force-color-profile=srgb",
      `--user-data-dir=${userDataDir}`,
      `--remote-debugging-port=${port}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  // Wait for debugging endpoint
  let targets;
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        targets = await res.json();
        if (targets.length > 0) break;
      }
    } catch {}
    await sleep(150);
  }
  if (!targets || !targets.length) {
    proc.kill();
    throw new Error("Timed out waiting for headless Chrome CDP.");
  }

  const pageTarget = targets.find((t) => t.type === "page") || targets[0];
  const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("DOM.enable");

  const cleanup = () => {
    cdp.close();
    try {
      proc.kill();
    } catch {}
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  };

  return { cdp, cleanup };
}

async function setViewport(cdp, width, height, deviceScaleFactor = 3, mobile = true) {
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor,
    mobile,
    screenWidth: width,
    screenHeight: height,
  });
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
}

async function evalJs(cdp, expression) {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(`JS error: ${res.exceptionDetails.text} ${res.exceptionDetails.exception?.description || ""}`);
  }
  return res.result?.value;
}

async function waitForPageReady(cdp) {
  await evalJs(
    cdp,
    `(async () => {
      if (document.readyState !== 'complete') {
        await new Promise((res) => window.addEventListener('load', res, { once: true }));
      }
      await document.fonts.ready;
      const imgs = [...document.querySelectorAll('img')].filter((img) => {
        const r = img.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      await Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : new Promise((r) => {
        img.addEventListener('load', r, { once: true });
        img.addEventListener('error', r, { once: true });
      })));
    })()`,
  );
}

async function navigate(cdp, urlPath) {
  const target = `${BASE_URL}${urlPath}`;
  await cdp.send("Page.navigate", { url: target });
  await sleep(250);
  await waitForPageReady(cdp);
  // Wait for animations like VinylHero disc slide-out & RevealSection to settle
  await sleep(800);
}

async function capturePng(cdp, options = {}) {
  const { data } = await cdp.send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    ...options,
  });
  return Buffer.from(data, "base64");
}

async function setSearchQuery(cdp, text) {
  await evalJs(
    cdp,
    `(() => {
      const input = document.querySelector('input[type="search"]');
      if (!input) throw new Error('Search input not found');
      input.focus();
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(input, ${JSON.stringify(text)});
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`,
  );
}

async function revealAllSections(cdp) {
  await evalJs(
    cdp,
    `(async () => {
      const docHeight = document.documentElement.scrollHeight;
      for (let y = 0; y <= docHeight; y += 360) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 120));
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 500));
      // Ensure every image across the whole page has loaded
      const imgs = [...document.querySelectorAll('img')];
      await Promise.all(imgs.map((img) => {
        img.loading = 'eager';
        return img.complete ? Promise.resolve() : new Promise((r) => {
          img.addEventListener('load', r, { once: true });
          img.addEventListener('error', r, { once: true });
        });
      }));
    })()`,
  );
  await sleep(300);
}

async function saveRaw(file, buf) {
  const dest = path.join(OUT_RAW, file);
  fs.writeFileSync(dest, buf);
  console.log(`  raw  ${file} (${Math.round(buf.length / 1024)} KB)`);
  return dest;
}

function escapeHtml(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function getStatusBarSvg(darkText = true) {
  const c = darkText ? "#1A1208" : "#FBF6E9";
  return `
    <div style="position:absolute;top:0;left:0;right:0;height:38px;display:flex;align-items:center;justify-content:space-between;padding:0 24px;z-index:10;color:${c};font-family:var(--font-poppins),system-ui,sans-serif;font-weight:600;font-size:13px;letter-spacing:-0.01em;">
      <span>9:41</span>
      <div style="position:absolute;left:50%;top:9px;transform:translateX(-50%);width:96px;height:26px;background:#1A1208;border-radius:999px;"></div>
      <div style="display:flex;align-items:center;gap:6px;">
        <svg width="16" height="11" viewBox="0 0 16 11" fill="${c}" aria-hidden="true">
          <rect x="0" y="7" width="3" height="4" rx="1"/>
          <rect x="4.3" y="5" width="3" height="6" rx="1"/>
          <rect x="8.6" y="2.5" width="3" height="8.5" rx="1"/>
          <rect x="13" y="0" width="3" height="11" rx="1"/>
        </svg>
        <svg width="14" height="11" viewBox="0 0 14 11" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
          <path d="M1 3.5C4.5 0.5 9.5 0.5 13 3.5"/>
          <path d="M3.2 6.2C5.3 4.3 8.7 4.3 10.8 6.2"/>
          <circle cx="7" cy="9" r="1.1" fill="${c}" stroke="none"/>
        </svg>
        <svg width="22" height="11" viewBox="0 0 22 11" fill="none" aria-hidden="true">
          <rect x="0.7" y="0.7" width="18" height="9.6" rx="2.8" stroke="${c}" stroke-width="1.2" opacity="0.5"/>
          <rect x="2.2" y="2.2" width="15" height="6.6" rx="1.6" fill="${c}"/>
          <path d="M20 3.7v3.6a1.4 1.4 0 0 0 0-3.6Z" fill="${c}" opacity="0.5"/>
        </svg>
      </div>
    </div>`;
}

function phoneFrameHtml({ imgSrc, statusBg = "#FBF6E9", darkStatus = true, scale = 1 }) {
  const screenW = 390;
  const statusH = 38;
  const screenH = 844;
  const innerH = statusH + screenH;
  const bezel = 12;
  const shellW = screenW + bezel * 2;
  const shellH = innerH + bezel * 2;

  return `
    <div style="position:absolute;left:0;top:0;width:${shellW}px;height:${shellH}px;transform:scale(${scale});transform-origin:top left;">
      <!-- Side buttons -->
      <div style="position:absolute;left:-3px;top:148px;width:3px;height:30px;background:#1A1208;border-radius:3px 0 0 3px;"></div>
      <div style="position:absolute;left:-3px;top:198px;width:3px;height:56px;background:#1A1208;border-radius:3px 0 0 3px;"></div>
      <div style="position:absolute;left:-3px;top:266px;width:3px;height:56px;background:#1A1208;border-radius:3px 0 0 3px;"></div>
      <div style="position:absolute;right:-3px;top:214px;width:3px;height:78px;background:#1A1208;border-radius:0 3px 3px 0;"></div>

      <!-- Hard Poster Press offset shadow -->
      <div style="position:absolute;inset:0;transform:translate(14px,14px);border-radius:56px;background:#F9B912;border:3px solid #1A1208;"></div>

      <!-- Phone chassis -->
      <div style="position:relative;width:${shellW}px;height:${shellH}px;border-radius:56px;background:#1A1208;padding:${bezel}px;box-sizing:border-box;">
        <div style="position:relative;width:${screenW}px;height:${innerH}px;border-radius:44px;overflow:hidden;background:${statusBg};">
          ${getStatusBarSvg(darkStatus)}
          <img src="${imgSrc}" style="display:block;position:absolute;top:${statusH}px;left:0;width:${screenW}px;height:${screenH}px;object-fit:cover;object-position:top;" />
          <div style="position:absolute;bottom:6px;left:50%;transform:translateX(-50%);width:128px;height:4px;border-radius:999px;background:rgba(26,18,8,0.22);z-index:10;"></div>
        </div>
      </div>
    </div>`;
}

function cornerMarksHtml(inset = 28, size = 24, stroke = 2.5) {
  const base = `position:absolute;width:${size}px;height:${size}px;border-color:#1A1208;border-style:solid;pointer-events:none;`;
  return `
    <div style="${base}top:${inset}px;left:${inset}px;border-width:${stroke}px 0 0 ${stroke}px;"></div>
    <div style="${base}top:${inset}px;right:${inset}px;border-width:${stroke}px ${stroke}px 0 0;"></div>
    <div style="${base}bottom:${inset}px;left:${inset}px;border-width:0 0 ${stroke}px ${stroke}px;"></div>
    <div style="${base}bottom:${inset}px;right:${inset}px;border-width:0 ${stroke}px ${stroke}px 0;"></div>`;
}

function baseCanvasStyle(w, h) {
  return `
    position:fixed;inset:0;width:${w}px;height:${h}px;overflow:hidden;z-index:99999;
    background-color:#FBF6E9;
    background-image:
      linear-gradient(to right, rgba(26,18,8,0.045) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(26,18,8,0.045) 1px, transparent 1px);
    background-size:28px 28px;
    color:#1A1208;
    font-family:var(--font-poppins),system-ui,sans-serif;
    box-sizing:border-box;
  `;
}

function renderPortraitFrameHtml({ eyebrow, indexLabel, headline, accentWord, subtitle, imgDataUrl, statusBg, darkStatus }) {
  const w = 1080;
  const h = 1350;
  const styledHeadline = accentWord
    ? escapeHtml(headline).replace(
        escapeHtml(accentWord),
        `<span style="color:#D3122B;">${escapeHtml(accentWord)}</span>`,
      )
    : escapeHtml(headline);

  return `
    <div style="${baseCanvasStyle(w, h)}padding:60px 68px 44px;display:flex;flex-direction:column;">
      ${cornerMarksHtml()}

      <!-- Top rule -->
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #1A1208;padding-bottom:14px;">
        <span style="font-size:15px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#1A1208;">${escapeHtml(eyebrow)}</span>
        <span style="display:inline-flex;align-items:center;border:2px solid #1A1208;border-radius:999px;background:#F9B912;padding:3px 14px;font-size:14px;font-weight:700;letter-spacing:0.06em;font-variant-numeric:tabular-nums;">${escapeHtml(indexLabel)}</span>
      </div>

      <!-- Copy -->
      <div style="margin-top:34px;text-align:center;">
        <h1 style="margin:0;font-family:var(--font-lilita),Futura,sans-serif;font-size:66px;line-height:1.02;letter-spacing:-0.015em;color:#1A1208;font-weight:400;">
          ${styledHeadline}
        </h1>
        <p style="margin:14px auto 0;max-width:780px;font-size:22px;line-height:1.38;font-weight:500;color:#5E5540;">
          ${escapeHtml(subtitle)}
        </p>
      </div>

      <!-- Phone mockup -->
      <div style="margin-top:34px;flex:1;display:flex;justify-content:center;align-items:center;min-height:0;">
        <div style="width:${Math.round(414 * 0.92)}px;height:${Math.round(906 * 0.92)}px;position:relative;">
          ${phoneFrameHtml({ imgSrc: imgDataUrl, statusBg, darkStatus, scale: 0.92 })}
        </div>
      </div>

      <!-- Footer stamp -->
      <div style="display:flex;align-items:center;justify-content:space-between;padding-top:16px;border-top:2px solid #1A1208;font-size:14px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#5E5540;">
        <span>gleek · unofficial fan project</span>
        <span>714 songs · 121 episodes · seasons 1–6</span>
      </div>
    </div>`;
}

function renderOverviewHtml({ heroDataUrl, searchDataUrl, songDataUrl }) {
  const w = 1600;
  const h = 1000;
  return `
    <div style="${baseCanvasStyle(w, h)}padding:56px 68px;display:flex;flex-direction:column;justify-content:space-between;">
      ${cornerMarksHtml()}

      <!-- Top bar -->
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #1A1208;padding-bottom:14px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <span style="font-family:var(--font-lilita),Futura,sans-serif;font-size:32px;line-height:1;color:#1A1208;">gleek</span>
          <span style="font-size:14px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#5E5540;">· unofficial fan archive</span>
        </div>
        <span style="display:inline-flex;align-items:center;border:2px solid #1A1208;border-radius:999px;background:#F9B912;padding:4px 16px;font-size:14px;font-weight:700;letter-spacing:0.06em;">SEASONS 1–6</span>
      </div>

      <!-- Main split -->
      <div style="flex:1;display:flex;align-items:center;justify-content:space-between;gap:28px;min-height:0;padding:12px 0;">
        <!-- Copy column -->
        <div style="width:520px;flex:none;">
          <span style="display:inline-flex;align-items:center;gap:8px;border:2px solid #1A1208;border-radius:999px;background:#FFFFFF;box-shadow:3px 3px 0 #1A1208;padding:6px 16px;font-size:14px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
            <span style="width:10px;height:10px;border-radius:999px;background:#D3122B;display:inline-block;"></span>
            Mobile-first catalog
          </span>
          <h1 style="margin:26px 0 0;font-family:var(--font-lilita),Futura,sans-serif;font-size:86px;line-height:0.98;letter-spacing:-0.02em;color:#1A1208;font-weight:400;">
            Which <span style="color:#D3122B;">episode</span> is that Glee song from?
          </h1>
          <p style="margin:22px 0 0;font-size:23px;line-height:1.45;font-weight:500;color:#5E5540;">
            Find the singer, episode, scene context, and listen link across all 6 seasons in seconds.
          </p>

          <div style="margin-top:34px;display:flex;flex-wrap:wrap;gap:14px;">
            ${[
              ["714", "songs"],
              ["121", "episodes"],
              ["47", "characters"],
            ]
              .map(
                ([num, label]) => `
              <div style="border:2px solid #1A1208;border-radius:16px;background:#FFFFFF;box-shadow:4px 4px 0 #1A1208;padding:14px 20px;min-width:132px;">
                <div style="font-family:var(--font-lilita),Futura,sans-serif;font-size:40px;line-height:1;color:#1A1208;font-variant-numeric:tabular-nums;">${num}</div>
                <div style="margin-top:4px;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:#5E5540;">${label}</div>
              </div>`,
              )
              .join("")}
          </div>
        </div>

        <!-- Fanned 3-phone showcase -->
        <div style="position:relative;flex:1;height:740px;">
          <div style="position:absolute;left:28px;top:116px;transform:rotate(-6deg);transform-origin:top left;">
            <div style="width:${Math.round(414 * 0.62)}px;height:${Math.round(906 * 0.62)}px;position:relative;">
              ${phoneFrameHtml({ imgSrc: searchDataUrl, statusBg: "#FBF6E9", darkStatus: true, scale: 0.62 })}
            </div>
          </div>
          <div style="position:absolute;right:24px;top:108px;transform:rotate(6deg);transform-origin:top right;">
            <div style="width:${Math.round(414 * 0.62)}px;height:${Math.round(906 * 0.62)}px;position:relative;">
              ${phoneFrameHtml({ imgSrc: songDataUrl, statusBg: "#FBF6E9", darkStatus: true, scale: 0.62 })}
            </div>
          </div>
          <div style="position:absolute;left:50%;top:36px;transform:translateX(-50%);z-index:5;">
            <div style="width:${Math.round(414 * 0.72)}px;height:${Math.round(906 * 0.72)}px;position:relative;">
              ${phoneFrameHtml({ imgSrc: heroDataUrl, statusBg: "#FBF6E9", darkStatus: true, scale: 0.72 })}
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div style="display:flex;align-items:center;justify-content:space-between;border-top:2px solid #1A1208;padding-top:14px;font-size:14px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#5E5540;">
        <span>Poster Press design system · static JSON + fuzzy search</span>
        <span>Built with Next.js &amp; Motion</span>
      </div>
    </div>`;
}

function renderGifOverlayHtml({ w, h, eyebrow, tag, headline, accentWord, subtitle, screenRect }) {
  const styledHeadline = accentWord
    ? escapeHtml(headline).replace(
        escapeHtml(accentWord),
        `<span style="color:#D3122B;">${escapeHtml(accentWord)}</span>`,
      )
    : escapeHtml(headline);

  return `
    <div style="${baseCanvasStyle(w, h)}padding:30px 36px 26px;display:flex;flex-direction:column;">
      ${cornerMarksHtml(12, 14, 2)}
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #1A1208;padding-bottom:8px;">
        <span style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#1A1208;">${escapeHtml(eyebrow)}</span>
        <span style="display:inline-flex;align-items:center;border:1.5px solid #1A1208;border-radius:999px;background:#F9B912;padding:2px 10px;font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">${escapeHtml(tag)}</span>
      </div>
      <div style="margin-top:16px;text-align:center;">
        <h1 style="margin:0;font-family:var(--font-lilita),Futura,sans-serif;font-size:35px;line-height:1.02;color:#1A1208;font-weight:400;">${styledHeadline}</h1>
        <p style="margin:6px auto 0;font-size:13px;line-height:1.35;font-weight:500;color:#5E5540;">${escapeHtml(subtitle)}</p>
      </div>
      <!-- Phone shadow & chassis -->
      <div style="position:absolute;left:${screenRect.x - 8}px;top:${screenRect.y - 28}px;width:${screenRect.w + 16}px;height:${screenRect.h + 36}px;transform:translate(8px,8px);border-radius:36px;background:#F9B912;border:2px solid #1A1208;"></div>
      <div style="position:absolute;left:${screenRect.x - 8}px;top:${screenRect.y - 28}px;width:${screenRect.w + 16}px;height:${screenRect.h + 36}px;border-radius:36px;background:#1A1208;">
        <div style="position:absolute;left:8px;top:8px;width:${screenRect.w}px;height:20px;border-radius:26px 26px 0 0;background:#FBF6E9;display:flex;align-items:center;justify-content:space-between;padding:0 14px;box-sizing:border-box;font-size:9px;font-weight:700;color:#1A1208;">
          <span>9:41</span>
          <div style="position:absolute;left:50%;top:3px;transform:translateX(-50%);width:52px;height:13px;background:#1A1208;border-radius:999px;"></div>
          <span style="display:inline-flex;align-items:center;gap:4px;">
            <svg width="10" height="7" viewBox="0 0 16 11" fill="#1A1208"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.3" y="5" width="3" height="6" rx="1"/><rect x="8.6" y="2.5" width="3" height="8.5" rx="1"/><rect x="13" y="0" width="3" height="11" rx="1"/></svg>
            <svg width="14" height="7" viewBox="0 0 22 11" fill="none"><rect x="0.7" y="0.7" width="18" height="9.6" rx="2.8" stroke="#1A1208" stroke-width="1.4" opacity="0.5"/><rect x="2.2" y="2.2" width="15" height="6.6" rx="1.6" fill="#1A1208"/></svg>
          </span>
        </div>
        <div style="position:absolute;left:8px;top:28px;width:${screenRect.w}px;height:${screenRect.h}px;border-radius:0 0 26px 26px;background:#FBF6E9;"></div>
      </div>
      <div style="margin-top:auto;display:flex;align-items:center;justify-content:space-between;border-top:2px solid #1A1208;padding-top:9px;font-size:10px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#5E5540;">
        <span>gleek · unofficial fan project</span>
        <span>seasons 1–6</span>
      </div>
    </div>`;
}

function renderPhoneOnlyOverlayHtml({ w, h, screenRect, bezelLeft, bezelTop, bezelW, bezelH, statusH, statusBg = "#FBF6E9", darkStatus = true }) {
  const c = darkStatus ? "#1A1208" : "#FBF6E9";
  return `
    <div style="position:fixed;inset:0;width:${w}px;height:${h}px;overflow:hidden;z-index:99999;background:transparent;font-family:var(--font-poppins),system-ui,sans-serif;box-sizing:border-box;">
      <!-- Side buttons -->
      <div style="position:absolute;left:${bezelLeft - 3}px;top:${bezelTop + 114}px;width:3px;height:24px;background:#1A1208;border-radius:3px 0 0 3px;"></div>
      <div style="position:absolute;left:${bezelLeft - 3}px;top:${bezelTop + 152}px;width:3px;height:44px;background:#1A1208;border-radius:3px 0 0 3px;"></div>
      <div style="position:absolute;left:${bezelLeft - 3}px;top:${bezelTop + 206}px;width:3px;height:44px;background:#1A1208;border-radius:3px 0 0 3px;"></div>
      <div style="position:absolute;left:${bezelLeft + bezelW}px;top:${bezelTop + 168}px;width:3px;height:62px;background:#1A1208;border-radius:0 3px 3px 0;"></div>

      <!-- Phone chassis (subtle inner rim reads clearly on both light and dark backgrounds) -->
      <div style="position:absolute;left:${bezelLeft}px;top:${bezelTop}px;width:${bezelW}px;height:${bezelH}px;border-radius:42px;background:#1A1208;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,0.16);box-sizing:border-box;">
        <div style="position:absolute;left:${screenRect.x - bezelLeft}px;top:${screenRect.y - statusH - bezelTop}px;width:${screenRect.w}px;height:${statusH}px;border-radius:32px 32px 0 0;background:${statusBg};display:flex;align-items:center;justify-content:space-between;padding:0 18px;box-sizing:border-box;font-size:11px;font-weight:600;color:${c};">
          <span>9:41</span>
          <div style="position:absolute;left:50%;top:7px;transform:translateX(-50%);width:74px;height:19px;background:#1A1208;border-radius:999px;"></div>
          <span style="display:inline-flex;align-items:center;gap:5px;">
            <svg width="13" height="9" viewBox="0 0 16 11" fill="${c}" aria-hidden="true">
              <rect x="0" y="7" width="3" height="4" rx="1"/>
              <rect x="4.3" y="5" width="3" height="6" rx="1"/>
              <rect x="8.6" y="2.5" width="3" height="8.5" rx="1"/>
              <rect x="13" y="0" width="3" height="11" rx="1"/>
            </svg>
            <svg width="12" height="9" viewBox="0 0 14 11" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
              <path d="M1 3.5C4.5 0.5 9.5 0.5 13 3.5"/>
              <path d="M3.2 6.2C5.3 4.3 8.7 4.3 10.8 6.2"/>
              <circle cx="7" cy="9" r="1.1" fill="${c}" stroke="none"/>
            </svg>
            <svg width="18" height="9" viewBox="0 0 22 11" fill="none" aria-hidden="true">
              <rect x="0.7" y="0.7" width="18" height="9.6" rx="2.8" stroke="${c}" stroke-width="1.3" opacity="0.5"/>
              <rect x="2.2" y="2.2" width="15" height="6.6" rx="1.6" fill="${c}"/>
              <path d="M20 3.7v3.6a1.4 1.4 0 0 0 0-3.6Z" fill="${c}" opacity="0.5"/>
            </svg>
          </span>
        </div>
        <div style="position:absolute;left:${screenRect.x - bezelLeft}px;top:${screenRect.y - bezelTop}px;width:${screenRect.w}px;height:${screenRect.h}px;border-radius:0 0 32px 32px;background:#FBF6E9;"></div>
      </div>
    </div>`;
}

async function encodeTransparentPhoneGif({ bgPng, bgPngModal, screenRect, frames, outFile }) {
  const { width: w, height: h } = await sharp(bgPng).metadata();
  const mask = await buildRoundedScreenMask(screenRect.w, screenRect.h, 30);
  const rawFrames = [];
  const delays = [];

  for (const frame of frames) {
    const base = frame.modal && bgPngModal ? bgPngModal : bgPng;
    const resized = await sharp(frame.buf)
      .resize(screenRect.w, screenRect.h, { fit: "cover", position: "top", kernel: "lanczos3" })
      .ensureAlpha()
      .toBuffer();

    const masked = await sharp(resized)
      .composite([{ input: mask, blend: "dest-in" }])
      .png()
      .toBuffer();

    // Keep alpha channel so outside the phone chassis remains fully transparent in GIF.
    const composited = await sharp(base)
      .ensureAlpha()
      .composite([{ input: masked, left: screenRect.x, top: screenRect.y }])
      .raw()
      .toBuffer();

    rawFrames.push(composited);
    delays.push(frame.delayMs);
  }

  const combined = Buffer.concat(rawFrames);
  const gifBuf = await sharp(combined, {
    raw: { width: w, height: h * rawFrames.length, channels: 4, pageHeight: h },
  })
    .gif({
      delay: delays,
      loop: 0,
      colours: 128,
      effort: 6,
      dither: 0,
    })
    .toBuffer();

  const dest = path.join(OUT_GIFS, outFile);
  fs.writeFileSync(dest, gifBuf);
  console.log(`  gif  ${outFile} (${rawFrames.length} frames, transparent, ${Math.round(gifBuf.length / 1024)} KB)`);
}

async function injectOverlay(cdp, html, transparentBg = false) {
  await evalJs(
    cdp,
    `(() => {
      document.getElementById('__press-root')?.remove();
      if (${JSON.stringify(transparentBg)}) {
        // Hide underlying app completely so transparent captures only render the phone bezel.
        for (const el of document.body.children) {
          el.style.visibility = 'hidden';
        }
        document.documentElement.style.background = 'transparent';
        document.body.style.background = 'transparent';
      }
      const wrap = document.createElement('div');
      wrap.id = '__press-root';
      wrap.style.visibility = 'visible';
      wrap.innerHTML = ${JSON.stringify(html)};
      document.body.appendChild(wrap);
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    })()`,
  );
  await evalJs(
    cdp,
    `(async () => {
      await document.fonts.ready;
      const imgs = [...document.querySelectorAll('#__press-root img')];
      await Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : new Promise((r) => {
        img.addEventListener('load', r, { once: true });
        img.addEventListener('error', r, { once: true });
      })));
    })()`,
  );
  await sleep(120);
}

async function buildRoundedScreenMask(w, h, bottomRadius = 26) {
  const svg = Buffer.from(
    `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
      <path d="M0,0 H${w} V${h - bottomRadius} Q${w},${h} ${w - bottomRadius},${h} H${bottomRadius} Q0,${h} 0,${h - bottomRadius} Z" fill="white"/>
    </svg>`,
  );
  return sharp(svg).png().toBuffer();
}

async function encodeFramedGif({ name, bgPng, screenRect, frames, outFile }) {
  const { width: w, height: h } = await sharp(bgPng).metadata();
  const mask = await buildRoundedScreenMask(screenRect.w, screenRect.h, 24);
  const rawFrames = [];
  const delays = [];

  for (const frame of frames) {
    const resized = await sharp(frame.buf)
      .resize(screenRect.w, screenRect.h, { fit: "cover", position: "top", kernel: "lanczos3" })
      .ensureAlpha()
      .toBuffer();

    const masked = await sharp(resized)
      .composite([{ input: mask, blend: "dest-in" }])
      .png()
      .toBuffer();

    const composited = await sharp(bgPng)
      .composite([{ input: masked, left: screenRect.x, top: screenRect.y }])
      .removeAlpha()
      .raw()
      .toBuffer();

    rawFrames.push(composited);
    delays.push(frame.delayMs);
  }

  const combined = Buffer.concat(rawFrames);
  const gifBuf = await sharp(combined, {
    raw: { width: w, height: h * rawFrames.length, channels: 3, pageHeight: h },
  })
    .gif({
      delay: delays,
      loop: 0,
      colours: 128,
      effort: 6,
      dither: 0,
    })
    .toBuffer();

  const dest = path.join(OUT_GIFS, outFile);
  fs.writeFileSync(dest, gifBuf);
  console.log(`  gif  ${outFile} (${rawFrames.length} frames, ${Math.round(gifBuf.length / 1024)} KB)`);
}

function toDataUrl(buf) {
  return `data:image/png;base64,${buf.toString("base64")}`;
}

async function main() {
  console.log(`Connecting to Gleek at ${BASE_URL}...`);
  const { cdp, cleanup } = await launchBrowser();
  try {
    // Warm fonts once
    await setViewport(cdp, 390, 844, 3, true);
    await navigate(cdp, "/");

    const raw = {};
    if (!ONLY_PHONE_GIFS) {
      console.log("\n1. Capturing raw iPhone screenshots (390×844 @3x)...");

    // 01: Home Hero
    raw["01-home-hero"] = await capturePng(cdp);
    await saveRaw("01-home-hero.png", raw["01-home-hero"]);

    // 02: Live Search Preview
    await setSearchQuery(cdp, "Defying Gravity");
    await sleep(550);
    raw["02-home-search-live"] = await capturePng(cdp);
    await saveRaw("02-home-search-live.png", raw["02-home-search-live"]);

    // Clear search for clean Listen Sheet & Cast Grid
    await navigate(cdp, "/");

    // 03: Listen bottom sheet
    await evalJs(
      cdp,
      `(() => {
        const btns = [...document.querySelectorAll('section[aria-labelledby="pick-heading"] button')];
        const listenBtn = btns.find((b) => b.textContent?.includes('Listen'));
        if (!listenBtn) throw new Error('Listen button not found');
        listenBtn.click();
      })()`,
    );
    await sleep(600);
    raw["03-home-listen-sheet"] = await capturePng(cdp);
    await saveRaw("03-home-listen-sheet.png", raw["03-home-listen-sheet"]);

    // Close sheet & scroll to cast grid
    await evalJs(cdp, `document.querySelector('button[aria-label="Close listen chooser"]')?.click()`);
    await sleep(350);

    // Reveal all sections so opacity hits 1 and lazy portraits load
    await revealAllSections(cdp);

    // 04: Meet the glee club (cast grid)
    await evalJs(
      cdp,
      `(() => {
        const sec = document.querySelector('section[aria-labelledby="characters-heading"]');
        sec?.scrollIntoView({ block: 'start', behavior: 'instant' });
        window.scrollBy(0, -14);
      })()`,
    );
    await sleep(450);
    raw["04-home-cast-grid"] = await capturePng(cdp);
    await saveRaw("04-home-cast-grid.png", raw["04-home-cast-grid"]);

    // 05: Home Full Page Scroll (hide fixed TabBar only during stitch)
    await evalJs(
      cdp,
      `(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        const nav = document.querySelector('nav[aria-label="Main"]');
        if (nav) nav.style.visibility = 'hidden';
      })()`,
    );
    await sleep(250);
    const fullHeight = await evalJs(cdp, `document.documentElement.scrollHeight`);
    raw["05-home-full-scroll"] = await capturePng(cdp, {
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: 390, height: fullHeight, scale: 1 },
    });
    await saveRaw("05-home-full-scroll.png", raw["05-home-full-scroll"]);

    // 06: Song Detail — Reprise (Don't Stop Believin' — 7 episodes)
    await navigate(cdp, "/songs/dont-stop-believin");
    raw["06-song-reprise"] = await capturePng(cdp);
    await saveRaw("06-song-reprise.png", raw["06-song-reprise"]);

    // 07: Song Detail — Mashup (Rumour Has It / Someone Like You)
    await navigate(cdp, "/songs/rumour-has-it-someone-like-you");
    raw["07-song-mashup"] = await capturePng(cdp);
    await saveRaw("07-song-mashup.png", raw["07-song-mashup"]);

    // 08: Songs Catalog filtered by Rachel Berry
    await navigate(cdp, "/songs?character=rachel-berry");
    raw["08-songs-filtered"] = await capturePng(cdp);
    await saveRaw("08-songs-filtered.png", raw["08-songs-filtered"]);

    // 09: Episodes Season 1
    await navigate(cdp, "/episodes?season=1");
    raw["09-episodes-season"] = await capturePng(cdp);
    await saveRaw("09-episodes-season.png", raw["09-episodes-season"]);

      // 10: Episode Detail — S2E15 Sexy (matches carousel/slide-01.png specimen!)
      await navigate(cdp, "/episodes/s2e15");
      raw["10-episode-detail"] = await capturePng(cdp);
      await saveRaw("10-episode-detail.png", raw["10-episode-detail"]);
    }

    // -----------------------------------------------------------------------
    // 2. Animated GIFs (live capture at 390×844 @2x)
    // -----------------------------------------------------------------------
    const gifCaptures = {};
    if (!SKIP_GIFS) {
      console.log("\n2. Capturing animated interaction sequences...");
      await setViewport(cdp, 390, 844, 2, true);

      // GIF 1: Core flow — Search "Defying Gravity" → preview → tap → Song detail with disc reveal
      await navigate(cdp, "/");
      const searchFrames = [];
      searchFrames.push({ buf: await capturePng(cdp), delayMs: 900 });
      for (const step of ["De", "Defy", "Defyin", "Defying", "Defying Gr", "Defying Gravity"]) {
        await setSearchQuery(cdp, step);
        await sleep(step.length >= 2 ? 220 : 120);
        searchFrames.push({ buf: await capturePng(cdp), delayMs: step === "Defying Gravity" ? 1100 : 160 });
      }
      // Click first match to navigate to /songs/defying-gravity
      await evalJs(
        cdp,
        `(() => {
          const link = document.querySelector('a[href="/songs/defying-gravity"]');
          if (link) link.click();
        })()`,
      );
      for (const wait of [250, 180, 220, 350]) {
        await sleep(wait);
        searchFrames.push({ buf: await capturePng(cdp), delayMs: wait === 350 ? 1500 : 140 });
      }
      gifCaptures.searchToSong = searchFrames;

      // GIF 2: Listen sheet & browse tour
      await navigate(cdp, "/");
      const tourFrames = [];
      tourFrames.push({ buf: await capturePng(cdp), delayMs: 950 });
      await evalJs(
        cdp,
        `(() => {
          const btns = [...document.querySelectorAll('section[aria-labelledby="pick-heading"] button')];
          btns.find((b) => b.textContent?.includes('Listen'))?.click();
        })()`,
      );
      await sleep(160);
      tourFrames.push({ buf: await capturePng(cdp), delayMs: 120, modal: true });
      await sleep(360);
      tourFrames.push({ buf: await capturePng(cdp), delayMs: 1400, modal: true });
      await evalJs(cdp, `document.querySelector('button[aria-label="Close listen chooser"]')?.click()`);
      await sleep(350);
      // Jump to character-filtered songs
      await navigate(cdp, "/songs?character=rachel-berry");
      tourFrames.push({ buf: await capturePng(cdp), delayMs: 1300 });
      // Jump to Episodes S1
      await navigate(cdp, "/episodes?season=1");
      tourFrames.push({ buf: await capturePng(cdp), delayMs: 1100 });
      // Jump to S2E15 Sexy episode detail
      await navigate(cdp, "/episodes/s2e15");
      tourFrames.push({ buf: await capturePng(cdp), delayMs: 1500 });
      gifCaptures.listenAndBrowse = tourFrames;

      // GIF 3: Earlier this week pick swap (scroll to show Today's Pick + first Earlier rows)
      await navigate(cdp, "/");
      await revealAllSections(cdp);
      await evalJs(
        cdp,
        `(() => {
          const sec = document.querySelector('section[aria-labelledby="pick-heading"]');
          sec?.scrollIntoView({ block: 'start', behavior: 'instant' });
          window.scrollBy(0, -10);
        })()`,
      );
      await sleep(400);
      const pickFrames = [];
      pickFrames.push({ buf: await capturePng(cdp), delayMs: 1000 });
      const rowCount = await evalJs(
        cdp,
        `document.querySelectorAll('section[aria-labelledby="earlier-heading"] button[aria-pressed]').length`,
      );
      const indices = [0, 1, 2].filter((i) => i < rowCount);
      for (const idx of indices) {
        await evalJs(
          cdp,
          `(() => {
            const btns = document.querySelectorAll('section[aria-labelledby="earlier-heading"] button[aria-pressed]');
            btns[${idx}]?.click();
          })()`,
        );
        await sleep(160);
        // Re-keep Today's Pick in view if auto-scroll shifted slightly
        await evalJs(
          cdp,
          `(() => {
            const sec = document.querySelector('section[aria-labelledby="pick-heading"]');
            sec?.scrollIntoView({ block: 'start', behavior: 'instant' });
            window.scrollBy(0, -10);
          })()`,
        );
        await sleep(120);
        pickFrames.push({ buf: await capturePng(cdp), delayMs: 130 });
        await sleep(500);
        pickFrames.push({ buf: await capturePng(cdp), delayMs: 1200 });
      }
      gifCaptures.pickSwap = pickFrames;
    }

    // -----------------------------------------------------------------------
    // 3. Render Poster Press iPhone-framed PNGs (1080×1350 @1x = crisp exact px)
    // -----------------------------------------------------------------------
    if (!ONLY_PHONE_GIFS) {
    console.log("\n3. Rendering Poster Press phone-framed PNGs...");
    await navigate(cdp, "/"); // ensure fonts stay loaded on same origin
    await setViewport(cdp, 1080, 1350, 1, false);

    const framedSpecs = [
      {
        key: "01-home-hero",
        indexLabel: "01 / 09",
        eyebrow: "Gleek · Home",
        headline: "Who sang that song?",
        accentWord: "song?",
        subtitle: "Instant search, daily vinyl pick, and quick cast browsing across all 6 seasons.",
      },
      {
        key: "02-home-search-live",
        indexLabel: "02 / 09",
        eyebrow: "Gleek · Fuzzy Search",
        headline: "Find the episode fast",
        accentWord: "episode",
        subtitle: "Search by song title, singer, actor, or episode code — typos tolerated.",
      },
      {
        key: "03-home-listen-sheet",
        indexLabel: "03 / 09",
        eyebrow: "Gleek · Listen Sheet",
        headline: "Straight to the cast version",
        accentWord: "cast version",
        subtitle: "One-tap Spotify & YouTube links in a tactile bottom sheet. No embeds.",
        statusBg: "#8B877E",
        darkStatus: false,
      },
      {
        key: "04-home-cast-grid",
        indexLabel: "04 / 09",
        eyebrow: "Gleek · Cast Discovery",
        headline: "Browse by every voice",
        accentWord: "voice",
        subtitle: "47 characters with full-color portraits and instant song filters.",
      },
      {
        key: "06-song-reprise",
        indexLabel: "05 / 09",
        eyebrow: "Gleek · Song Detail",
        headline: "Every reprise tracked",
        accentWord: "reprise",
        subtitle: "Don’t Stop Believin’ spans 7 episodes — credited singers & air dates included.",
      },
      {
        key: "07-song-mashup",
        indexLabel: "06 / 09",
        eyebrow: "Gleek · Mashups",
        headline: "Built for real Glee edge cases",
        accentWord: "edge cases",
        subtitle: "Duets, ensembles, mashup parts, and reprisals modeled cleanly from day one.",
      },
      {
        key: "08-songs-filtered",
        indexLabel: "07 / 09",
        eyebrow: "Gleek · Song Catalog",
        headline: "Filter all 714 songs",
        accentWord: "714 songs",
        subtitle: "Stack search, season pills, and character filters with instant results.",
      },
      {
        key: "09-episodes-season",
        indexLabel: "08 / 09",
        eyebrow: "Gleek · Episode Index",
        headline: "121 episodes in order",
        accentWord: "121 episodes",
        subtitle: "Jump through Seasons 1–6 in broadcast order with live song counts.",
      },
      {
        key: "10-episode-detail",
        indexLabel: "09 / 09",
        eyebrow: "Gleek · Episode Tracklist",
        headline: "Full setlist per episode",
        accentWord: "setlist",
        subtitle: "Air dates, summaries, numbered tracklists, and quick episode hopping.",
      },
    ];

    for (const spec of framedSpecs) {
      const html = renderPortraitFrameHtml({
        eyebrow: spec.eyebrow,
        indexLabel: spec.indexLabel,
        headline: spec.headline,
        accentWord: spec.accentWord,
        subtitle: spec.subtitle,
        imgDataUrl: toDataUrl(raw[spec.key]),
        statusBg: spec.statusBg || "#FBF6E9",
        darkStatus: spec.darkStatus ?? true,
      });
      await injectOverlay(cdp, html);
      const buf = await capturePng(cdp);
      const dest = path.join(OUT_FRAMED, `${spec.key}.png`);
      fs.writeFileSync(dest, buf);
      console.log(`  png  ${spec.key}.png (${Math.round(buf.length / 1024)} KB)`);
    }

    // Overview landscape showcase (1600×1000)
    await setViewport(cdp, 1600, 1000, 1, false);
    const overviewHtml = renderOverviewHtml({
      heroDataUrl: toDataUrl(raw["01-home-hero"]),
      searchDataUrl: toDataUrl(raw["02-home-search-live"]),
      songDataUrl: toDataUrl(raw["06-song-reprise"]),
    });
    await injectOverlay(cdp, overviewHtml);
    const overviewBuf = await capturePng(cdp);
    fs.writeFileSync(path.join(OUT_FRAMED, "overview-showcase.png"), overviewBuf);
    console.log(`  png  overview-showcase.png (${Math.round(overviewBuf.length / 1024)} KB)`);
    }

    // -----------------------------------------------------------------------
    // 4. Render GIF backdrop templates & encode animated GIFs
    // -----------------------------------------------------------------------
    if (!SKIP_GIFS) {
      console.log("\n4. Encoding animated GIFs (Poster Press phone frame)...");
      const gifW = 540;
      const gifH = 675;
      // 390×844 aspect ratio scaled inside 540×675 canvas
      const screenH = 446;
      const screenW = Math.round((390 / 844) * screenH); // 206px — crisp! Wait: let's maximize screen width nicely:
      // Let's use 600×750 canvas so phone screen is larger and ultra legible!
      const W = 600;
      const H = 750;
      const sH = 492;
      const sW = Math.round((390 / 844) * sH); // 227px
      const screenRect = {
        x: Math.round((W - sW) / 2),
        y: 184,
        w: sW,
        h: sH,
      };
      await setViewport(cdp, W, H, 1, false);

      const gifSpecs = [
        {
          outFile: "01-search-to-song.gif",
          eyebrow: "Gleek · Core Flow",
          tag: "Search → Song",
          headline: "From song title to episode",
          accentWord: "episode",
          subtitle: "Type once, tap the match, see every singer and scene.",
          frames: gifCaptures.searchToSong,
        },
        {
          outFile: "02-listen-and-browse.gif",
          eyebrow: "Gleek · Quick Tour",
          tag: "Walkthrough",
          headline: "Search, listen & explore",
          accentWord: "listen",
          subtitle: "Bottom-sheet links, character filters, and episode setlists.",
          frames: gifCaptures.listenAndBrowse,
        },
        {
          outFile: "03-daily-pick-swap.gif",
          eyebrow: "Gleek · Daily Pick",
          tag: "Motion",
          headline: "Spin through earlier picks",
          accentWord: "earlier picks",
          subtitle: "Tactile rail transitions and pressed-vinyl reveals.",
          frames: gifCaptures.pickSwap,
        },
      ];

      if (!ONLY_PHONE_GIFS) {
        for (const gs of gifSpecs) {
          const bgHtml = renderGifOverlayHtml({
            w: W,
            h: H,
            eyebrow: gs.eyebrow,
            tag: gs.tag,
            headline: gs.headline,
            accentWord: gs.accentWord,
            subtitle: gs.subtitle,
            screenRect,
          });
          await injectOverlay(cdp, bgHtml);
          const bgPng = await capturePng(cdp);
          await encodeFramedGif({
            name: gs.outFile,
            bgPng,
            screenRect,
            frames: gs.frames,
            outFile: gs.outFile,
          });
        }
      }

      // 5. Transparent phone-only animated GIFs (just bezel + screenshot, no background)
      console.log("\n5. Encoding transparent phone-only animated GIFs...");
      const pScreenW = 300;
      const pScreenH = Math.round((844 / 390) * pScreenW); // 649px
      const pStatusH = 28;
      const pBezel = 10;
      const pBezelW = pScreenW + pBezel * 2; // 320px
      const pBezelH = pStatusH + pScreenH + pBezel * 2; // 697px
      const pPadX = 6; // space for 3px side buttons
      const pPadY = 4;
      const pW = pBezelW + pPadX * 2; // 332px
      const pH = pBezelH + pPadY * 2; // 705px
      const pScreenRect = {
        x: pPadX + pBezel,
        y: pPadY + pBezel + pStatusH,
        w: pScreenW,
        h: pScreenH,
      };
      await navigate(cdp, "/");
      await setViewport(cdp, pW, pH, 1, false);
      await cdp.send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });

      const phoneOverlayLight = renderPhoneOnlyOverlayHtml({
        w: pW,
        h: pH,
        screenRect: pScreenRect,
        bezelLeft: pPadX,
        bezelTop: pPadY,
        bezelW: pBezelW,
        bezelH: pBezelH,
        statusH: pStatusH,
        statusBg: "#FBF6E9",
        darkStatus: true,
      });
      await injectOverlay(cdp, phoneOverlayLight, true);
      const phoneBgPng = await capturePng(cdp, { omitBackground: true });

      const phoneOverlayModal = renderPhoneOnlyOverlayHtml({
        w: pW,
        h: pH,
        screenRect: pScreenRect,
        bezelLeft: pPadX,
        bezelTop: pPadY,
        bezelW: pBezelW,
        bezelH: pBezelH,
        statusH: pStatusH,
        statusBg: "#8B877E",
        darkStatus: false,
      });
      await injectOverlay(cdp, phoneOverlayModal, true);
      const phoneBgModalPng = await capturePng(cdp, { omitBackground: true });

      await cdp.send("Emulation.setDefaultBackgroundColorOverride");

      for (const gs of gifSpecs) {
        const outPhone = gs.outFile.replace(/\.gif$/, "-phone.gif");
        await encodeTransparentPhoneGif({
          bgPng: phoneBgPng,
          bgPngModal: phoneBgModalPng,
          screenRect: pScreenRect,
          frames: gs.frames,
          outFile: outPhone,
        });
      }
      void gifW;
      void gifH;
    }

    console.log("\nDone! Files saved under screenshots/{raw,framed,gifs}/");
  } finally {
    cleanup();
  }
}

main().catch((err) => {
  console.error("ERROR:", err);
  process.exit(1);
});
