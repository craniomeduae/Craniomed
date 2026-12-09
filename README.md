# CRANIOMED Website

Web application for **CRANIOMED — Neurophysiology Solutions** (`info@craniomed.me` | `+971 54 385 0963`), covering hospital-grade neurodiagnostic services, **Craniomed Academy** (`/academy`), enquiry forms, and an interactive visitor assistant (`/chat/$threadId`).

## Stack

- **Framework:** TanStack Start + React 19 + TypeScript + Vite
- **Styling & UI:** Tailwind CSS v4, GSAP, Three.js / React Three Fiber
- **Server:** Nitro (`node-server` preset)

## Development

Requirements: Node.js and npm.

```sh
git clone https://gitlab.com/ajaygopan/craniomed_website.git
cd craniomed_website
npm install
npm run dev
```

## Scripts

```sh
npm run dev      # Start development server
npm run build    # Build production client & Nitro SSR server (.output/)
npm run start    # Run production server (node .output/server/index.mjs)
npm test         # Run Vitest unit & component tests
```
