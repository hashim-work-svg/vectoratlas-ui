export interface EmbeddingCluster {
  id: number;
  name: string;
  color: string;
  center: [number, number];
  spread: number;
  count: number;
  samples: string[];
}

export const CLUSTERS: EmbeddingCluster[] = [
  {
    id: 0,
    name: "LLM Reasoning & Agents",
    color: "#38bdf8",
    center: [-3.2, 2.3],
    spread: 1.15,
    count: 14000,
    samples: [
      "Chain-of-thought tool selection over structured SQL schemas",
      "Multi-step planning agent with reflection memory buffer",
      "Self-consistency decoding across parallel reasoning traces",
      "Autonomous error recovery for bash execution sandboxes",
    ],
  },
  {
    id: 1,
    name: "RAG & Semantic Search",
    color: "#34d399",
    center: [2.8, 2.1],
    spread: 1.25,
    count: 13000,
    samples: [
      "Hybrid BM25 + dense vector reranking with RRF fusion",
      "Chunk overlap tuning for technical PDF documentation",
      "Cross-encoder scoring for citation-grounded QA responses",
      "HNSW index quantization recall vs. latency benchmarks",
    ],
  },
  {
    id: 2,
    name: "Computer Vision",
    color: "#a78bfa",
    center: [-2.6, -2.5],
    spread: 1.2,
    count: 12000,
    samples: [
      "Patch embedding alignment in Vision Transformer backbones",
      "Zero-shot object detection with CLIP text-image similarity",
      "Feature pyramid fusion for small defect segmentation",
      "Real-time edge quantization for ONNX Runtime inference",
    ],
  },
  {
    id: 3,
    name: "Code Synthesis",
    color: "#fbbf24",
    center: [2.9, -2.2],
    spread: 1.1,
    count: 11000,
    samples: [
      "AST-guided repository context packing for code completion",
      "Automated unit test generation with execution feedback",
      "Diff-based PR review scoring using semantic embeddings",
      "Fill-in-the-middle infilling latency on quantized weights",
    ],
  },
  {
    id: 4,
    name: "Tabular & Forecasting",
    color: "#fb7185",
    center: [0.1, 0.2],
    spread: 1.05,
    count: 10000,
    samples: [
      "SHAP interaction values for gradient-boosted churn models",
      "Conformal prediction intervals for multi-horizon demand",
      "Seasonal decomposition with exogenous holiday regressors",
      "Feature drift detection using Kolmogorov-Smirnov tests",
    ],
  },
];

// Deterministic PRNG for reproducible clustering across builds & demos
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number) {
  let u = 0;
  let v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

export interface VectorDataset {
  x: Float32Array;
  y: Float32Array;
  category: Uint8Array;
  texts: string[];
  total: number;
  clusters: EmbeddingCluster[];
}

export function generateVectorDataset(): VectorDataset {
  const rand = mulberry32(20261226);
  const total = CLUSTERS.reduce((sum, c) => sum + c.count, 0);
  const x = new Float32Array(total);
  const y = new Float32Array(total);
  const category = new Uint8Array(total);
  const texts: string[] = new Array(total);

  let idx = 0;
  for (const cluster of CLUSTERS) {
    // Generate 5 sub-clusters per semantic domain for realistic UMAP manifold structure
    const subCount = 5;
    const subCenters: [number, number][] = [];
    for (let s = 0; s < subCount; s++) {
      subCenters.push([
        cluster.center[0] + gaussian(rand) * cluster.spread * 0.72,
        cluster.center[1] + gaussian(rand) * cluster.spread * 0.72,
      ]);
    }
    for (let i = 0; i < cluster.count; i++) {
      const sc = subCenters[i % subCount];
      const localSpread = cluster.spread * 0.38;
      x[idx] = sc[0] + gaussian(rand) * localSpread;
      y[idx] = sc[1] + gaussian(rand) * localSpread;
      category[idx] = cluster.id;
      texts[idx] = cluster.samples[i % cluster.samples.length];
      idx++;
    }
  }

  return { x, y, category, texts, total, clusters: CLUSTERS };
}
