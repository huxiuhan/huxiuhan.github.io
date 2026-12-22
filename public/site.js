const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const zh = /^zh/i.test(new URLSearchParams(location.search).get("lang") || "");
const ui = {
  en: {
    writing: "Writing",
    "selected-work": "Work",
    about: "About",
    "next-step": "Contact",
    up: "Back to top",
    scenes: [
      "The Returning Island",
      "A visitor draws a path to the tower.",
      "The keeper puts it on tomorrow’s map.",
    ],
    prev: "Previous scene",
    next: "Next scene",
    group: "Group rooms",
    split: "Separate rooms",
    sample: "Resample °C",
    open: "Open",
    closed: "Closed",
    work: "Selected work",
    hello: "Say hello",
  },
  zh: {
    writing: "文章",
    "selected-work": "作品",
    about: "关于",
    "next-step": "联系",
    up: "回到顶部",
    scenes: [
      "归来岛",
      "有人画出一条通向灯塔的小路。",
      "守塔人把它添进了明天的地图。",
    ],
    prev: "上一幕",
    next: "下一幕",
    group: "合并房间",
    split: "展开房间",
    sample: "模拟温度变化",
    open: "开放",
    closed: "关闭",
    work: "作品选集",
    hello: "来信",
  },
}[zh ? "zh" : "en"];
all("[data-ui]").forEach((el) => {
  let k = el.dataset.ui;
  if (el.closest("h2"))
    k = { "selected-work": "work", "next-step": "hello" }[k] || k;
  el.textContent = ui[k];
  el.lang = zh ? "zh" : "en";
});
if (zh)
  all("a[href]").forEach((a) => {
    if (
      !a.getAttribute("href").startsWith("#") &&
      a.origin === location.origin &&
      (a.pathname.endsWith("/") || a.pathname.endsWith("/index.html"))
    )
      a.search = "lang=zh-CN";
  });
const island = $(".isle");
if (island) {
  const paper = document.createElement("div");
  paper.className = "sheet";
  paper.append($(".plate img"));
  paper.insertAdjacentHTML(
    "beforeend",
    `<svg class="trail" aria-hidden="true" viewBox="0 0 740 476"><path pathLength="1" d="M255 276 Q274 266 325 269 T408 256 Q454 257 471 246 T433 218 Q414 208 425 201 T394 180"/><circle cx="255" cy="276" r="4"/><circle cx="394" cy="180" r="4"/><g><path d="M255 276 202 374H93"/><text x="98" y="367" stroke="#fbf8ef" stroke-width="5" paint-order="stroke">${zh ? "访客小径" : "Visitor’s Path"}</text></g></svg>`,
  );
  $(".plate").append(paper);
  let turn = 0;
  const show = (delta) => {
    turn = (turn + delta + 3) % 3;
    island.dataset.view = turn;
    $(".isle span").textContent = ui.scenes[turn];
  };
  show(0);
  all("[data-turn]").forEach((b) => {
    b.ariaLabel = b.dataset.turn == 1 ? ui.next : ui.prev;
    b.onclick = () => show(+b.dataset.turn);
  });
  let x, y;
  island.ontouchstart = (e) => {
    x = e.touches[0].clientX;
    y = e.touches[0].clientY;
  };
  island.ontouchend = (e) => {
    let dx = e.changedTouches[0].clientX - x;
    if (Math.abs(dx) > 50 && Math.abs(e.changedTouches[0].clientY - y) < 40)
      show(dx < 0 ? 1 : -1);
  };
}
const v = $("video");
if (v) {
  let media;
  async function jump(t) {
    if (!media) {
      media = fetch(v.getAttribute("src"))
        .then((r) => r.blob())
        .then(
          (blob) =>
            new Promise((resolve) => {
              v.addEventListener("loadedmetadata", resolve, { once: true });
              v.src = URL.createObjectURL(blob);
              v.load();
            }),
        );
    }
    await media;
    v.currentTime = t;
    await v.play();
  }
  const buttons = all("[data-cue]");
  buttons.forEach((b, i) => {
    if (zh) b.textContent = ["摇匀", "呼气", "吸入", "屏息", "再次呼气"][i];
    b.onclick = () =>
      jump(+b.dataset.cue).catch((err) => {
        console.warn(err);
        v.currentTime = +b.dataset.cue;
      });
  });
  v.ontimeupdate = () => {
    buttons.forEach((b, i) =>
      b.setAttribute(
        "aria-pressed",
        v.currentTime >= b.dataset.cue &&
          v.currentTime < [3.61, 5.5, 7.4, 16, 18][i],
      ),
    );
    $("[role=status]").textContent =
      v.currentTime >= 16
        ? "You did NOT hold your breath for enough time (1.5s left)."
        : "";
  };
}
const map = $("#map");
if (map) {
  const rooms = JSON.parse(map.dataset.coords),
    pts = rooms.flat(),
    xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]),
    west = Math.min(...xs),
    north = Math.max(...ys),
    s = 500 / (Math.max(...xs) - west),
    state = rooms.map(() => true),
    temps = rooms.map(() => 10);
  let grouped = false;
  const shapes = rooms.map((room) =>
    room.map(([x, y]) => [(x - west) * s + 15, (north - y) * s * 1.32 + 15]),
  );
  function draw() {
    const summary = [];
    map.innerHTML = `<svg viewBox="0 0 530 ${30 + (north - Math.min(...ys)) * 1.32 * s}">${shapes
      .map((r, i) => {
        let g = i < 4 ? 0 : 4,
          on = grouped ? state.slice(g, g + 4).some(Boolean) : state[i],
          t = grouped
            ? Math.round(temps.slice(g, g + 4).reduce((a, b) => a + b) / 4)
            : temps[i],
          l =
            (grouped ? (g ? "B" : "A") : i + 51) +
            " " +
            (on ? ui.open : ui.closed) +
            " " +
            t +
            "°C";
        summary.push(l);
        return `<polygon tabindex="0" role="button" aria-label="${l}" data-room="${i}" points="${r.join(" ")}" fill="${on ? "#a3381d" : "#125647"}"/><text x="${(r[0][0] + r[2][0]) / 2}" y="${(r[0][1] + r[2][1]) / 2 + 5}" text-anchor="middle">${t}°</text>`;
      })
      .join("")}</svg>`;
    $("#scale").textContent = grouped ? ui.split : ui.group;
    $("#temp").textContent = ui.sample;
    $("[role=status]").textContent = [...new Set(summary)].join(" · ");
    all("polygon").forEach((p, i) => {
      p.onclick = () => {
        if (grouped) {
          let g = i < 4 ? 0 : 4;
          state.fill(!state.slice(g, g + 4).some(Boolean), g, g + 4);
        } else state[i] = !state[i];
        draw();
        all("polygon")[i].focus();
      };
      p.onkeydown = (e) => {
        if ([" ", "Enter"].includes(e.key)) {
          e.preventDefault();
          p.onclick();
        }
      };
    });
  }
  $("#scale").onclick = () => {
    grouped = !grouped;
    draw();
  };
  $("#temp").onclick = () => {
    temps.forEach((_, i) => (temps[i] = Math.round(Math.random() * 50)));
    draw();
  };
  draw();
}
