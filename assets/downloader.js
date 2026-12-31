/* Boombastis media downloader (Instagram, X/Twitter, YouTube). One script, one page per platform: <section id="dl" data-platform="...">.
   Talks to the Supabase Edge Function "downloader" (site.config.json -> supabase). No third-party scripts, no innerHTML with remote data. */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var root = $("dl");
  if (!root) return;
  var platform = root.getAttribute("data-platform");
  var SB = window.BB_SB;
  var form = $("dlForm"), inp = $("dlUrl"), go = $("dlGo"), paste = $("dlPaste"), msg = $("dlMsg"), res = $("dlRes"),
    thumb = $("dlThumb"), title = $("dlTitle"), author = $("dlAuthor"), list = $("dlList"), clr = $("dlClear");
  var S = {
    need: "Paste a link first.",
    bad: "That does not look like a valid link for this site. Check that you copied the full address.",
    wrong: "That link is for another platform. Use the matching downloader from the Downloaders menu.",
    load: "Looking up the media…",
    ok: "Ready. Pick a format below.",
    not_found: "Nothing found at that link. The post may be deleted or has no video or photo.",
    no_media: "This post has no downloadable video or photo.",
    unavailable: "This content is private, age-restricted, region-locked or no longer available. Only public content can be downloaded.",
    rate_limited: "Too many requests from your network. Wait a few minutes and try again.",
    not_configured: "This downloader is not switched on yet on the server. Please try again later.",
    blocked: "Instagram is not letting our server read this post right now. Try again in a few minutes or try another link.",
    upstream: "The platform did not answer in time. Try again in a moment.",
    net: "Could not reach the server. Check your connection and try again.",
    off: "The downloader is not configured on this site yet."
  };
  var HOSTS = {
    twitter: /(^|\.)(twitter\.com|x\.com|fxtwitter\.com|vxtwitter\.com|fixupx\.com)$/i,
    instagram: /(^|\.)(instagram\.com|instagr\.am)$/i,
    youtube: /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/i
  };
  function say(t, err) { msg.textContent = t || ""; msg.className = "tt-msg" + (err ? " err" : ""); }
  function clean(v) { v = String(v || "").trim(); if (v && !/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = "https://" + v; return v; }
  function looksOk(v) { try { var u = new URL(v); return (u.protocol === "https:" || u.protocol === "http:") && HOSTS[platform].test(u.hostname); } catch (e) { return false; } }
  function reset() { res.hidden = true; list.textContent = ""; thumb.removeAttribute("src"); thumb.hidden = true; }
  var busy = false, seq = 0;
  var ig = platform === "instagram", full = ig || platform === "twitter", KEY = ig ? "bb-ig-recent" : "bb-x-recent", extra = document.createElement("div"), hist = document.createElement("div");
  extra.className = "dl-extra"; hist.className = "dl-hist"; res.appendChild(extra);
  if (full) res.parentNode.insertBefore(hist, res.nextSibling);

  function button(parent, text, fn) {
    var b = document.createElement("button"); b.type = "button"; b.className = "btn alt"; b.textContent = text;
    b.addEventListener("click", function () { fn(b); }); parent.appendChild(b); return b;
  }
  function save(blob, name) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 30000);
  }
  function grab(href) { return fetch(href).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }); }
  function task(b, work) {
    var t = b.textContent; b.disabled = true; say("Preparing the file…");
    work().then(function () { say("Saved."); }, function () { say("Could not prepare the file. Look up the link again, or use the buttons above.", true); })
      .then(function () { b.disabled = false; b.textContent = t; });
  }
  function zip(items) {
    var z = new window.JSZip();
    // One at a time, to keep memory low on phones.
    return items.reduce(function (p, it, i) {
      return p.then(function () { return grab(it.href); }).then(function (buf) { z.file(platform + "-" + (i + 1) + "." + String(it.ext).replace(/[^a-z0-9]/gi, ""), buf); });
    }, Promise.resolve()).then(function () { return z.generateAsync({ type: "blob" }); }).then(function (blob) { save(blob, platform + "-all.zip"); });
  }
  function wav(a) {
    var ch = Math.min(2, a.numberOfChannels), size = a.length * ch * 2, v = new DataView(new ArrayBuffer(44 + size)), o = 44;
    function str(p, s) { for (var i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); }
    str(0, "RIFF"); v.setUint32(4, 36 + size, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, a.sampleRate, true); v.setUint32(28, a.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, size, true);
    var data = []; for (var c = 0; c < ch; c++) data.push(a.getChannelData(c));
    for (var i = 0; i < a.length; i++) for (var k = 0; k < ch; k++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, data[k][i])) * 32767, true);
    return new Blob([v], { type: "audio/wav" });
  }
  function audio(href) {
    var AC = window.AudioContext || window.webkitAudioContext, ctx = new AC();
    return grab(href).then(function (buf) { return ctx.decodeAudioData(buf); }).then(function (a) { save(wav(a), platform + "-audio.wav"); })
      .finally(function () { ctx.close(); });
  }
  function extras(items) {
    extra.textContent = "";
    if (!full) return;
    var own = items.filter(function (it) { return !it.direct && /^https:\/\//.test(it.href); }); // only proxied files allow fetch
    var got = {}; // X lists several qualities per video (best first): keep one per media
    own = own.filter(function (it) { var k = String(it.label).split(" · ")[0].replace(/ MP4$/, ""); return got[k] ? false : (got[k] = true); });
    if (own.length > 1 && window.JSZip) button(extra, "Download all (ZIP)", function (b) { task(b, function () { return zip(own); }); });
    if (window.AudioContext || window.webkitAudioContext) own.filter(function (it) { return it.type === "video" && !/^GIF/.test(it.label); }).forEach(function (it, i, all) {
      button(extra, "Save audio (WAV)" + (all.length > 1 ? " " + (i + 1) : ""), function (b) { task(b, function () { return audio(it.href); }); });
    });
  }
  function recent() { try { var a = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function store(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { } drawRecent(); }
  function drawRecent() {
    hist.textContent = "";
    var a = recent(); if (!full || !a.length) return;
    var h = document.createElement("b"); h.textContent = "Recent links (saved only in this browser)"; hist.appendChild(h);
    a.forEach(function (u) { button(hist, u.replace(/^https?:\/\/(www\.)?(instagram|twitter|x)\.com/i, "").split("?")[0], function () { inp.value = u; run(u); }); });
    button(hist, "Clear history", function () { store([]); });
  }
  drawRecent();

  function render(r) {
    reset();
    title.textContent = r.title || "";
    author.textContent = r.author || "";
    author.hidden = !r.author;
    if (typeof r.thumb === "string" && /^https:\/\//.test(r.thumb)) { thumb.src = r.thumb; thumb.hidden = false; }
    (r.items || []).forEach(function (it) {
      if (typeof it.href !== "string" || !/^https:\/\//.test(it.href)) return;
      var a = document.createElement("a");
      a.className = "btn dl-item dl-" + (it.type === "audio" ? "audio" : it.type === "image" ? "image" : "video");
      a.href = it.href;
      a.rel = "noopener noreferrer nofollow";
      if (it.direct) a.target = "_blank"; // links straight to the media host; the proxied ones download in place
      var s = document.createElement("span"); s.textContent = String(it.label || "Download");
      var e = document.createElement("small"); e.textContent = String(it.ext || "").toUpperCase();
      a.appendChild(s); a.appendChild(e);
      list.appendChild(a);
    });
    extras(r.items || []);
    res.hidden = !list.children.length;
    if (!list.children.length) say(S.no_media, true); else say(S.ok);
  }

  // Profile photo: accepts @name or a profile link; served by the separate "avatar" function.
  function avatar(raw) {
    var v = String(raw || "").trim().replace(/^@/, "");
    if (/[\/.](instagram\.com|x\.com|twitter\.com)\/|^(instagram|x|twitter)\.com\//i.test(v)) { try { v = new URL(clean(v)).pathname.split("/")[1] || ""; } catch (e) { v = ""; } }
    if (!(ig ? /^[A-Za-z0-9._]{1,30}$/ : /^[A-Za-z0-9_]{1,15}$/).test(v)) { reset(); say("Type a username or paste a profile link.", true); return; }
    if (!SB || !SB.url || !SB.key) { say(S.off, true); return; }
    busy = true; go.disabled = true; reset(); extra.textContent = ""; say("Looking up the profile…");
    var hd = { "Content-Type": "application/json", apikey: SB.key };
    if (SB.key.indexOf("sb_") !== 0) hd.Authorization = "Bearer " + SB.key;
    fetch(SB.url + "/functions/v1/avatar", { method: "POST", headers: hd, body: JSON.stringify({ platform: platform, username: v }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) { say(j.error === "rate_limited" ? S.rate_limited : j.error === "not_found" ? "No profile found with that username." : "The profile photo could not be read right now. Try again later.", true); return; }
        var url = "data:" + j.mime + ";base64," + j.data, a = document.createElement("a");
        title.textContent = "@" + j.name; author.textContent = ""; author.hidden = true; thumb.src = url; thumb.hidden = false;
        a.className = "btn dl-item dl-image"; a.href = url; a.download = j.name + "-profile." + j.mime.split("/")[1].replace("jpeg", "jpg"); a.textContent = "Save profile photo";
        list.appendChild(a); res.hidden = false; say(S.ok);
      })
      .catch(function () { say(S.net, true); })
      .then(function () { busy = false; go.disabled = false; });
  }

  function run(raw) {
    if (busy) return;
    if (mode === "avatar") { avatar(raw); return; }
    var v = clean(raw);
    if (!v) { say(S.need, true); return; }
    if (!looksOk(v)) { reset(); say(S.bad, true); return; }
    if (ig && /\/stories\//i.test(v)) { reset(); say("Stories and highlights need an Instagram login, so they are not supported.", true); return; }
    if (!SB || !SB.url || !SB.key) { say(S.off, true); return; }
    busy = true; var n = ++seq;
    go.disabled = true; go.textContent = "…"; reset(); say(S.load);
    var hd = { "Content-Type": "application/json", apikey: SB.key };
    if (SB.key.indexOf("sb_") !== 0) hd.Authorization = "Bearer " + SB.key;
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 45000);
    fetch(SB.url + "/functions/v1/downloader", { method: "POST", headers: hd, body: JSON.stringify({ url: v, platform: platform }), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: "upstream" }; }); })
      .then(function (j) {
        if (n !== seq) return;
        if (j && j.ok) { render(j); if (full) store([v].concat(recent().filter(function (u) { return u !== v; })).slice(0, 5)); }
        else { var k = j && j.error; say(k === "wrong_platform" ? S.wrong : (S[k] || S.upstream), true); }
      })
      .catch(function () { if (n === seq) say(S.net, true); })
      .then(function () { clearTimeout(timer); busy = false; go.disabled = false; go.textContent = go.getAttribute("data-label") || "Download"; });
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); run(inp.value); });
  // Pasting a valid link starts the lookup straight away.
  inp.addEventListener("paste", function () { setTimeout(function () { var v = clean(inp.value); if (looksOk(v)) run(v); }, 0); });
  if (navigator.clipboard && navigator.clipboard.readText) {
    paste.hidden = false;
    paste.addEventListener("click", function () {
      navigator.clipboard.readText().then(function (t) { inp.value = String(t || "").trim(); inp.focus(); run(inp.value); }, function () { say("Your browser blocked clipboard access. Paste the link into the box instead.", true); });
    });
  }
  clr.addEventListener("click", function () { inp.value = ""; reset(); say(""); inp.focus(); });
  // Tool menu: same engine, the heading and hint follow the chosen type.
  var MODES = ig ? {
    reels: ["Instagram Reels Downloader", "https://www.instagram.com/reel/…"],
    video: ["Instagram Video Downloader", "https://www.instagram.com/p/…"],
    photo: ["Instagram Photo Downloader", "https://www.instagram.com/p/…"],
    post: ["Instagram Post & Carousel Downloader", "https://www.instagram.com/p/…"],
    audio: ["Instagram Audio Downloader", "Paste a reel or video link"],
    avatar: ["Instagram Profile Photo Downloader", "@username or profile link"]
  } : {
    video: ["Twitter (X) Video Downloader", "https://x.com/user/status/…"],
    gif: ["Twitter (X) GIF Downloader", "https://x.com/user/status/…"],
    photo: ["Twitter (X) Photo Downloader", "https://x.com/user/status/…"],
    audio: ["Twitter (X) Audio Downloader", "Paste a link to a post with video"],
    avatar: ["Twitter (X) Profile Photo Downloader", "@username or profile link"]
  };
  var mode = null;
  try {
    mode = new URLSearchParams(location.search).get("mode");
    if (full && MODES.hasOwnProperty(mode)) {
      root.querySelector("h1").textContent = MODES[mode][0]; inp.placeholder = MODES[mode][1];
      root.querySelector('.ig-modes a[href="?mode=' + mode + '"]').setAttribute("aria-current", "page");
      if (mode === "avatar") root.querySelector(".sub").textContent = "Type the username of a public account to save its profile photo.";
      if (mode === "audio") root.querySelector(".sub").textContent = "Paste a public reel or video link, then press “Save audio (WAV)” in the results.";
    }
  } catch (e) { }
  // Shareable prefill: /twitter-downloader/?url=https://x.com/...
  try { var q = new URLSearchParams(location.search).get("url"); if (q) { inp.value = q; run(q); } } catch (e) { }
})();
