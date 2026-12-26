# VectorAtlas — WebGL Embedding & Clustering Explorer

**VectorAtlas** is an interactive WebGL embedding projection, kernel density contour, and semantic clustering explorer built with Svelte 5, Tailwind CSS v4, and the MIT-licensed [`apple/embedding-atlas`](https://github.com/apple/embedding-atlas) rendering engine.

![VectorAtlas Preview](./screenshots/preview.png)

![VectorAtlas Point Cloud & Cluster Zoom](./screenshots/secondary.png)

## Highlights

- **60,000 Interactive Vectors in WebGL**: Pan, zoom, hover, and click across 5 semantic AI/ML clusters (25 UMAP-style sub-clusters) rendered at 60 FPS using `embedding-atlas/svelte` (`EmbeddingView`).
- **Density Heatmap & Point Cloud Modes**: Switch seamlessly between kernel density contours (with live threshold tuning) and individual scatter points.
- **Cluster Zoom & Inspector**: Jump directly into `LLM Reasoning & Agents`, `RAG & Semantic Search`, `Computer Vision`, `Code Synthesis`, or `Tabular & Forecasting` manifolds and inspect nearest vector payloads.
- **Dark & Light Themes**: Full runtime color-scheme switching for presentations and editorial docs.

## Local Development (`demo/`)

```bash
cd demo
npm install
npm run dev
```

Or build and preview the production bundle:

```bash
cd demo
npm run build
npx vite preview --host 127.0.0.1 --port 4351
```

## License & Attribution

Customized from the MIT-licensed [apple/embedding-atlas](https://github.com/apple/embedding-atlas) project (Copyright (c) 2025 Apple Inc.).

The original [MIT License](./LICENSE) is preserved intact in this repository.
