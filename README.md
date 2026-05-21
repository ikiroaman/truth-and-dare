# Truth & Dare — Web Game

A small, browser-based Truth & Dare game built with vanilla HTML/CSS/JS and Vite for development.

**Preview:** Open [Truth and Dare](https://truth-and-dare-6zuv.onrender.com/) in a browser.
**Features**
- **Randomized prompts:** Truth and Dare prompts selected at random.
- **Lightweight:** No backend required; works entirely in the browser.

**Tech Stack**
- **Frontend:** HTML, CSS, JavaScript
- **Tooling:** Vite (development server and build)
- **Dependencies:** `canvas-confetti` for celebratory effects

**Quick Start**

1. Install dependencies:

```
npm install
```

2. Start the dev server:

```
npm run dev
```

3. Open the app:

- Visit the URL printed by Vite (usually `http://localhost:5173`) or open [index.html](index.html) directly.

**Build for production**

```
npm run build
```

Then serve the `dist` output with a static file server (e.g., `npx serve dist`).

**Project Structure**
- `index.html` — App entry HTML
- `package.json` — Project metadata and scripts
- `src/main.js` — Main JavaScript logic
- `src/style.css` — Styles
- `public/` — Static assets

**Development Notes**
- This project uses Vite in `dev`/`build`/`preview` scripts defined in `package.json`.
- To preview a production build locally, run `npm run preview` after building.

**Contributing**
- Feel free to open issues or pull requests with improvements or new prompts.

**License**
- This project is provided as-is. Add a license file if you want to specify one.
