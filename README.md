# MathForge

A premium, bilingual (English / Persian) mathematical platform built with **React + Vite** — inspired by the clarity and usability of Desmos.

## Features

- **Landing page** with brand experience, tools overview and feature highlights
- **Graphing Calculator** (`/graphing-calculator`) — interactive JSXGraph workspace:
  - explicit, implicit, parametric, polar and piecewise expressions
  - parameter sliders, graph colors, visibility, reordering
  - analysis: roots, intercepts, extrema, critical points, intersections,
    derivatives, tangent lines, point evaluation, domain & range
  - geometry tools: points, segments, lines, circles, polygons, distance & slope
  - zoom / pan / grid / axes / export (PNG & SVG) / fullscreen
- **Scientific Calculator** (`/scientific-calculator`) — full scientific keypad with
  DEG/RAD modes, logarithms, powers, roots, constants, factorial, nCr/nPr,
  calculation history and keyboard input
- **12 selectable themes** with centralized CSS variables (persisted)
- **Bilingual interface** — English (LTR) and Persian (RTL) with correct typography
- MathLive expression input, KaTeX rendering, mathjs + nerdamer engines
  (never `eval()`), local persistence, responsive design

## Stack

Node.js · React · Vite · React Router · KaTeX · JSXGraph · Math.js · MathLive · Nerdamer

## Scripts

```bash
npm install     # install dependencies
npm run dev     # start the development server
npm run build   # production build
npm run preview # preview the production build
npm start       # serve the production build with server.js (zero-dependency)
npm test        # engine smoke tests (parser, numerics, symbolic, scientific)
```

## Deployment

The build output (`dist/`) is a fully static site — upload it to any web host.

**Shared hosting with a Node.js app panel** (e.g. SmarterASP.NET "Application & Runtime"):

1. Run `npm run build` locally, or let the host's GitHub Deploy build the repo.
2. The Node.js app lives in the `app/` folder (`app/server.js`); the build
   output (`dist/`) sits next to it. With GitHub Deploy both are placed
   automatically.
3. In the panel: **Enable Node.JS**, then **Create NodeJS Application** with:
   - *Choose application folder*: `/app`
   - *Node.JS Module*: `Node.JS + httpPlatform`
   - *Application startup file*: `server.js`

`app/server.js` is a zero-dependency static server (Node.js standard library only —
no `npm install` needed on the host). It reads the port from `process.env.PORT`
or `process.env.HTTP_PLATFORM_PORT` (IIS httpPlatform), finds the built site in
`../dist`, `./dist` or its own folder, serves correct MIME types, enables gzip
and falls back to `index.html` for app routes.

**Plain static hosting** (no Node.js): upload the contents of `dist/` and set
`index.html` as the default document. The app uses hash-based routing, so no
URL rewrite rules are required.

## Structure

```
src/
├── components/    # landing, calculator, scientific, shared components
├── context/       # theme & language providers
├── engines/       # parser, numerical, symbolic and graph engines
├── hooks/         # expression state, history, persistence
├── i18n/          # centralized EN / FA translations
├── pages/         # landing + both calculators
├── styles/        # themes (12), global and page styles
└── utils/         # storage, expression and theme helpers
```
