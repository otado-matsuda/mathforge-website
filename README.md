# MathForge

<div align="center">

  <img src="https://capsule-render.vercel.app/api?type=venom&height=190&color=0:09090f,50:312e81,100:06b6d4&text=MathForge&fontColor=ffffff&fontSize=64&fontAlignY=45&animation=fadeIn&stroke=6366f1&strokeWidth=1" alt="MathForge banner" width="100%" />

  **A modern mathematical workspace for exploring, solving, and understanding math.**

  <br />

  ![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=111827)
  ![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
  ![Node.js](https://img.shields.io/badge/Node.js-supported-339933?logo=nodedotjs&logoColor=white)
  ![Languages](https://img.shields.io/badge/Languages-English%20%7C%20Persian-0ea5e9)
  ![License](https://img.shields.io/badge/License-Not%20specified-lightgrey)

</div>

---

## ✨ About

MathForge is a bilingual (English and Persian) mathematical platform built with React and Vite. It brings a collection of focused calculation workspaces together in one responsive interface, with support for both left-to-right and right-to-left layouts.

The project is designed around independent tools: open the workspace you need, work through a mathematical problem, and switch between tools without navigating a cluttered interface.

## 🧭 The MathForge workspace

| Workspace | What it is for | Route |
|---|---|---|
| **Graphing Calculator** | Plot and explore mathematical expressions in an interactive graph workspace. | `/graphing-calculator` |
| **Scientific Calculator** | Perform scientific calculations with common advanced operations and angle modes. | `/scientific-calculator` |
| **Mathematical Analysis** | Explore function behavior and analysis tools such as roots, extrema, derivatives, and intersections. | `/analysis-calculator` |
| **Equation Solver** | Solve supported mathematical equations. | `/equation-solver` |
| **Geometry Tools** | Create and measure geometric objects in the graph workspace. | `/geometry-calculator` |
| **Matrices & Statistics** | Work with matrix operations and statistical summaries. | `/matrix-calculator` |

> Each workspace has its own route and can be opened directly. The graphing, analysis, and geometry workspaces share graphing infrastructure while presenting different focused modes.

## 🖼️ Interface overview

<div align="center">

  <img src="https://capsule-render.vercel.app/api?type=rect&height=2&color=0:6366f1,50:06b6d4,100:6366f1" alt="" width="90%" />

  **One platform · Six focused workspaces · Two interface languages**

  <br />

  `EN / FA` &nbsp; • &nbsp; `LTR / RTL` &nbsp; • &nbsp; `Responsive UI` &nbsp; • &nbsp; `Theme support`

</div>

## 🚀 Features

- Six dedicated mathematical workspaces with independent routes.
- Bilingual interface: English and Persian.
- Right-to-left layout support for Persian.
- Responsive layout for different screen sizes.
- Theme system with selectable themes.
- Interactive graphing workspace powered by JSXGraph.
- Mathematical expression input and formatted math rendering.
- Separate math engines for parsing, numerical work, symbolic operations, equation solving, and matrix operations.

## 🧰 Technology

| Area | Technologies |
|---|---|
| UI | React 18 |
| Build tooling | Vite 5 |
| Routing | React Router |
| Graphing | JSXGraph |
| Mathematical computation | Math.js, Nerdamer |
| Formula input and rendering | MathLive, KaTeX |
| Typography | Vazirmatn |
| Runtime / hosting option | Node.js |

## 📁 Project structure

```text
mathforge-website/
├── app/                  # Node.js hosting entry point and deployment output
├── scripts/              # Build helpers and engine smoke tests
├── src/
│   ├── components/       # Landing, calculator, and shared UI components
│   ├── context/          # Theme and language providers
│   ├── engines/          # Math parsing and calculation engines
│   ├── hooks/            # Reusable React hooks
│   ├── i18n/             # English and Persian translations
│   ├── pages/            # Landing page and calculator workspaces
│   ├── styles/           # Global styles, themes, and page styles
│   └── utils/            # Shared utilities
├── index.html
├── package.json
└── vite.config.js
```

## ⚙️ Run locally

**Requirements:** Node.js and npm.

```bash
# Clone the repository
git clone https://github.com/otado-matsuda/mathforge-website.git

# Enter the project
cd mathforge-website

# Install dependencies
npm install

# Start the development server
npm run dev
```

Vite prints the local development URL in the terminal after startup.

## 🧪 Quality checks

Run the available project checks before publishing changes:

```bash
# Run math-engine smoke tests
npm test

# Create a production build
npm run build

# Preview the production build
npm run preview
```

The test script is maintained in `scripts/engine-smoke.mjs`.

## 📦 Build and deployment

Create the production output with:

```bash
npm run build
```

The generated frontend is written to `dist/`. The repository also includes an `app/server.js` Node.js entry point for compatible Node.js hosting environments.

For a Node.js hosting panel, configure the application to use the repository's `app` folder and `server.js` as its startup file, then follow the host's instructions for its Node.js runtime and port configuration.

For static hosting, publish the generated `dist/` output and configure the host to serve the application entry point for client-side routes. The project uses browser-history routes, so the host may need an SPA fallback/rewrite to `index.html`.

## 🗺️ Roadmap

- Continue improving the six calculator workspaces.
- Expand mathematical coverage and validation.
- Improve accessibility, usability, and responsive behavior.
- Develop learning-focused mathematical experiences.

## 🤝 Contributing

Issues and suggestions are welcome. When proposing a change, include the relevant workspace, steps to reproduce (if reporting a bug), and the expected behavior.

## 📄 License

No license is currently specified in this repository. Unless a license is added, the project should be treated as **all rights reserved**.

---

<div align="center">

  **MathForge**  
  *Make math clearer. Make ideas visible.*

</div>
