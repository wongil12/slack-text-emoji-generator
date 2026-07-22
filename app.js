(() => {
  const el = {
    input: document.getElementById("text-input"),
    bg: document.getElementById("bg-color"),
    transparent: document.getElementById("bg-transparent"),
    fg: document.getElementById("text-color"),
    canvas: document.getElementById("preview-canvas"),
    size: document.getElementById("filesize"),
    save: document.getElementById("download-btn"),
  };

  const FONT = '"Nanum Gothic"';
  const LIMIT = 128 * 1024;
  const SIZES = [512, 448, 384, 320, 256, 192, 128];

  // 입력을 실제로 그릴 줄들로 나눈다.
  // 엔터를 쳤으면 그대로 쓰고, 아니면 글자 수에 맞춰 정사각형으로 접는다.
  function toLines(text) {
    if (text.includes("\n")) {
      const rows = text.split("\n");
      while (rows.length && !rows[0].trim()) rows.shift();
      while (rows.length && !rows[rows.length - 1].trim()) rows.pop();
      return rows.length ? rows : [""];
    }

    const chars = [...text.trim()];
    if (!chars.length) return [""];
    if (chars.length <= 3) return [chars.join("")];

    const perRow = Math.ceil(Math.sqrt(chars.length));
    const rows = [];
    for (let i = 0; i < chars.length; i += perRow) {
      rows.push(chars.slice(i, i + perRow).join(""));
    }
    return rows;
  }

  function draw(canvas, size) {
    const g = canvas.getContext("2d");
    canvas.width = canvas.height = size;
    g.clearRect(0, 0, size, size);

    if (!el.transparent.checked) {
      g.fillStyle = el.bg.value;
      g.fillRect(0, 0, size, size);
    }

    const lines = toLines(el.input.value);
    const pad = size * 0.09;
    const box = size - pad * 2;

    // 100px 기준으로 재보고 상자에 맞게 배율만 계산
    g.font = `800 100px ${FONT}`;
    let widest = 1;
    for (const line of lines) {
      widest = Math.max(widest, g.measureText(line || " ").width);
    }
    const stackHeight = lines.length * 112; // 100px * 줄간격 1.12
    const px = 100 * Math.min(box / widest, box / stackHeight);

    g.font = `800 ${px}px ${FONT}`;
    g.fillStyle = el.fg.value;
    g.textAlign = "center";
    g.textBaseline = "middle";

    const step = px * 1.12;
    const top = size / 2 - (lines.length * step) / 2 + step / 2;
    lines.forEach((line, i) => g.fillText(line, size / 2, top + i * step));
  }

  function refresh() {
    draw(el.canvas, 512);
    el.canvas.toBlob((b) => {
      if (b) el.size.textContent = (b.size / 1024).toFixed(1) + " KB";
    });
  }

  // 128KB 넘으면 큰 크기부터 하나씩 줄여가며 통과하는 걸 쓴다.
  function render() {
    const canvas = document.createElement("canvas");
    return new Promise((done) => {
      const attempt = (i) => {
        draw(canvas, SIZES[i]);
        canvas.toBlob((b) => {
          if (b.size <= LIMIT || i === SIZES.length - 1) done(b);
          else attempt(i + 1);
        });
      };
      attempt(0);
    });
  }

  async function save() {
    el.save.disabled = true;
    const blob = await render();
    const url = URL.createObjectURL(blob);
    const name =
      (el.input.value.trim().split("\n")[0] || "emoji")
        .slice(0, 20)
        .replace(/[^\w가-힣]+/g, "_") || "emoji";

    const a = document.createElement("a");
    a.href = url;
    a.download = name + ".png";
    a.click();

    URL.revokeObjectURL(url);
    el.save.disabled = false;
  }

  function init() {
    [el.input, el.bg, el.transparent, el.fg].forEach((node) =>
      node.addEventListener("input", refresh),
    );
    el.save.addEventListener("click", save);

    refresh();
    // 나눔고딕이 늦게 뜨면 글자 폭이 달라지니 로드되면 한 번 더 그린다.
    if (document.fonts) {
      document.fonts
        .load(`800 100px ${FONT}`)
        .then(refresh)
        .catch(() => {});
      document.fonts.ready.then(refresh);
    }
  }

  init();
})();
