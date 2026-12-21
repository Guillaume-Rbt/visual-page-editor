import { ComponentDefinition, ComponentValue, Device } from "./types";
import { events } from "./utils/events";
import { createRoot } from "react-dom/client";
import { VisualEditor as VisualEditorComponent } from "./VisualEditor";
import { EditorContextProvider, usePartialStore } from "./Store";
import type { EditorOptions } from "./Store";
import { Translation } from "./types";
import { fr as FR } from "./langs/fr";
import "./assets/css/app.css";
import "virtual:uno.css";
import { ToastProvider } from "./components/ui/Toast";
import type { Root } from "react-dom/client";
import { v4 as uuidv4 } from "uuid";
import * as allTypes from "./types";

const defaultDevices: Device[] = [
    { name: "Mobile", type: "mobile", size: [390, 900] },
    { name: "Desktop", type: "desktop", size: ["100%", "100%"], default: true },
];

const sharedBlocks: ComponentDefinition[] = [];

const SHOWN_STORAGE_PREFIX = "visual-editor:shown";
const LEGACY_SHOWN_STORAGE_KEY = "shown";

function getPageUrl(): string {
    return [
        window.location.origin,
        window.location.pathname,
        window.location.search,
    ].join("");
}

function clearShownStateForOtherPages(): void {
    const namespacePrefix = `${SHOWN_STORAGE_PREFIX}:`;
    const currentPageUrl = encodeURIComponent(getPageUrl());
    const currentPagePrefix = `${namespacePrefix}${currentPageUrl}:`;
    const storage = window.sessionStorage;

    for (let index = storage.length - 1; index >= 0; index--) {
        const key = storage.key(index);
        if (
            key?.startsWith(namespacePrefix) &&
            !key.startsWith(currentPagePrefix)
        ) {
            storage.removeItem(key);
        }
    }
}

function getShownStorageKey(element: HTMLElement): string {
    const identityType = element.id ? "id" : "name";
    const identity = element.id || element.getAttribute("name") || "content";
    const root = element.getRootNode() as Document | ShadowRoot;
    const occurrence = Array.from(root.querySelectorAll(element.localName))
        .filter((candidate) => {
            const candidateIdentityType = candidate.id ? "id" : "name";
            const candidateIdentity =
                candidate.id || candidate.getAttribute("name") || "content";
            return (
                candidateIdentityType === identityType &&
                candidateIdentity === identity
            );
        })
        .indexOf(element);
    return [
        SHOWN_STORAGE_PREFIX,
        encodeURIComponent(getPageUrl()),
        encodeURIComponent(element.localName),
        identityType,
        encodeURIComponent(identity),
        occurrence,
    ].join(":");
}

const isValidData = (data: any): data is ComponentValue[] => {
    return (
        Array.isArray(data) &&
        data.every(
            (item) =>
                typeof item === "object" &&
                item !== null &&
                "_id" in item &&
                "_name" in item,
        )
    );
};

class VisualEditor {
    static lang: Translation = FR;
    static devices: Device[] = defaultDevices;
    id = uuidv4();
    private instanceBlocks: ComponentDefinition[] = [];
    editorOptions: Partial<EditorOptions>;
    baseSize?: number | string;

    get blocks(): ComponentDefinition[] {
        const sharedNames = new Set(sharedBlocks.map((block) => block.name));

        return [
            ...sharedBlocks,
            ...this.instanceBlocks.filter(
                (block) => !sharedNames.has(block.name),
            ),
        ];
    }

    constructor(
        options: {
            lang?: Translation;
            devices?: Device[];
            reorderable?: boolean;
            requiredBlocks?: string[];
            allowAdd?: boolean;
            baseSize?: number | string;
        } = {},
    ) {
        VisualEditor.lang = options.lang ?? FR;
        VisualEditor.devices = options.devices ?? defaultDevices;
        this.baseSize = options.baseSize;
        this.editorOptions = {
            reorderable: options.reorderable ?? true,
            requiredBlocks: options.requiredBlocks ?? [],
            allowAdd: options.allowAdd ?? true,
        };
    }

    registerBlock(options: ComponentDefinition, instanceBlock = false) {
        if (this.blocks.some((block) => block.name === options.name)) {
            console.warn(`Block with name "${options.name}" already exists.`);
            return this;
        }

        const block = { usableInSlot: false, ...options };

        if (instanceBlock) {
            this.instanceBlocks.push(block);
        } else {
            sharedBlocks.push(block);
        }

        return this;
    }

