import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BlocksLibrary } from "./blocksLibrary/BlocksLibrary";
import Preview from "./preview/Preview";
import { Sidebar } from "./sidebar/Sidebar";
import { ToastProvider, useToast } from "./ui/Toast";
import { useEditorContext } from "../Store";
import { FR, VisualEditor } from "../visual-editor";
import EditIcon from "../assets/imgs/edit.svg?react";
import PreviewIcon from "../assets/imgs/preview.svg?react";

export function Layout({ visible = true }: { visible?: boolean }) {
    const [previewVisible, setPreviewVisible] = useState(false);
    const [externalRoot, setExternalRoot] = useState<HTMLElement | null>(null);
    const [deviceIndex, setDeviceIndex] = useState(() => {
        const index = VisualEditor.devices.findIndex(
            (device) => device.default,
        );
        return index < 0 ? 0 : index;
    });
    const externalWindow = useRef<Window | null>(null);
    const { rootElement } = useEditorContext();
    const { addToast } = useToast();
    const label = (key: string) => VisualEditor.lang[key] ?? FR[key];

    const restorePreview = () => {
        const popup = externalWindow.current;
        externalWindow.current = null;
        setExternalRoot(null);
        if (popup && !popup.closed) popup.close();
    };

    const openExternalPreview = () => {
        if (externalWindow.current && !externalWindow.current.closed) {
            externalWindow.current.focus();
            return;
        }

        let popup: Window | null = null;
        try {
            popup = window.open("", "_blank", "popup,width=1200,height=800");
            if (!popup) throw new Error("Popup blocked");
            const doc = popup.document;
            doc.title = label("externalPreviewTitle");
            const base = doc.createElement("base");
            base.href = rootElement.ownerDocument.baseURI;
            doc.head.appendChild(base);
            rootElement.ownerDocument.head
                .querySelectorAll('style, link[rel="stylesheet"]')
                .forEach((style) =>
                    doc.head.appendChild(style.cloneNode(true)),
                );
            doc.documentElement.style.height = "100%";
            doc.body.style.cssText = "height:100%;margin:0";
            const root = doc.createElement("div");
            root.className = "ve-editor-element";
            const baseSize = rootElement.ownerDocument.defaultView
                ?.getComputedStyle(rootElement)
                .getPropertyValue("--ve-rem");
            if (baseSize) root.style.setProperty("--ve-rem", baseSize);
            root.style.height = "100%";
            doc.body.appendChild(root);
            externalWindow.current = popup;
            const openedWindow = popup;
            popup.addEventListener(
                "pagehide",
                () => {
                    if (externalWindow.current === openedWindow) {
                        externalWindow.current = null;
                        setExternalRoot(null);
                        if (!openedWindow.closed) openedWindow.close();
                    }
                },
                { once: true },
            );
            setExternalRoot(root);
            popup.focus();
        } catch (error) {
            externalWindow.current = null;
            setExternalRoot(null);
            popup?.close();
            console.error("Unable to open external preview:", error);
            addToast({
                title: label("externalPreviewTitle"),
                message: label("externalPreviewError"),
                type: "error",
            });
        }
    };

    useEffect(() => {
        if (!visible) restorePreview();
    }, [visible]);

    useEffect(() => {
        const close = () => {
            const popup = externalWindow.current;
            externalWindow.current = null;
            if (popup && !popup.closed) popup.close();
        };
        window.addEventListener("pagehide", close);
        return () => {
            window.removeEventListener("pagehide", close);
            close();
        };
    }, []);

    const [isResizing, setIsResizing] = useState(false);

    const [sizerValue, setSizerValue] = useState<number | null>(null);

    const sidebarWidth = `clamp(min(calc(30 * var(--ve-rem, 16px)), 50%), ${sizerValue ?? 0}px, 50%)`;

    return (
        <div
            style={{ "--ve-sidebar-w": sidebarWidth } as React.CSSProperties}
            className={`ve-editor relative w-full h-full overflow-hidden grid-rows-[100%] grid max-md:grid-cols-1 max-md:grid-rows-[calc(100%_-_2.5rem)_1fr] md:grid-cols-[var(--ve-sidebar-w)_1fr] ${visible ? "editor-visible" : "editor-hidden"}`}>
            <div
                className={`w-full h-full max-md:col-start-1 max-md:row-start-1 ${previewVisible ? "max-md:opacity-0 max-md:pointer-events-none" : "max-md:opacity-100"} transition-[opacity] duration-200 z-2`}>
                <Sidebar></Sidebar>
            </div>

            <div
                className={`${isResizing ? "pointer-events-none" : ""} w-full h-full max-md:col-start-1 max-md:row-start-1 ${!previewVisible ? "max-md:opacity-0 max-md:pointer-events-none" : "max-md:opacity-100"} transition-[opacity] duration-200 bg-ve-light`}>
                {externalRoot ? (
                    <div className='h-full flex flex-col items-center justify-center gap-4'>
                        <p>{label("externalPreviewActive")}</p>
                        <button
                            type='button'
                            className='btn btn-ve-primary'
                            onClick={openExternalPreview}>
                            {label("focusExternalPreview")}
                        </button>
                        <button
                            type='button'
                            className='btn btn-ve-primary'
                            onClick={restorePreview}>
                            {label("restorePreview")}
                        </button>
                    </div>
                ) : (
                    <Preview
                        selectedIndex={deviceIndex}
                        onDeviceChange={setDeviceIndex}
                        onOpenExternal={openExternalPreview}
                    />
                )}
            </div>
            {externalRoot &&
                createPortal(
                    <ToastProvider>
                        <Preview
                            external
                            selectedIndex={deviceIndex}
                            onDeviceChange={setDeviceIndex}
                        />
                    </ToastProvider>,
                    externalRoot,
                )}
            <Sizer
                onResize={setSizerValue}
                onMouseDown={() => setIsResizing(true)}
                onMouseUp={() => setIsResizing(false)}
                left={sidebarWidth}
            />
            <MobileViewToggle
                onClick={(v) => setPreviewVisible(v)}
                isPreviewVisible={previewVisible}
            />

            <BlocksLibrary></BlocksLibrary>
        </div>
    );
}

