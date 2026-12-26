<script lang="ts">
  import { onMount } from "svelte";
  import type { EmbeddingCluster, VectorDataset } from "./data";

  let {
    dataset,
    mode,
    colorScheme,
    minimumDensity,
    activeCluster,
    onHover,
    onSelect,
  }: {
    dataset: VectorDataset;
    mode: "points" | "density";
    colorScheme: "dark" | "light";
    minimumDensity: number;
    activeCluster: number | null;
    onHover: (pt: { x: number; y: number; text: string; cluster: string; color: string; id: number } | null) => void;
    onSelect: (id: number | null) => void;
  } = $props();

  let canvasEl: HTMLCanvasElement;
  let camX = 0;
  let camY = 0;
  let camScale = 76;
  let cw = 992;
  let ch = 744;
  let ctx: CanvasRenderingContext2D | null = null;
  let subLobes: { x: number; y: number; rgb: [number, number, number] }[] = [];
  let rgbCache: [number, number, number][] = [];

  function hexToRgb(hex: string): [number, number, number] {
    const clean = hex.replace("#", "");
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }

  function renderFrame() {
    if (!ctx) return;
    const w = cw;
    const h = ch;
    const isDark = colorScheme === "dark";

    ctx.fillStyle = isDark ? "#030712" : "#f8fafc";
    ctx.fillRect(0, 0, w, h);

    // Subtle coordinate grid
    const gridStep = camScale > 110 ? 1 : 2;
    ctx.strokeStyle = isDark ? "rgba(148,163,184,0.08)" : "rgba(15,23,42,0.06)";
    ctx.lineWidth = 1;
    for (let gx = -10; gx <= 10; gx += gridStep) {
      const sx = w / 2 + (gx - camX) * camScale;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, h);
      ctx.stroke();
    }
    for (let gy = -8; gy <= 8; gy += gridStep) {
      const sy = h / 2 - (gy - camY) * camScale;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(w, sy);
      ctx.stroke();
    }

    // 1. Density KDE glow & concentric manifold rings
    if (mode === "density") {
      const densityBoost = Math.max(0.3, Math.min(1.4, (0.17 - minimumDensity) * 8.5));
      ctx.globalCompositeOperation = isDark ? "screen" : "multiply";
      for (const lobe of subLobes) {
        const sx = w / 2 + (lobe.x - camX) * camScale;
        const sy = h / 2 - (lobe.y - camY) * camScale;
        const radius = camScale * 1.12;
        const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
        const [r, g, b] = lobe.rgb;
        grad.addColorStop(0, `rgba(${r},${g},${b},${(isDark ? 0.24 : 0.16) * densityBoost})`);
        grad.addColorStop(0.5, `rgba(${r},${g},${b},${(isDark ? 0.09 : 0.06) * densityBoost})`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      for (const c of dataset.clusters) {
        const sx = w / 2 + (c.center[0] - camX) * camScale;
        const sy = h / 2 - (c.center[1] - camY) * camScale;
        const [r, g, b] = rgbCache[c.id];
        const isActive = activeCluster === c.id;
        for (const mult of [0.72, 1.18, 1.62]) {
          ctx.strokeStyle = `rgba(${r},${g},${b},${isActive ? 0.45 : isDark ? 0.22 : 0.28})`;
          ctx.lineWidth = isActive ? 1.5 : 1;
          ctx.setLineDash(mult > 1.3 ? [4, 5] : []);
          ctx.beginPath();
          ctx.ellipse(sx, sy, c.spread * mult * camScale * 0.92, c.spread * mult * camScale * 0.84, 0.25, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
    }

    // 2. Scatter points
    const stride = mode === "points" ? 3 : 6;
    const dotSize = mode === "points" ? (camScale > 110 ? 2.2 : 1.7) : 1.4;
    const alphaBase = mode === "points" ? (isDark ? 0.82 : 0.72) : isDark ? 0.48 : 0.36;

    for (let i = 0; i < dataset.total; i += stride) {
      const px = w / 2 + (dataset.x[i] - camX) * camScale;
      const py = h / 2 - (dataset.y[i] - camY) * camScale;
      if (px < -4 || px > w + 4 || py < -4 || py > h + 4) continue;
      const cat = dataset.category[i];
      const [r, g, b] = rgbCache[cat];
      const alpha = activeCluster === null || activeCluster === cat ? alphaBase : alphaBase * 0.16;
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
      ctx.fillRect(px, py, dotSize, dotSize);
    }

    // 3. Semantic cluster pill labels
    ctx.font = "600 12px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const c of dataset.clusters) {
      const sx = w / 2 + (c.center[0] - camX) * camScale;
      const sy = h / 2 - (c.center[1] - camY) * camScale;
      const label = `${c.name} · ${(c.count / 1000).toFixed(0)}k`;
      const tw = ctx.measureText(label).width;
      const pw = tw + 22;
      const ph = 26;
      const isActive = activeCluster === c.id;

      ctx.fillStyle = isDark ? "rgba(15,23,42,0.9)" : "rgba(255,255,255,0.94)";
      ctx.strokeStyle = isActive ? c.color : isDark ? "rgba(148,163,184,0.32)" : "rgba(15,23,42,0.18)";
      ctx.lineWidth = isActive ? 1.8 : 1;

      ctx.beginPath();
      ctx.roundRect(sx - pw / 2, sy - ph / 2, pw, ph, 13);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(sx - pw / 2 + 11, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isDark ? "#f8fafc" : "#0f172a";
      ctx.fillText(label, sx + 5, sy);
    }

    // Footer HUD
    ctx.font = "500 11px 'JetBrains Mono', ui-monospace, monospace";
    ctx.textAlign = "right";
    ctx.fillStyle = isDark ? "rgba(148,163,184,0.75)" : "rgba(71,85,105,0.85)";
    const zoomPct = Math.round((camScale / 76) * 100);
    ctx.fillText(
      `${mode.toUpperCase()} · ${zoomPct}% ZOOM · 60,000 VECTORS · CAM(${camX.toFixed(2)}, ${camY.toFixed(2)})`,
      w - 16,
      h - 14,
    );
  }

  $effect(() => {
    // Re-render reactively whenever controls change
    void mode;
    void colorScheme;
    void minimumDensity;
    if (activeCluster === null) {
      camX = 0;
      camY = 0;
      camScale = 76;
    } else {
      const c = dataset.clusters[activeCluster];
      camX = c.center[0];
      camY = c.center[1];
      camScale = 148;
    }
    renderFrame();
  });

  onMount(() => {
    ctx = canvasEl.getContext("2d")!;
    rgbCache = dataset.clusters.map((c) => hexToRgb(c.color));
    for (const c of dataset.clusters) {
      const rgb = rgbCache[c.id];
      const stride = Math.floor(c.count / 5);
      let start = 0;
      for (const prev of dataset.clusters) {
        if (prev.id === c.id) break;
        start += prev.count;
      }
      for (let i = 0; i < 5; i++) {
        const idx = start + i * stride;
        subLobes.push({ x: dataset.x[idx], y: dataset.y[idx], rgb });
      }
    }

    function resize() {
      if (!canvasEl || !canvasEl.parentElement || !ctx) return;
      const rect = canvasEl.parentElement.getBoundingClientRect();
      cw = Math.max(1, Math.floor(rect.width));
      ch = Math.max(1, Math.floor(rect.height));
      canvasEl.width = cw;
      canvasEl.height = ch;
      renderFrame();
    }

    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  });

  function handleMove(ev: MouseEvent) {
    const rect = canvasEl.getBoundingClientRect();
    const mx = ev.clientX - rect.left;
    const my = ev.clientY - rect.top;
    const wx = camX + (mx - rect.width / 2) / camScale;
    const wy = camY - (my - rect.height / 2) / camScale;

    let bestD2 = 0.08;
    let bestIdx = -1;
    for (let i = 0; i < dataset.total; i += 6) {
      const dx = dataset.x[i] - wx;
      const dy = dataset.y[i] - wy;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) {
      onHover(null);
      return;
    }
    const cat = dataset.category[bestIdx];
    const c = dataset.clusters[cat];
    onHover({
      x: dataset.x[bestIdx],
      y: dataset.y[bestIdx],
      text: dataset.texts[bestIdx],
      cluster: c.name,
      color: c.color,
      id: bestIdx,
    });
  }

  function handleClick(ev: MouseEvent) {
    const rect = canvasEl.getBoundingClientRect();
    const mx = ev.clientX - rect.left;
    const my = ev.clientY - rect.top;
    const wx = camX + (mx - rect.width / 2) / camScale;
    const wy = camY - (my - rect.height / 2) / camScale;

    let best = dataset.clusters[0];
    let bestD = Infinity;
    for (const c of dataset.clusters) {
      const d = (c.center[0] - wx) ** 2 + (c.center[1] - wy) ** 2;
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    onSelect(bestD < 2.2 ? best.id : null);
  }
</script>

<canvas
  bind:this={canvasEl}
  class="block h-full w-full cursor-crosshair"
  onmousemove={handleMove}
  onmouseleave={() => onHover(null)}
  onclick={handleClick}
></canvas>