    defineElement(
        name = "visual-editor",
        elementOptions: { baseSize?: number | string } = {},
    ) {
        const instance = this;
        const baseSize = elementOptions.baseSize ?? this.baseSize;

        class Element extends HTMLElement {
            root = null as unknown as Root;
            data = [];
            name = "content";
            previewUrl = "/preview";
            pasteData = false;
            private initialized = false;
            editorInstance = instance;
            private get shownStorageKey() {
                return getShownStorageKey(this);
            }

            static get observedAttributes() {
                // HTML attribute names are lowercased, camelCase entries never match
                return ["previewurl", "value", "iconsurl", "shown"];
            }

            constructor() {
                super();
            }

            connectedCallback() {
                this.data = JSON.parse(this.getAttribute("value") ?? "[]");
                this.name = this.getAttribute("name") ?? "content";
                this.previewUrl = this.getAttribute("previewUrl") ?? "/preview";
                this.classList.add("ve-editor-element");
                if (baseSize !== undefined) {
                    this.style.setProperty(
                        "--ve-rem",
                        typeof baseSize === "number"
                            ? `${baseSize}px`
                            : baseSize,
                    );
                }
                if (!this.root) {
                    this.root = createRoot(this);
                }

                document.addEventListener(
                    events.PASTE,
                    this.handlePasteData.bind(this),
                );
                document.addEventListener(events.COPY, (event) => {
                    this.pasteData = false;
                });
                window.sessionStorage.removeItem(LEGACY_SHOWN_STORAGE_KEY);
                clearShownStateForOtherPages();
                if (this.getAttribute("shown") === "always") {
                    window.sessionStorage.removeItem(this.shownStorageKey);
                } else {
                    const savedShown = window.sessionStorage.getItem(
                        this.shownStorageKey,
                    );
                    if (savedShown !== null) {
                        this.setAttribute("shown", savedShown);
                    }
                }
                this.render();
                this.initialized = true;
            }

            async handlePasteData() {
                if (this.pasteData) {
                    await navigator.clipboard.readText().then((text) => {
                        const pasteData = JSON.parse(text);

                        if (!isValidData(pasteData)) {
                            console.error("Invalid data format for paste");
                            return;
                        }

                        this.data = JSON.parse(text);

                        this.render();
                    });
                }
            }

            attributeChangedCallback(
                name: string,
                oldValue: string,
                newValue: string,
            ) {
                // The initial markup attributes fire this callback before connectedCallback;
                // they must not overwrite the state saved in sessionStorage.
                if (
                    oldValue == newValue ||
                    !this.isConnected ||
                    !this.initialized
                ) {
                    return;
                }
                switch (name) {
                    case "previewurl":
                        this.previewUrl =
                            this.getAttribute("previewUrl") ?? "/preview";
                        break;
                    case "shown":
                        if (newValue === "always") {
                            window.sessionStorage.removeItem(
                                this.shownStorageKey,
                            );
                        } else {
                            window.sessionStorage.setItem(
                                this.shownStorageKey,
                                newValue ?? "false",
                            );
                        }
                        break;
                }

                this.render();
            }

            render() {
                if (!this.root) {
                    this.root = createRoot(this);
                }

                const shown = this.getAttribute("shown");
                const isShown = shown === "true" || shown === "always";

                this.root.render(
                    <ToastProvider>
                        <EditorContextProvider
                            rootElement={this}
                            previewUrl={this.previewUrl}
                            iconsUrl={this.getAttribute("iconsUrl") || "/icons"}
                            blocks={this.editorInstance.blocks}
                            editorOptions={this.editorInstance.editorOptions}
                            data={this.data}
                            showCloseButton={shown !== "always"}>
                            <VisualEditorComponent
                                visible={isShown !== false}
                            />
                            <HiddenTextarea name={this.name} />
                        </EditorContextProvider>
                    </ToastProvider>,
                );
            }

            disconnectedCallback() {
                this.root?.unmount();
            }
        }
        customElements.define(name, Element);
    }
}

function HiddenTextarea({ name = "content" }) {
    const { data } = usePartialStore("data");

    return (
        <textarea
            readOnly
            hidden
            name={name}
            value={JSON.stringify(data)}></textarea>
    );
}

export { VisualEditor, sharedBlocks as blocks };
export { defineField, translation, ref } from "./utils/utils";
export type * from "./types";
export { FieldsRenderer } from "./components/sidebar/FieldsRenderer";
export { FR };

// FIELD EXPORTS

export { Checkbox } from "./components/fields/Checkbox";
export { Color } from "./components/fields/Color";
export { Column } from "./components/fields/Column";
export { Field } from "./components/fields/Field";
export { File } from "./components/fields/File";
export { Group } from "./components/fields/Group";
export { HTMLText } from "./components/fields/HTMLText";
export type { HTMLTextButton } from "./components/fields/HTMLText";
export { NumberField as Number } from "./components/fields/Number";
export { Radio } from "./components/fields/Radio";
export { Range } from "./components/fields/Range";
export { Repeater } from "./components/fields/Repeater";
export { Row } from "./components/fields/Row";
export { Select } from "./components/fields/Select";
export { Slot } from "./components/fields/Slot";
export { Tabs } from "./components/fields/Tabs";
export { Text } from "./components/fields/Text";
