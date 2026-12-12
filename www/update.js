/* Automatic updates.
   Windows (installed): electron-updater downloads the new version; one click restarts into it.
   Windows portable: a banner links to the new installer.
   Android: the app part (screens, rules) updates itself from the GitHub release ("live update");
   only when the Android shell itself changed (n-level) a banner offers the new APK. */
(async () => {
  const UI = window.AcUI, REPO = "luchianul/acontable", V = window.APP_VERSION || "0.0.0";
  const newer = (a, b) => {
    a = String(a).split(".").map(Number); b = String(b).split(".").map(Number);
    for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
    return false;
  };
  const openLink = url => { const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); };
  async function latest() {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const rel = await r.json();
    return { ver: String(rel.tag_name || "").replace(/^v/, ""), assets: rel.assets || [] };
  }
  const find = (assets, re) => assets.find(a => re.test(a.name));

  /* ----- Windows / desktop ----- */
  const D = window.acDesktop;
  if (D && !D.portable) {
    D.onStatus(s => {
      if (s.state === "downloaded") UI.banner(`Version ${s.version} is ready.`, "Restart and update", () => D.install());
      else if (s.state === "available") UI.info(`Downloading version ${s.version}…`);
      else if (s.state === "progress") UI.info(`Downloading the update… ${s.percent}%`);
      else if (s.state === "none") UI.info(`You have the latest version (${V}).`);
      else if (s.state === "error") UI.info("Couldn't check for updates right now.");
    });
    UI.onCheck(() => { UI.info("Checking…"); D.check(); });
    return;
  }

  /* ----- Android ----- */
  const cap = window.Capacitor;
  const U = cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.CapacitorUpdater;
  if (U) { try { await U.notifyAppReady(); } catch (e) {} }
  let busy = false;

  async function check(manual) {
    if (busy) return; busy = true;
    try {
      if (manual) UI.info("Checking…");
      const { ver, assets } = await latest();
      if (!newer(ver, V)) { if (manual) UI.info(`You have the latest version (${V}).`); return; }

      if (D && D.portable) {           // portable exe: point to the installer
        const exe = find(assets, /Setup.*\.exe$/);
        if (exe) UI.banner(`Version ${ver} is available.`, "Download", () => openLink(exe.browser_download_url));
        return;
      }
      if (!U) { if (manual) UI.info(`Version ${ver} is available on GitHub.`); return; }

      const web = find(assets, /^acontable-web-.*-n\d+\.zip$/);
      const need = web ? +web.name.match(/-n(\d+)\.zip$/)[1] : Infinity;
      let have = 1;
      try { const b = await U.getBuiltinVersion(); const m = String(b.version || "").match(/-n(\d+)$/); if (m) have = +m[1]; } catch (e) {}
      if (need > have) {
        const apk = find(assets, /\.apk$/);
        if (apk) UI.banner(`Version ${ver} needs a new app install.`, "Download update", () => openLink(apk.browser_download_url));
        return;
      }
      UI.info(`Downloading version ${ver}…`);
      const bundle = await U.download({ url: web.browser_download_url, version: ver });
      await U.next({ id: bundle.id });     // used automatically at the next start
      UI.info(`Version ${ver} is downloaded and will be used next time you open the app.`);
      UI.banner(`Version ${ver} is ready.`, "Restart now", () => U.set({ id: bundle.id }));
    } catch (e) {
      if (manual) UI.info("Couldn't check for updates. Are you online?");
    } finally { busy = false; }
  }
  UI.onCheck(() => check(true));
  if (U || (D && D.portable)) { check(false); setInterval(() => check(false), 30 * 60 * 1000); }
  else UI.info("Updates are checked in the installed Windows and Android apps.");
})();
