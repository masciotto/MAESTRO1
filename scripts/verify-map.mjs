import puppeteer from "puppeteer-core";

const url = process.env.APP_URL ?? "http://localhost:3001";
const shot = process.env.SHOT_PATH ?? "/tmp/opencode/maestro-map.png";
const MAX_ZOOM_STEPS = Number(process.env.ZOOM_STEPS ?? 8);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--window-size=1440,900"],
  defaultViewport: { width: 1440, height: 900 },
});

const page = await browser.newPage();
const errors = [];
const postsCalls = [];
const tileCalls = [];
page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
});
page.on("response", (res) => {
  const u = res.url();
  if (u.includes("/api/v1/posts") || u.includes("/api/v1/categories") || u.includes("/api/v1/config")) {
    postsCalls.push({ status: res.status(), url: u.replace(/^https?:\/\/[^/]+/, "") });
  }
  if (u.includes("tile.") || u.includes("tiles.") || u.includes("arcgisonline")) {
    tileCalls.push({ status: res.status(), host: new URL(u).host });
  }
});

const postsRequests = () => postsCalls.filter((c) => c.url.startsWith("/api/v1/posts"));

await page.evaluateOnNewDocument(() => {
  try {
    localStorage.setItem("maestro:theme", "light");
  } catch {
    /* localStorage non disponibile */
  }
});

await page.goto(url, { waitUntil: "load", timeout: 60000 });

let markerCount = 0;
for (let i = 0; i < 30; i++) {
  markerCount = await page.evaluate(
    () => document.querySelectorAll(".maplibregl-marker").length,
  );
  if (markerCount > 0) break;
  await sleep(500);
}

const world = await page.evaluate(() => ({
  canvas: Boolean(document.querySelector("canvas")),
  markers: document.querySelectorAll(".maplibregl-marker").length,
  clusters: [...document.querySelectorAll(".maplibregl-marker")].filter(
    (el) => !el.querySelector("svg"),
  ).length,
  footer: document.querySelector("footer")?.innerText?.replace(/\s+/g, " ").trim() ?? "",
}));

await page.screenshot({ path: shot });

const clickMarker = (wantCluster) =>
  page.evaluate((clusterOnly) => {
    const marker = [...document.querySelectorAll(".maplibregl-marker")].find((el) =>
      clusterOnly ? !el.querySelector("svg") : Boolean(el.querySelector("svg")),
    );
    if (!(marker instanceof HTMLElement)) return false;
    marker.click();
    return true;
  }, wantCluster);

let flags = 0;
for (let i = 0; i < MAX_ZOOM_STEPS; i++) {
  flags = await page.evaluate(
    () => document.querySelectorAll(".maplibregl-marker svg").length,
  );
  if (flags > 0) break;
  if (!(await clickMarker(true))) break;
  await sleep(900);
}

flags = await page.evaluate(
  () => document.querySelectorAll(".maplibregl-marker svg").length,
);
await page.screenshot({ path: shot.replace(/\.png$/, "-zoom.png") });

let panelOpen = false;
let panelTitle = "";
if (flags > 0) {
  await clickMarker(false);
  await sleep(900);
  panelOpen = await page.evaluate(
    () => document.querySelector('aside[aria-label="Contenuto selezionato"]') !== null,
  );
  panelTitle = await page.evaluate(
    () =>
      document
        .querySelector('aside[aria-label="Contenuto selezionato"] h2')
        ?.textContent?.trim() ?? "",
  );
  await page.screenshot({ path: shot.replace(/\.png$/, "-panel.png") });
}

let filterChanged = false;
if (panelOpen) {
  const before = postsRequests().length;
  const clicked = await page.evaluate(() => {
    const legend = [...document.querySelectorAll("div")].find(
      (d) => d.childElementCount > 0 && d.textContent?.trimStart().startsWith("Bandiere"),
    );
    const chip = [...(legend?.querySelectorAll("button") ?? [])].find(
      (b) => b.textContent?.trim() !== "mostra tutte",
    );
    if (!(chip instanceof HTMLElement)) return false;
    chip.click();
    return true;
  });
  if (clicked) {
    for (let i = 0; i < 30; i++) {
      if (postsRequests().length > before) break;
      await sleep(250);
    }
    filterChanged =
      postsRequests().slice(before).some((c) => c.url.includes("categories=")) ||
      postsRequests().some((c) => c.url.includes("categories="));
  }
  await page.screenshot({ path: shot.replace(/\.png$/, "-filter.png") });
}

const darkTilesBefore = () =>
  tileCalls.filter((c) => c.host.includes("arcgisonline")).length;

let darkThemeOk = false;
const clickedTheme = await page.evaluate(() => {
  const btn = document.querySelector('button[aria-label="Cambia tema mappa"]');
  if (!(btn instanceof HTMLElement)) return false;
  btn.click();
  return true;
});
if (clickedTheme) {
  for (let i = 0; i < 40; i++) {
    if (darkTilesBefore() >= 5) break;
    await sleep(250);
  }
  darkThemeOk = darkTilesBefore() >= 5;
  await page.screenshot({ path: shot.replace(/\.png$/, "-dark.png") });
}

let mobileOk = false;
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.reload({ waitUntil: "load", timeout: 60000 });
for (let i = 0; i < 30; i++) {
  markerCount = await page.evaluate(
    () => document.querySelectorAll(".maplibregl-marker").length,
  );
  if (markerCount > 0) break;
  await sleep(500);
}
mobileOk = await page.evaluate(() => {
  const canvas = Boolean(document.querySelector("canvas"));
  const markers = document.querySelectorAll(".maplibregl-marker").length;
  const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
  return canvas && markers > 0 && !overflow;
});
await page.screenshot({ path: shot.replace(/\.png$/, "-mobile.png") });

await browser.close();

const statusesOk = postsCalls.every((c) => c.status === 200);
const lightTilesOk = tileCalls.filter((c) => c.host.includes("tile.openstreetmap.org") && c.status === 200).length >= 5;
const ok =
  world.canvas &&
  world.markers > 0 &&
  flags > 0 &&
  panelOpen &&
  filterChanged &&
  darkThemeOk &&
  mobileOk &&
  statusesOk &&
  lightTilesOk &&
  errors.length === 0;

console.log(
  JSON.stringify(
    {
      ok,
      world,
      flags,
      panelOpen,
      panelTitle,
      filterChanged,
      darkThemeOk,
      mobileOk,
      tiles: {
        total: tileCalls.length,
        ok: tileCalls.filter((c) => c.status === 200).length,
        light: tileCalls.filter((c) => c.host.includes("tile.openstreetmap.org")).length,
        dark: darkTilesBefore(),
      },
      postsCalls,
      errors,
    },
    null,
    2,
  ),
);
process.exit(ok ? 0 : 1);
