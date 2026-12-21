# Visual Page Editor

A TypeScript library for embedding a visual page editor into a web application.
The editor is exposed as a Web Component, editable components are described in
JavaScript or TypeScript, and their HTML previews are produced by a server
endpoint controlled by the host application.

This repository contains the library, a Vite development demo, and a
Fastify/Edge demonstration server.

## Features

- Searchable block library organized into categories
- Block editing, insertion, deletion, and drag-and-drop reordering
- Responsive previews using configurable device sizes
- A detachable preview window synchronized with the editor
- JSON output stored in a hidden form field
- Text, rich HTML, number, color, file, select, radio, range, checkbox,
  repeater, and slot fields
- Layout groups using `Group`, `Row`, `Column`, and `Tabs`
- Synchronous, asynchronous, data-derived, or `ref`-linked field options
- Custom fields created with `defineField`
- Translatable interface with styles scoped away from the host page

## Installation

```bash
npm install visual-page-editor
```

Import the module and its stylesheet:

```ts
import { VisualEditor, Text } from "visual-page-editor";
import "visual-page-editor/style.css";
```

## Quick start

Register your blocks before defining the Custom Element:

```ts
import { Text, VisualEditor } from "visual-page-editor";
import "visual-page-editor/style.css";

const visualEditor = new VisualEditor();

visualEditor.registerBlock({
    name: "heading",
    label: "Heading",
    category: "Content",
    usableInSlot: true,
    fields: [
        Text("title", {
            label: "Text",
            defaultValue: "Hello!",
        }),
    ],
});

visualEditor.defineElement("visual-editor");
```

Place the element inside a form. The editor's save button submits that form,
while the resulting JSON is written to a hidden `textarea` using the name
supplied through the `name` attribute.

```html
<form method="post">
    <visual-editor
        id="page-content-editor"
        name="content"
        shown="true"
        value="[]"
        previewUrl="/preview"
        iconsUrl="/icons/{{name}}.svg">
    </visual-editor>
</form>
```

The editor's open/closed state is stored in `sessionStorage` for the current
URL and editor element in the same tab. Give each editor a unique, stable HTML
`id` so its state can be restored reliably after a reload; `VisualEditor.id` is
regenerated each time the JavaScript instance is created. If no element `id` is
set, the editor falls back to its `name` and its position among elements with
the same custom element tag and name. On restoration, the saved state also
updates the element's `shown` attribute.
`shown="always"` keeps the editor visible, hides the close button, and clears
any saved visibility state.

The preview URL receives either a single `{ _name, _id, data }` block or the
complete block array as a JSON POST request and must return HTML. See
`server/server.ts` for a Fastify and Edge implementation.

Use the preview toolbar to open the preview in a separate window or tab. It
fills that window and shares the editor's live data and block controls. Device
size controls remain in the editor; closing the window restores the embedded
preview. The external preview closes when the editor or its host page closes.
If the browser blocks popups, allow them for the host page and retry.

## Shared and instance-specific blocks

By default, `registerBlock` adds a block to the shared registry, making it
available to all editor instances. Pass `true` as the second argument to keep a
block available only to the `VisualEditor` instance on which it is registered:

```ts
editor.registerBlock(instanceSpecificBlock, true);
```

The exported `blocks` array contains shared blocks only.

## Interface size

The editor ignores the host page's root `font-size`. All sizes derive from a
base unit of `16px`, which can be changed with `baseSize` (a number in pixels
or any CSS length), either in the constructor or in `defineElement` (which
takes precedence):

```ts
const visualEditor = new VisualEditor({ baseSize: 14 });
visualEditor.defineElement("visual-editor", { baseSize: "0.9em" });
```

## Documentation

The complete documentation is available in [`doc/index.html`](doc/index.html).
It is a standalone static website that can be opened directly or served by any
HTTP server.

It covers:

- Web Component and preview endpoint configuration
- Every option provided by every exported field
- Blocks, JSON data, and dynamic options
- Creating a custom field with `defineField`
- Customizing translations from the exported `FR` dictionary

## Development

Node.js and npm are required.

```bash
npm install
npm run server
npm run dev
```

The Fastify server listens on `http://localhost:8000`. Vite serves the
development demo on `http://localhost:5173` and proxies `/preview`, `/api`, and
`/files` to the demonstration server.

The demo is intentionally not built as a separate application. Vite transforms
[`demo/main.tsx`](demo/main.tsx) on demand when `npm run dev` is running.

Available commands:

| Command          | Purpose                                                         |
| ---------------- | --------------------------------------------------------------- |
| `npm run dev`    | Run the Vite development demo.                                  |
| `npm run server` | Run the demonstration renderer and file API.                    |
| `npm run build`  | Build the library and emit its TypeScript declarations.         |
| `npm test`       | Current placeholder; no automated test suite is configured yet. |

## Project structure

```text
demo/                       Demo block configuration
doc/                        Standalone documentation website
public/                     Icons and files served by the demo
server/
  server.ts                 Fastify server and preview contract
  views/                    Edge page and component templates
src/
  components/fields/        Fields provided by the library
  langs/                    Built-in translations
  utils/utils.ts            defineField, ref, and utilities
  visual-editor.tsx         Public API and Web Component
```

The published library output is generated in `dist/`: `visual-editor.js`,
`visual-editor.d.ts`, and `visual-page-editor.css`.

## Contributing

Contributions can be proposed through the GitHub repository. Keep the existing
TypeScript and Prettier conventions and run at least:

```bash
npm run build
```

## License

The package declares the **ISC** license in `package.json`. The repository does
not currently contain a separate license file.
