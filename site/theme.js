// Theme switch for every page: Light, Dark, or Sunlight (light from sunrise to sunset
// where the visitor is). Loaded in <head> without defer so the page never flashes the
// wrong colours. Sets <html data-theme="light|dark">; the choice is kept in this
// browser only (localStorage). No location is asked for: the time zone gives a rough
// place, which is close enough for sunrise and sunset.
(function () {
  var KEY = "pp-theme", root = document.documentElement;
  var CHOICES = [
    { id: "light", label: "Light", icon: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>' },
    { id: "dark", label: "Dark", icon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>' },
    { id: "sun", label: "Sunlight", icon: '<path d="M3 17.5h18M6.5 17.5a5.5 5.5 0 0 1 11 0M12 6.5v2.4M5.2 10.2l1.6 1.4M18.8 10.2l-1.6 1.4M8 21h8"/>' },
  ];

  // Rough places for time zones where most visitors are; elsewhere the UTC offset
  // gives the longitude and the equator stands in for latitude (12-hour days).
  var PLACES = {
    "Asia/Kolkata": [28.6, 77.2], "Asia/Calcutta": [28.6, 77.2], "Asia/Singapore": [1.35, 103.8],
    "Asia/Kuala_Lumpur": [3.1, 101.7], "Asia/Dubai": [25.2, 55.3], "Europe/London": [51.5, -0.1],
    "America/Toronto": [43.7, -79.4], "America/Vancouver": [49.3, -123.1], "America/Edmonton": [53.5, -113.5],
    "America/Winnipeg": [49.9, -97.1], "America/Halifax": [44.6, -63.6], "America/New_York": [40.7, -74],
    "America/Chicago": [41.9, -87.6], "America/Denver": [39.7, -105], "America/Phoenix": [33.4, -112.1],
    "America/Los_Angeles": [34, -118.2], "Australia/Sydney": [-33.9, 151.2], "Australia/Melbourne": [-37.8, 145],
    "Australia/Brisbane": [-27.5, 153], "Australia/Perth": [-31.95, 115.9], "Australia/Adelaide": [-34.9, 138.6],
    "Pacific/Auckland": [-36.85, 174.8],
  };
  function place() {
    var tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    return PLACES[tz] || [0, -new Date().getTimezoneOffset() / 4];
  }

  // Sunrise and sunset (the standard sunrise equation), as times in ms, for the solar
  // day nearest `now`. Returns {day:true|false} instead in polar day or night.
  function sunTimes(now, lat, lon) {
    var rad = Math.PI / 180, jd = now / 864e5 + 2440587.5;
    var n = Math.round(jd - 2451545 + 0.0008 - lon / 360) , js = n - lon / 360;
    var M = (357.5291 + 0.98560028 * js) % 360;
    var C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
    var L = (M + C + 282.9372) % 360;
    var transit = 2451545 + js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
    var dec = Math.asin(Math.sin(L * rad) * Math.sin(23.4397 * rad));
    var cosW = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    if (cosW < -1) return { day: true };
    if (cosW > 1) return { day: false };
    var w = Math.acos(cosW) / rad / 360, ms = function (j) { return (j - 2440587.5) * 864e5; };
    return { rise: ms(transit - w), set: ms(transit + w) };
  }

  function choice() {
    try { var c = localStorage.getItem(KEY); if (c === "light" || c === "dark" || c === "sun") return c; } catch (e) {}
    return "sun";
  }
  var hint = "";
  function apply() {
    var c = choice(), shown = c;
    hint = "";
    if (c === "sun") {
      var now = Date.now(), p = place(), t = sunTimes(now, p[0], p[1]);
      var day = "day" in t ? t.day : now >= t.rise && now < t.set;
      shown = day ? "light" : "dark";
      if (!("day" in t)) {
        var next = day ? t.set : now < t.rise ? t.rise : sunTimes(now + 864e5, p[0], p[1]).rise;
        var at = next ? new Date(next).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";
        if (at) hint = day ? "light until sunset, about " + at : "dark until sunrise, about " + at;
      }
    }
    root.setAttribute("data-theme", shown);
    root.setAttribute("data-theme-choice", c);
    var btns = document.querySelectorAll(".theme-switch button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i], id = b.getAttribute("data-theme-id");
      b.setAttribute("aria-pressed", String(id === c));
      if (id === "sun") b.title = "Sunlight: light by day, dark after sunset" + (hint && c === "sun" ? " (now " + hint + ")" : "");
    }
  }
  apply();
  setInterval(apply, 5 * 60 * 1000); // follows the sun while the page stays open
  window.addEventListener("storage", function (e) { if (e.key === KEY) apply(); }); // other tabs

  function build() {
    if (document.querySelector(".theme-switch")) return;
    var css = document.createElement("style");
    css.textContent =
      ".theme-switch{position:absolute;top:12px;right:12px;z-index:20;display:flex;gap:2px;padding:3px;border-radius:999px;" +
      "background:var(--panel,var(--bg));border:1px solid var(--line);box-shadow:0 1px 3px rgba(0,0,0,.08)}" +
      ".theme-switch button{all:unset;box-sizing:border-box;display:grid;place-items:center;width:30px;height:28px;border-radius:999px;" +
      "cursor:pointer;color:var(--muted,var(--ink))}" +
      ".theme-switch button:hover{color:var(--fg,var(--ink))}" +
      ".theme-switch button[aria-pressed=true]{background:var(--accent,var(--brand));color:#fff}" +
      ".theme-switch button:focus-visible{outline:2px solid var(--accent,var(--brand));outline-offset:1px}" +
      ".theme-switch svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}" +
      ".theme-switch button[data-theme-id=dark] svg{fill:currentColor;stroke:none}" +
      "@media print{.theme-switch{display:none}}";
    document.head.appendChild(css);
    var box = document.createElement("div");
    box.className = "theme-switch";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Colour theme");
    CHOICES.forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-theme-id", o.id);
      b.setAttribute("aria-label", o.label);
      b.title = o.label;
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + o.icon + "</svg>";
      b.addEventListener("click", function () {
        try { localStorage.setItem(KEY, o.id); } catch (e) {}
        apply();
      });
      box.appendChild(b);
    });
    document.body.appendChild(box);
    apply();
  }
  if (document.body) build(); else document.addEventListener("DOMContentLoaded", build);
})();