function Sizer({
    onResize,
    onMouseDown,
    onMouseUp,
    left,
}: {
    onResize: (size: number) => void;
    onMouseDown?: (e: React.MouseEvent<HTMLDivElement>) => void;
    onMouseUp?: () => void;
    left: string;
}) {
    const isResizing = useRef(false);
    const element = useRef<HTMLDivElement | null>(null);
    const callbacks = useRef({ onResize, onMouseUp });
    callbacks.current = { onResize, onMouseUp };

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        e.preventDefault();
        isResizing.current = true;
        onMouseDown?.(e);
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isResizing.current) return;
            const container = element.current?.parentElement;
            if (!container) return;
            callbacks.current.onResize(
                e.clientX - container.getBoundingClientRect().left,
            );
        };

        const handleMouseUp = () => {
            if (!isResizing.current) return;
            isResizing.current = false;
            callbacks.current.onMouseUp?.();
        };

        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseup", handleMouseUp);
        return () => {
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mouseup", handleMouseUp);
        };
    }, []);

    return (
        <div
            ref={element}
            style={{ left }}
            onMouseDown={handleMouseDown}
            className='max-md:hidden h-full z-999 absolute top-0 -translate-x-1/2 cursor-col-resize w-2 bg-ve-dark/0 hover:bg-ve-dark/10 transition-colors'></div>
    );
}

function MobileViewToggle({
    onClick,
    isPreviewVisible,
}: {
    onClick: (v: boolean) => void;
    isPreviewVisible: boolean;
}) {
    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
        const action = (e.target as HTMLElement).closest("button")?.dataset
            .action;

        if (!action) return;
        onClick(action === "preview");
    };

    return (
        <div
            onClick={handleClick}
            className='w-full flex bg-ve-light md-hidden justify-center items-center'>
            <button
                type='button'
                data-action='edit'
                className={`px-4 py-2 text-5 ${!isPreviewVisible ? "bg-ve-primary text-ve-light" : "bg-ve-light text-black"} cursor-pointer`}>
                <EditIcon />
            </button>
            <button
                type='button'
                data-action='preview'
                className={`px-4 py-2 text-5 ${isPreviewVisible ? "bg-ve-primary text-ve-light" : "bg-ve-light text-black"} cursor-pointer`}>
                <PreviewIcon />
            </button>
        </div>
    );
}
