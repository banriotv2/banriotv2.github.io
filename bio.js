(() => {
const BASE = 18;
const COLOR = ["rainbow","fire","ice","shine"];
const MOTION = ["wave","shake","bounce","spin","glitch","pulse","blink","type"];
const EXTRA = ["glow","decode","sparkle","hearts","snow","embers","bubbles"];
const PARTS = { sparkle:["✦","✧","·"], hearts:["♥"], snow:["❄","*","·"], embers:["•","·"], bubbles:["○","°"] };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.head.appendChild(document.createElement("style")).textContent = `
@font-face{font-family:Julia;src:url("JuliaMono-Regular.woff2") format("woff2")}
html{background:#000;color:#ddd;overflow-x:hidden;-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;min-height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:24px;padding:24px 12px;box-sizing:border-box}
.block{width:max-content;font-family:Julia,"DejaVu Sans Mono",Consolas,monospace;line-height:1.2;white-space:pre;font-variant-ligatures:none}
.block.left{align-self:flex-start}
.line{height:1.2em}
.c{display:inline-block;width:1ch;height:1.2em;vertical-align:top}
.c.wide{width:2ch;text-align:center}
.c>span{display:block}
a{color:inherit;text-decoration:none}a:hover,a:focus-visible{background:#333;outline:none}
.glow{text-shadow:0 0 .25em currentColor,0 0 .7em currentColor}
.rainbow{animation:rainbow 3s linear infinite}
.fire{animation:fire .9s ease-in-out infinite alternate}
.ice{animation:ice 2.4s ease-in-out infinite alternate}
.shine{animation:shine 2.8s linear infinite}
.wave{animation:wave 1.6s ease-in-out infinite}
.shake{animation:shake .25s linear infinite}
.bounce{animation:bounce 1.2s ease-in infinite}
.spin{animation:spin 3s linear infinite}
.glitch{animation:glitch 2.5s steps(1) infinite}
.pulse{animation:pulse 2s ease-in-out infinite}
.blink{animation:blink 1s steps(1) infinite}
.type{animation:type .01s both}
.p{position:absolute;line-height:1;pointer-events:none;font-family:Julia,monospace;animation:drift 1.8s ease-out forwards}
@keyframes rainbow{0%,100%{color:#f55}17%{color:#fa0}33%{color:#ff5}50%{color:#5f5}67%{color:#5ff}83%{color:#a6f}}
@keyframes fire{0%{color:#f20}50%{color:#f80}100%{color:#fd3}}
@keyframes ice{0%{color:#38f}100%{color:#dff}}
@keyframes shine{0%,24%,100%{color:var(--c);text-shadow:none}12%{color:color-mix(in srgb,var(--c),#fff 75%);text-shadow:0 0 .5em var(--c)}}
@keyframes wave{50%{transform:translateY(-.25em)}}
@keyframes shake{25%{transform:translate(.06em,-.05em)}75%{transform:translate(-.06em,.05em)}}
@keyframes bounce{40%{transform:translateY(-.5em)}55%,100%{transform:none}}
@keyframes spin{to{transform:rotateY(360deg)}}
@keyframes glitch{0%,100%{transform:none}92%{transform:translateX(.3ch);color:#0ff}95%{transform:translateX(-.3ch);color:#f0f}}
@keyframes pulse{50%{opacity:.25}}
@keyframes blink{50%{opacity:0}}
@keyframes type{from{opacity:0}to{opacity:1}}
@keyframes drift{0%{opacity:0}20%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(.6)}}
@media (prefers-reduced-motion:reduce){.c,.c>span{animation:none!important}}`;

const names = [...COLOR, ...MOTION, ...EXTRA, "reset", "newline", "[\\\\/]?table"].join("|");
const TOKEN = new RegExp(String.raw`&#([0-9a-f]{6})|&\[(${names}|[\\/]?block|[\\/]link|link:https?:[^\]\s]+)\]`, "gi");
const WIDE = /\p{Emoji_Presentation}|\uFE0F|[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFF00-\uFF60]/u;
const seg = new Intl.Segmenter();

function parse(src) {
  let color = "", fx = "", motion = "", extra = new Set(), link = "";
  const parts = [{ center: false, lines: [[]] }];
  const reset = () => { color = fx = motion = ""; extra = new Set(); };
  let table = null; // set while inside &[table]
  const closeTable = () => {
    const lines = parts.at(-1).lines;
    const rows = lines.splice(table.start).map(line => {
      const cells = [[]];
      for (const c of line) c.ch === "|" ? cells.push([]) : cells.at(-1).push(c);
      for (const t of cells) {
        while (t.length && !t[0].ch.trim()) t.shift();
        while (t.length && !t.at(-1).ch.trim()) t.pop();
      }
      return cells;
    }).filter(r => r.some(t => t.length));
    const size = t => t.reduce((n, c) => n + (WIDE.test(c.ch) ? 2 : 1), 0);
    const widths = [];
    for (const r of rows) r.forEach((t, i) => widths[i] = Math.max(widths[i] || 0, size(t)));
    const draw = str => [...str].map(ch => ({ ...table.style, ch, link: "" }));
    const rule = (l, m, r) => draw(l + widths.map(w => "─".repeat(w + 2)).join(m) + r);
    if (rows.length) {
      lines.push(rule("┌", "┬", "┐"));
      rows.forEach((r, n) => {
        const out = draw("│");
        widths.forEach((w, i) => out.push(...draw(" "), ...(r[i] || []), ...draw(" ".repeat(w - size(r[i] || []) + 1) + "│")));
        lines.push(out);
        if (n === 0 && rows.length > 1) lines.push(rule("├", "┼", "┤"));
      });
      lines.push(rule("└", "┴", "┘"));
    }
    lines.push([]);
    table = null;
  };
  const text = s => {
    for (const { segment: ch } of seg.segment(s.replace(/\t/g, "    "))) {
      const lines = parts.at(-1).lines;
      if (ch === "\n") lines.push([]);
      else lines.at(-1).push({ ch, color, fx, motion, extra: [...extra], link });
      if (table && (ch === "\n" || ch === "|")) reset(); // each table cell starts plain
    }
  };
  let last = 0;
  for (const m of src.matchAll(TOKEN)) {
    text(src.slice(last, m.index));
    last = m.index + m[0].length;
    if (m[1]) { color = "#" + m[1]; fx = ""; continue; }
    const k = m[2].toLowerCase().replace("\\", "/");
    if (k === "table") {
      const lines = parts.at(-1).lines;
      if (lines.at(-1).length) lines.push([]);
      table = { start: lines.length - 1, style: { color, fx, motion, extra: [...extra] } };
      reset();
      if (src[last] === "\n") last++;
    }
    else if (k === "/table") {
      if (table) closeTable();
      reset();
      if (src[last] === "\n") last++;
    }
    else if (k === "block" || k === "/block") {
      if (table) closeTable();
      reset();
      parts.push({ center: k === "block", lines: [[]] });
      if (src[last] === "\n") last++;
    }
    else if (k === "reset") reset();
    else if (k === "newline") {
      const lines = parts.at(-1).lines;
      const alone = !lines.at(-1).length;
      lines.at(-1).keep = true; // never trim a break that was asked for
      lines.push([]);
      if (alone && src[last] === "\n") last++;
    }
    else if (k === "/link") link = "";
    else if (k.startsWith("link:")) link = m[2].slice(5);
    else if (COLOR.includes(k)) fx = k;
    else if (MOTION.includes(k)) motion = k;
    else extra.add(k);
  }
  text(src.slice(last));
  if (table) closeTable();
  return parts;
}

// Centered blocks move as one rectangle. Text outside them keeps its own spacing.
function tidy({ center, lines }) {
  for (const l of lines) while (l.length && !l.at(-1).ch.trim()) l.pop();
  while (lines.length && !lines[0].length && !lines[0].keep) lines.shift();
  while (lines.length && !lines.at(-1).length && !lines.at(-1).keep) lines.pop();
  if (center) {
    const indent = Math.min(...lines.filter(l => l.length).map(l => l.findIndex(c => c.ch.trim())));
    lines = lines.map(l => l.slice(indent));
  }
  return { center, lines };
}

let typed = 0;
const emitters = {}, decoders = [];
function draw({ center, lines }) {
  const block = document.createElement("div");
  block.className = center ? "block" : "block left";
  lines.forEach((cells, row) => {
    const div = block.appendChild(document.createElement("div"));
    div.className = "line";
    let a = null;
    cells.forEach((c, col) => {
      const outer = document.createElement("span");
      const s = outer.appendChild(document.createElement("span"));
      outer.className = "c" + (WIDE.test(c.ch) ? " wide" : "");
      s.textContent = c.ch;
      if (c.color) outer.style.color = c.color;
      outer.style.setProperty("--c", c.color || "#ddd");
      if (c.ch.trim()) {
        const wavy = (col + row) * 0.08 - 10 + "s";
        if (c.fx) { s.classList.add(c.fx); s.style.animationDelay = ["rainbow","shine"].includes(c.fx) ? wavy : -Math.random() * 3 + "s"; }
        if (c.motion) {
          outer.classList.add(c.motion);
          outer.style.animationDelay = c.motion === "type" ? typed++ * 0.04 + "s" : ["wave","bounce","spin"].includes(c.motion) ? wavy : -Math.random() * 3 + "s";
        }
        for (const e of c.extra) {
          if (e === "glow") s.classList.add("glow");
          else if (e === "decode") decoders.push({ s, ch: c.ch, col });
          else (emitters[e] ||= []).push(outer);
        }
      }
      if (!c.link) { a = null; div.append(outer); return; }
      if (!a || a.getAttribute("href") !== c.link) {
        a = div.appendChild(document.createElement("a"));
        a.href = c.link;
      }
      a.append(outer);
    });
  });
  return block;
}

function spawn() {
  if (document.hidden) return;
  for (const [type, cells] of Object.entries(emitters)) {
    const count = Math.min(3, Math.ceil(cells.length / 25));
    for (let i = 0; i < count; i++) {
      const cell = cells[Math.random() * cells.length | 0];
      const r = cell.getBoundingClientRect();
      const p = document.createElement("span");
      const list = PARTS[type];
      const x = r.left + scrollX + Math.random() * r.width; // page position, not screen position
      const y = r.top + scrollY + Math.random() * r.height / 2;
      p.className = "p";
      p.setAttribute("aria-hidden", "true");
      p.textContent = list[Math.random() * list.length | 0];
      p.style.cssText = `left:${x}px;top:${y}px;font-size:${r.height * 0.6}px;color:${type === "embers" ? "#f82" : getComputedStyle(cell.firstChild).color}`;
      const rise = type === "snow" ? 50 : type === "sparkle" ? 0 : -60;
      p.style.setProperty("--x", Math.random() * 40 - 20 + "px");
      p.style.setProperty("--y", Math.min(rise * (0.5 + Math.random()), Math.max(0, document.documentElement.scrollHeight - y - 30)) + "px");
      p.onanimationend = () => p.remove();
      document.body.append(p);
    }
  }
}

// Scrambles the characters, then settles them left to right
function decode() {
  let tick = 0;
  const id = setInterval(() => {
    let busy = false;
    for (const d of decoders) {
      const done = tick > d.col / 2 + 6;
      d.s.textContent = done ? d.ch : "!<>-_\\/[]{}=+*^?#"[Math.random() * 17 | 0];
      busy ||= !done;
    }
    tick++;
    if (!busy) clearInterval(id);
  }, 50);
}

function fit() {
  const room = document.documentElement.clientWidth - 24;
  for (const b of document.querySelectorAll(".block")) {
    b.style.fontSize = BASE + "px";
    const w = b.getBoundingClientRect().width;
    if (w > room) b.style.fontSize = BASE * room / w * 0.99 + "px";
  }
}

const source = document.getElementById("bio").textContent.replace(/\r/g, "");
document.getElementById("out").replaceWith(...parse(source).map(tidy).filter(p => p.lines.length).map(draw));
document.fonts.ready.then(fit);
addEventListener("resize", fit);
fit();
if (!calm) {
  setInterval(spawn, 220);
  if (decoders.length) { decode(); setInterval(decode, 6000); }
}
})();
