# Rail Map Painter Designer

Rail Map Painter Designer is an open-source React project and companion master node designer for [Rail Map Painter](https://railmapgen.org/?app=rmp). It provides an interactive SVG workspace where users can draw shapes, import existing SVGs, bind dynamic variables and expressions, and export custom stations or decorations directly to Rail Map Painter and the community Gallery.

## Table of Contents

- [Features](#features)
- [Getting Started](#getting-started)
  - [Online Website](#online-website)
  - [Local Development](#local-development)
- [Usage](#usage)
- [Contributing](#contributing)
- [License](#license)
- [One More Thing](#one-more-thing)

## Features

- Three-stage workflow organized around **Edit**, **Interact**, and **Publish** workspaces
- Interactive SVG canvas with rectangle, circle, polygon, line, smooth path, text, pattern, group, and Station Name composite tools
- Precision editing with smart snapping (edges, centres, and equal spacing), box multi-select, layer ordering, grouping, polygon/smooth-path vertex editing, undo/redo, and keyboard shortcuts
- Built-in world-metro-inspired style presets and locked pattern presets, plus transit typography styles aligned with Rail Map Painter
- Flexible import options: upload or paste `.svg` files (as editable components up to 100 parts, or as locked patterns with no part limit), open `.json` project backups, or import works from the Rail Map Painter Gallery
- Dynamic variable system supporting text, multiline text, number, switch, colour (`rmg-palette` picker), and option variables bound to shape properties via live expressions and formulas
- Preview designs against reference Rail Map Painter track lines (horizontal, vertical, and 45°/135° diagonals) and badges, then adjust offset, scale, and rotation before exporting
- Direct export to Rail Map Painter, copyable export code, downloadable `.json` project files, and one-step publishing or updating on the [Rail Map Painter Gallery](https://railmapgen.org/?app=rmp-gallery)
- Available in English, Simplified Chinese, Traditional Chinese, Japanese, and Korean

## Getting Started

### Online Website

Visit [Rail Map Painter Designer](https://railmapgen.org/?app=rmp-designer) to start creating custom nodes in your browser. You can also browse and import community-created designs from the [Rail Map Painter Gallery](https://railmapgen.org/?app=rmp-gallery), or open the designer directly from [Rail Map Painter](https://railmapgen.org/?app=rmp) when adding or editing custom nodes.

### Local Development

Clone the repository and install dependencies:

```bash
npm install
```

Useful scripts:

```bash
npm run dev       # Start the Vite development server
npm run build     # Type-check with TypeScript and build for production
npm run preview   # Preview the production build locally
npm run test      # Run tests with Vitest
npm run lint      # Lint source files with ESLint
```

## Usage

1. In the **Edit** workspace, pick a tool from the left toolbar to draw shapes, add a built-in pattern or Station Name composite, or import an `.svg` / `.json` file or Gallery work from the header upload menu.
2. Select shapes on the canvas or in the Layers tray to apply style presets, align or group elements, edit vertices, and fine-tune geometry, typography, and colours.
3. Switch to the **Interact** workspace to create variables (text, number, switch, colour, or options), test live values, and bind them to shape properties using variables or math expressions.
4. Open the **Publish** workspace to preview your design against Rail Map Painter track lines and badges, set its component role (Station or Decoration / Badge), and adjust its offset, scale, and rotation.
5. Copy the export code, send the node directly to Rail Map Painter, download a `.json` project backup, or sign in to publish or update your work in the Gallery.

## Contributing

We welcome contributions to Rail Map Painter Designer! Feel free to report bugs, suggest features, or submit pull requests on [GitHub Issues](https://github.com/railmapgen/rmp-designer/issues).

## License

Rail Map Painter Designer is released under the [GPL-3.0 License](./LICENCE).

## One More Thing

This doc is modeled after the [Rail Map Painter](https://github.com/railmapgen/rmp) README and drafted directly from this repository's source code.
