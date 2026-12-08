// ==UserScript==
// @name         TikTok LIVE Local CSV Recorder
// @namespace    local.tiktok-live-recorder
// @version      1.2.0
// @description  Record read-only LIVE dashboard snapshots to local CSV files.
// @match        https://shop.tiktok.com/workbench/live/overview*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @connect      127.0.0.1
// ==/UserScript==

(function () {
  "use strict";

  const API = "http://127.0.0.1:8765";
  const INTERVAL_MS = 5 * 60 * 1000;
  const ROOT_ID = "tt-live-local-csv-recorder";

  if (document.getElementById(ROOT_ID)) return;

  let sessionId = "";
  let recording = false;
  let sampling = false;
  let timer = 0;
  let ticker = 0;
  let startedAtMs = 0;
  let endedAtMs = 0;
  let nextSampleAt = 0;
  let sampleCount = 0;
  let outputDir = "";

  function request(path, payload) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: payload ? "POST" : "GET",
        url: `${API}${path}`,
        headers: payload ? { "Content-Type": "application/json" } : {},
        data: payload ? JSON.stringify(payload) : undefined,
        timeout: 10000,
        onload(response) {
          let result;
          try {
            result = JSON.parse(response.responseText || "{}");
          } catch (_error) {
            reject(new Error("Local recorder returned an unreadable response."));
            return;
          }
          if (response.status < 200 || response.status >= 300 || result.ok === false) {
            reject(new Error(result.error || `Local recorder returned HTTP ${response.status}.`));
            return;
          }
          resolve(result);
        },
        onerror() {
          reject(new Error("Cannot reach the local recorder. Start start_recorder.bat first."));
        },
        ontimeout() {
          reject(new Error("The local recorder did not respond in time."));
        },
      });
    });
  }

  function normalize(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function exactText(root, text) {
    return [...root.querySelectorAll("*")]
      .filter((element) => normalize(element.textContent) === text)
      .sort((a, b) => a.querySelectorAll("*").length - b.querySelectorAll("*").length)[0] || null;
  }

  function labelValue(root, label) {
    const element = exactText(root, label);
    if (!element) return "";
    const value = element.closest(".w-full")?.querySelector(".arco-statistic-value");
    if (value) return normalize(value.textContent).replace(/\s+/g, "");
    return normalize(element.parentElement?.innerText).replace(label, "").trim();
  }

  function pillValue(root, label) {
    const element = exactText(root, label);
    return element ? normalize(element.parentElement?.innerText).replace(label, "").trim() : "";
  }

  function gmvValue(root) {
    const label = exactText(root, "Attributed GMV (RM)");
    if (!label) return "";
    let card = label;
    while (card && !card.querySelector(".ecom-screen-animated-number-container")) {
      card = card.parentElement;
    }
    const inside = card?.querySelector(".ecom-screen-animated-number-container .odometer-inside");
    if (!inside) return "";
    return [...inside.children].map((part) => {
      if (part.classList.contains("odometer-formatting-mark")) return normalize(part.textContent);
      return normalize(part.querySelector(".odometer-value")?.textContent);
    }).join("");
  }

  function liveDuration() {
    const label = exactText(document, "Duration");
    const text = normalize(label?.parentElement?.innerText);
    return text.replace(/^Duration\s*/i, "").replace(/\s+[A-Z][a-z]{2}\s+\d{1,2},.*$/, "").trim();
  }

  function accountUsername() {
    const durationLabel = exactText(document, "Duration");
    const headerText = normalize(durationLabel?.parentElement?.parentElement?.innerText);
    const headerPrefix = headerText.split(/\bDuration\b/i, 1)[0].trim();
    const match = headerPrefix.match(/@?([A-Za-z0-9._-]{2,40})\s*$/);
    return match ? match[1].replace(/^@/, "") : "";
  }

  function readTraffic() {
    const tables = [...document.querySelectorAll("table")];
    const table = tables.find((candidate) => {
      const headers = [...(candidate.rows[0]?.cells || [])].map((cell) => normalize(cell.innerText));
      return headers[0] === "Channel"
        && headers.includes("Attributed GMV")
        && headers.includes("Impressions")
        && headers.includes("Views");
    });
    if (!table) throw new Error("Traffic-source table is not ready.");
    return [...table.rows].slice(1).map((row) => [...row.cells].map((cell) => normalize(cell.innerText)))
      .filter((cells) => cells.length >= 4 && cells[0])
      .map((cells) => ({
        channel: cells[0],
        attributed_gmv_pct: cells[1],
        impressions_pct: cells[2],
        views_pct: cells[3],
      }));
  }

  function readProducts() {
    const dataTable = [...document.querySelectorAll("table")].find((table) => {
      const firstCell = table.rows[0]?.cells[0];
      return firstCell && /^\d+\s/.test(normalize(firstCell.innerText))
        && /ID:\s*\d+/i.test(normalize(firstCell.innerText));
    });
    if (!dataTable) throw new Error("Product table is not ready.");
    return [...dataTable.rows].map((row) => [...row.cells].map((cell) => normalize(cell.innerText)))
      .filter((cells) => cells.length >= 8 && /^\d+\s/.test(cells[0]))
      .map((cells) => {
        const idMatch = cells[0].match(/\bID:\s*(\d+)/i);
        return {
          product_id: idMatch ? idMatch[1] : "",
          product_name: cells[0].replace(/^\d+\s*/, "").replace(/\s+ID:\s*\d+.*$/i, "").trim(),
          pinned: cells[1].toLowerCase() === "pinned" ? "yes" : "no",
          attributed_gmv_rm: cells[2].replace(/^RM\s*/i, "").replace(/,/g, ""),
          product_impressions: cells[3].replace(/,/g, ""),
          ctr: cells[4],
          added_to_cart: cells[5],
          available_stock: cells[6].replace(/,/g, ""),
          attributed_items_sold: cells[7],
        };
      });
  }

  function readDashboard() {
    const title = exactText(document, "Attributed GMV (RM)");
    if (!title) throw new Error("LIVE summary card is not ready.");
    let card = title;
    while (card && !card.querySelector(".ecom-screen-animated-number-container")) {
      card = card.parentElement;
    }
    if (!card) throw new Error("LIVE summary card is not ready.");

    const metrics = {
      attributed_gmv_rm: gmvValue(card),
      attributed_items_sold: pillValue(card, "Attributed items sold"),
      viewers: pillValue(card, "Viewers"),
      ads_cost_rm: labelValue(card, "Ads Cost"),
      gmv_max_roi: labelValue(card, "GMV Max ROI"),
      tap_through_rate: labelValue(card, "Tap-through rate"),
      ctr: labelValue(card, "CTR"),
      ctor: labelValue(card, "CTOR"),
      impressions: labelValue(card, "Impressions"),
      avg_viewing_duration: labelValue(card, "Avg. viewing duration"),
      attributed_sku_orders: labelValue(card, "Attributed SKU orders"),
    };
    if (!metrics.attributed_gmv_rm || !metrics.ads_cost_rm) {
      throw new Error("LIVE summary values are still loading. Try again shortly.");
    }

    const username = accountUsername();
    if (!username) {
      throw new Error("Could not read the account username from the dashboard header.");
    }

    return {
      captured_at: new Date().toISOString(),
      account_username: username,
      room_id: new URL(location.href).searchParams.get("room_id") || "",
      live_duration: liveDuration(),
      metrics,
      products: readProducts(),
      traffic: readTraffic(),
    };
  }

  const root = document.createElement("div");
  root.id = ROOT_ID;
  const shadow = root.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      .panel { position: fixed; right: 18px; bottom: 18px; z-index: 2147483647;
        width: 320px; color: #f5f7fa; background: #17191c; border: 1px solid #444;
        border-radius: 10px; box-shadow: 0 8px 28px #0008; font: 13px/1.4 Arial,sans-serif; }
      .head { display:flex; align-items:center; justify-content:space-between;
        padding: 11px 13px; border-bottom: 1px solid #34383d; font-weight:700; }
      .body { padding: 12px 13px; }
      .status { min-height: 34px; color: #c8cdd3; white-space: pre-wrap; overflow-wrap:anywhere; }
      .timers { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin:4px 0 10px;
        color:#aab2bb; font-size:12px; }
      .timers strong { display:block; margin-top:2px; color:#f5f7fa; font-size:15px; }
      .buttons { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
      button { border:0; border-radius:6px; padding:8px 12px; cursor:pointer;
        font:600 13px Arial,sans-serif; }
      button:disabled { opacity:.5; cursor:default; }
      button[hidden] { display:none; }
      #start { color:#081314; background:#19c6b3; }
      #stop { color:#fff; background:#555b62; }
      #open-folder { color:#f5f7fa; background:#343a40; }
      .account { padding:8px 13px 0; color:#aab2bb; font-size:12px; }
      .small { margin-top:8px; color:#929aa3; font-size:11px; }
    </style>
    <section class="panel" aria-label="TikTok LIVE CSV recorder">
      <div class="head"><span>LIVE CSV Recorder</span><span id="state">Idle</span></div>
      <div class="account" id="account">Account: checking…</div>
      <div class="body">
        <div class="status" id="status">Start the local recorder, then press Start.</div>
        <div class="timers">
          <div>Elapsed<strong id="elapsed">—</strong></div>
          <div>Next snapshot<strong id="countdown">—</strong></div>
        </div>
        <div class="buttons">
          <button id="start" type="button">Start recording</button>
          <button id="stop" type="button" hidden>Stop</button>
          <button id="open-folder" type="button" disabled>Open CSV folder</button>
        </div>
        <div class="small">Read-only · immediate sample, then every 5 minutes</div>
      </div>
    </section>`;
  document.documentElement.appendChild(root);

  const statusNode = shadow.getElementById("status");
  const stateNode = shadow.getElementById("state");
  const startButton = shadow.getElementById("start");
  const stopButton = shadow.getElementById("stop");
  const openFolderButton = shadow.getElementById("open-folder");
  const elapsedNode = shadow.getElementById("elapsed");
  const countdownNode = shadow.getElementById("countdown");
  const accountNode = shadow.getElementById("account");

  function setAccount(username) {
    accountNode.textContent = username ? `Account: @${username}` : "Account: not detected";
  }

  function formatElapsed(milliseconds) {
    const total = Math.max(0, Math.floor(milliseconds / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function formatCountdown(milliseconds) {
    const total = Math.max(0, Math.ceil(milliseconds / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    return hours
      ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
      : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function updateTimers() {
    const end = recording ? Date.now() : (endedAtMs || 0);
    elapsedNode.textContent = startedAtMs && end ? formatElapsed(end - startedAtMs) : "—";
    countdownNode.textContent = recording && nextSampleAt
      ? formatCountdown(nextSampleAt - Date.now())
      : "—";
  }

  function rememberOutput(path) {
    if (path) outputDir = path;
    openFolderButton.disabled = !outputDir;
  }

  function setUi(active, message, label = active ? "Recording" : "Idle") {
    recording = active;
    stateNode.textContent = label;
    startButton.hidden = active;
    stopButton.hidden = !active;
    startButton.disabled = active || sampling;
    stopButton.disabled = !active || sampling;
    rememberOutput(outputDir);
    statusNode.textContent = message;
    updateTimers();
  }

  async function saveSample() {
    sampling = true;
    stopButton.disabled = true;
    try {
      const sample = readDashboard();
      const result = await request("/sample", { session_id: sessionId, ...sample });
      sampleCount = result.sample_count || sampleCount;
      rememberOutput(result.output_dir);
      if (result.auto_stopped) {
        window.clearTimeout(timer);
        sessionId = "";
        endedAtMs = Date.now();
        nextSampleAt = 0;
        setUi(false, `Auto-stopped: no dashboard data changes for 10 minutes.\nSample ${sampleCount} saved.\n${outputDir}`, "Auto-stopped");
        return true;
      }
      setUi(true, `Saved sample ${sampleCount}. Next snapshot in 5 minutes.`);
      return false;
    } finally {
      sampling = false;
      stopButton.disabled = !recording;
    }
  }

  function scheduleNext(delay = INTERVAL_MS) {
    window.clearTimeout(timer);
    nextSampleAt = Date.now() + delay;
    updateTimers();
    timer = window.setTimeout(async () => {
      if (!recording) return;
      try {
        const autoStopped = await saveSample();
        if (autoStopped) return;
      } catch (error) {
        try {
          const status = await request("/status");
          if (!status.active) {
            sessionId = "";
            endedAtMs = Date.now();
            rememberOutput(status.last_session?.output_dir);
            setUi(false, `Recording ended. ${error.message}`);
            return;
          }
        } catch (_statusError) {
          // Keep the session state so the next timer can retry after a transient local outage.
        }
        setUi(true, `Sample not saved: ${error.message}\nWill retry in 5 minutes.`);
      }
      if (recording) scheduleNext(INTERVAL_MS);
    }, delay);
  }

  async function startRecording() {
    startButton.disabled = true;
    try {
      await request("/health");
      const sample = readDashboard();
      const started = await request("/start", {
        room_id: sample.room_id,
        account_username: sample.account_username,
        started_at: sample.captured_at,
      });
      sessionId = started.session_id;
      setAccount(started.account_username || sample.account_username);
      startedAtMs = Date.parse(started.started_at || sample.captured_at) || Date.now();
      endedAtMs = 0;
      sampleCount = 0;
      rememberOutput(started.output_dir);
      const result = await request("/sample", { session_id: sessionId, ...sample });
      sampleCount = result.sample_count || 1;
      setUi(true, `Recording started. Sample ${sampleCount} saved.\n${outputDir}`);
      scheduleNext();
    } catch (error) {
      if (sessionId) {
        try {
          await request("/stop", { session_id: sessionId });
        } catch (_stopError) {
          // Keep the original error visible; a stale server session expires automatically.
        }
      }
      sessionId = "";
      setUi(false, error.message);
    }
  }

  async function stopRecording() {
    stopButton.disabled = true;
    window.clearTimeout(timer);
    try {
      const result = await request("/stop", { session_id: sessionId });
      sessionId = "";
      endedAtMs = Date.now();
      nextSampleAt = 0;
      sampleCount = result.sample_count || sampleCount;
      rememberOutput(result.output_dir);
      setUi(false, `Stopped after ${sampleCount} samples.\n${outputDir}`, "Stopped");
    } catch (error) {
      setUi(true, `Could not stop: ${error.message}`);
      stopButton.disabled = false;
    }
  }

  async function openFolder() {
    openFolderButton.disabled = true;
    try {
      const result = await request("/open", {});
      rememberOutput(result.output_dir);
      statusNode.textContent = `Opened recording folder.\n${outputDir}`;
    } catch (error) {
      statusNode.textContent = error.message;
    } finally {
      openFolderButton.disabled = !outputDir;
    }
  }

  async function resumeIfActive() {
    try {
      const status = await request("/status");
      if (!status.active) {
        const lastSession = status.last_session;
        setAccount(lastSession?.account_username || accountUsername());
        rememberOutput(lastSession?.output_dir);
        if (lastSession?.session_id) {
          sampleCount = lastSession.sample_count || 0;
          startedAtMs = Date.parse(lastSession.started_at || "") || 0;
          endedAtMs = Date.parse(lastSession.ended_at || "") || 0;
          const label = lastSession.stop_reason === "unchanged" ? "Auto-stopped" : "Idle";
          const message = lastSession.stop_reason === "unchanged"
            ? `Auto-stopped: no dashboard data changes for 10 minutes.\n${outputDir}`
            : `Ready. Previous recording folder:\n${outputDir}`;
          setUi(false, message, label);
        } else {
          setUi(false, "Ready. Press Start when the LIVE is underway.");
        }
        return;
      }
      sessionId = status.session_id;
      setAccount(status.account_username || accountUsername());
      startedAtMs = Date.parse(status.started_at || "") || Date.now();
      endedAtMs = 0;
      sampleCount = status.sample_count || 0;
      rememberOutput(status.output_dir);
      setUi(true, `Recording resumed (${status.sample_count} samples).\n${status.output_dir}`);
      const lastSample = status.last_sample_at ? Date.parse(status.last_sample_at) : NaN;
      const elapsed = Number.isFinite(lastSample) ? Date.now() - lastSample : INTERVAL_MS;
      scheduleNext(Math.max(1000, INTERVAL_MS - elapsed));
    } catch (_error) {
      setUi(false, "Local recorder offline. Start start_recorder.bat first.");
    }
  }

  startButton.addEventListener("click", startRecording);
  stopButton.addEventListener("click", stopRecording);
  openFolderButton.addEventListener("click", openFolder);
  setAccount(accountUsername());
  ticker = window.setInterval(updateTimers, 1000);
  resumeIfActive();
})();
