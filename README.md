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
npm test        # engine smoke tests (parser, numerics, symbolic, scientific)
```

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
