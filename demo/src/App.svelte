<script lang="ts">
  import VectorCanvas from "./VectorCanvas.svelte";
  import { CLUSTERS, generateVectorDataset } from "./data";

  const dataset = generateVectorDataset();

  let mode: "points" | "density" = $state("density");
  let colorScheme: "dark" | "light" = $state("dark");
  let minimumDensity: number = $state(0.045);
  let activeCluster: number | null = $state(null);
  let hovered: { x: number; y: number; text: string; cluster: string; color: string; id: number } | null =
    $state(null);

  const isDark = $derived(colorScheme === "dark");
</script>

<div class="flex h-screen w-screen flex-col {isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}">
  <!-- Top Bar -->
  <header
    class="flex h-14 shrink-0 items-center justify-between border-b px-5 {isDark
      ? 'border-slate-800 bg-slate-900/95'
      : 'border-slate-200 bg-white'}"
  >
    <div class="flex items-center gap-3">
      <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 ring-1 ring-sky-400/40">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2">
          <circle cx="7" cy="8" r="2.2" />
          <circle cx="17" cy="7" r="2" />
          <circle cx="13" cy="17" r="2.5" />
          <circle cx="6.5" cy="16.5" r="1.5" />
          <path d="M9 8.2L15 7.2M8.4 9.7L11.6 15M16.2 8.8L14 14.8" stroke-opacity="0.55" />
        </svg>
      </div>
      <div>
        <div class="flex items-center gap-2">
          <span class="text-sm font-bold tracking-tight">VectorAtlas</span>
          <span
            class="mono rounded px-1.5 py-0.5 text-[10px] font-medium {isDark
              ? 'bg-sky-500/15 text-sky-300'
              : 'bg-sky-100 text-sky-700'}"
          >
            60,000 vectors · UMAP
          </span>
        </div>
        <p class="text-[11px] {isDark ? 'text-slate-400' : 'text-slate-500'}">
          Interactive Embedding Projection &amp; Semantic Cluster Explorer
        </p>
      </div>
    </div>

    <div class="flex items-center gap-3">
      <div
        class="flex items-center rounded-lg border p-0.5 text-xs {isDark
          ? 'border-slate-700 bg-slate-950'
          : 'border-slate-200 bg-slate-100'}"
      >
        <button
          type="button"
          class="rounded-md px-2.5 py-1 font-medium transition {mode === 'density'
            ? isDark
              ? 'bg-sky-500 text-slate-950'
              : 'bg-slate-900 text-white'
            : isDark
              ? 'text-slate-400 hover:text-slate-100'
              : 'text-slate-600 hover:text-slate-900'}"
          onclick={() => (mode = "density")}
        >
          Density
        </button>
        <button
          type="button"
          class="rounded-md px-2.5 py-1 font-medium transition {mode === 'points'
            ? isDark
              ? 'bg-sky-500 text-slate-950'
              : 'bg-slate-900 text-white'
            : isDark
              ? 'text-slate-400 hover:text-slate-100'
              : 'text-slate-600 hover:text-slate-900'}"
          onclick={() => (mode = "points")}
        >
          Points
        </button>
      </div>

      <button
        type="button"
        id="themeToggleBtn"
        class="rounded-lg border px-3 py-1.5 text-xs font-medium transition {isDark
          ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'}"
        onclick={() => (colorScheme = isDark ? "light" : "dark")}
      >
        {isDark ? "Light mode" : "Dark mode"}
      </button>
    </div>
  </header>

  <!-- Main Workspace -->
  <div class="flex min-h-0 flex-1">
    <!-- Left Sidebar -->
    <aside
      class="flex w-72 shrink-0 flex-col gap-5 overflow-y-auto border-r p-4 {isDark
        ? 'border-slate-800 bg-slate-900/60'
        : 'border-slate-200 bg-white'}"
    >
      <div class="grid grid-cols-2 gap-2.5">
        <div class="rounded-lg border p-2.5 {isDark ? 'border-slate-800 bg-slate-950/70' : 'border-slate-200 bg-slate-50'}">
          <div class="text-[10px] font-medium uppercase tracking-wider {isDark ? 'text-slate-400' : 'text-slate-500'}">
            Vectors
          </div>
          <div class="mono mt-0.5 text-base font-semibold">60,000</div>
        </div>
        <div class="rounded-lg border p-2.5 {isDark ? 'border-slate-800 bg-slate-950/70' : 'border-slate-200 bg-slate-50'}">
          <div class="text-[10px] font-medium uppercase tracking-wider {isDark ? 'text-slate-400' : 'text-slate-500'}">
            Clusters
          </div>
          <div class="mono mt-0.5 text-base font-semibold">5 · 25 sub</div>
        </div>
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="font-medium">Density threshold</span>
          <span class="mono text-[11px] {isDark ? 'text-sky-300' : 'text-sky-700'}">{minimumDensity.toFixed(3)}</span>
        </div>
        <input
          type="range"
          min="0.005"
          max="0.16"
          step="0.002"
          bind:value={minimumDensity}
          class="w-full accent-sky-500"
        />
        <p class="text-[11px] leading-snug {isDark ? 'text-slate-400' : 'text-slate-500'}">
          Adjusts kernel density contour glow across 25 high-dimensional UMAP sub-clusters.
        </p>
      </div>

      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold">Semantic Clusters</span>
          {#if activeCluster !== null}
            <button
              type="button"
              class="text-[11px] font-medium text-sky-400 hover:underline"
              onclick={() => (activeCluster = null)}
            >
              Reset view
            </button>
          {/if}
        </div>
        <div class="space-y-1">
          {#each CLUSTERS as c}
            <button
              type="button"
              data-cluster={c.id}
              class="flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left text-xs transition {activeCluster ===
              c.id
                ? isDark
                  ? 'border-sky-500/60 bg-sky-500/10'
                  : 'border-sky-500 bg-sky-50'
                : isDark
                  ? 'border-slate-800/80 bg-slate-950/50 hover:border-slate-700'
                  : 'border-slate-200 bg-white hover:bg-slate-50'}"
              onclick={() => (activeCluster = c.id)}
            >
              <span class="flex items-center gap-2 font-medium">
                <span class="h-2.5 w-2.5 rounded-full" style="background:{c.color}"></span>
                {c.name}
              </span>
              <span class="mono text-[10px] {isDark ? 'text-slate-400' : 'text-slate-500'}">
                {(c.count / 1000).toFixed(0)}k
              </span>
            </button>
          {/each}
        </div>
      </div>

      <div
        class="mt-auto rounded-lg border p-3 text-xs {isDark
          ? 'border-slate-800 bg-slate-950/80'
          : 'border-slate-200 bg-slate-50'}"
      >
        <div class="mb-1 text-[10px] font-semibold uppercase tracking-wider {isDark ? 'text-slate-400' : 'text-slate-500'}">
          Vector Inspector
        </div>
        {#if hovered}
          <div class="mb-1 flex items-center gap-1.5 text-[11px] font-semibold">
            <span class="h-2 w-2 rounded-full" style="background:{hovered.color}"></span>
            <span>{hovered.cluster}</span>
          </div>
          <p class="leading-snug {isDark ? 'text-slate-200' : 'text-slate-700'}">{hovered.text}</p>
          <div class="mono mt-1.5 text-[10px] {isDark ? 'text-slate-400' : 'text-slate-500'}">
            vec_{hovered.id} · ({hovered.x.toFixed(2)}, {hovered.y.toFixed(2)})
          </div>
        {:else if activeCluster !== null}
          <div class="mb-1 flex items-center gap-1.5 text-[11px] font-semibold">
            <span class="h-2 w-2 rounded-full" style="background:{CLUSTERS[activeCluster].color}"></span>
            <span>{CLUSTERS[activeCluster].name}</span>
          </div>
          <p class="leading-snug {isDark ? 'text-slate-300' : 'text-slate-600'}">
            {CLUSTERS[activeCluster].samples[0]}
          </p>
          <div class="mono mt-1.5 text-[10px] {isDark ? 'text-slate-400' : 'text-slate-500'}">
            {CLUSTERS[activeCluster].count.toLocaleString()} vectors focused
          </div>
        {:else}
          <p class="text-[11px] {isDark ? 'text-slate-400' : 'text-slate-500'}">
            Hover any point or click a semantic cluster to zoom into its embedding neighborhood.
          </p>
        {/if}
      </div>

      <div class="text-[10px] {isDark ? 'text-slate-500' : 'text-slate-400'}">
        Built with MIT-licensed
        <a
          href="https://github.com/apple/embedding-atlas"
          target="_blank"
          rel="noopener"
          class="underline hover:text-sky-400"
        >
          apple/embedding-atlas
        </a>
      </div>
    </aside>

    <!-- Embedding Projection Canvas -->
    <main class="relative min-w-0 flex-1 overflow-hidden">
      <VectorCanvas
        dataset={dataset}
        mode={mode}
        colorScheme={colorScheme}
        minimumDensity={minimumDensity}
        activeCluster={activeCluster}
        onHover={(pt) => (hovered = pt)}
        onSelect={(id) => (activeCluster = id)}
      />
    </main>
  </div>
</div>
