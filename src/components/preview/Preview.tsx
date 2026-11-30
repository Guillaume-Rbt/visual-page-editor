import { useEffect, useLayoutEffect, useRef } from "react";
import { useEditorContext, useDataGetter } from "../../Store";
import useBoolean from "../../hooks/useBoolean";
import { Loader } from "../ui/Loader";
import { PreviewBlocks } from "./PreviewBlocks";
import { createPortal } from "react-dom";
import { ComponentValue, Device } from "../../types";
import { FR, translation, VisualEditor } from "../../visual-editor";
import { getScale } from "../../utils/utils";
import DesktopIcon from "../../assets/imgs/desktop.svg?react";
import TabletPortraitIcon from "../../assets/imgs/tablet-landscape.svg?react";
import TabletLandscapeIcon from "../../assets/imgs/tablet-portrait.svg?react";
import MobilePortraitIcon from "../../assets/imgs/mobile-landscape.svg?react";
import MobileLandscapeIcon from "../../assets/imgs/mobile-portrait.svg?react";
import ExternalWindowIcon from "../../assets/imgs/external-window.svg?react";
import { Tooltip } from "../ui/Tooltip";

export default function Preview({
    selectedIndex,
    onDeviceChange,
    onOpenExternal,
    external = false,
}: {
    selectedIndex: number;
    onDeviceChange: (index: number) => void;
    onOpenExternal?: () => void;
    external?: boolean;
}) {
    const getData = useDataGetter();
    const { previewUrl } = useEditorContext();
    const data = useRef<ComponentValue[]>([]);
    const iframe = useRef<HTMLIFrameElement>(null);
    const htmlAdded = useRef(false);
    const root = useRef<HTMLDivElement>(null);
    const frameWrapper = useRef<HTMLDivElement>(null);
    const currentDevice = useRef<Device | null>(null);
    const initHTML = useRef<Record<string, string>>({});
    const [loaded, setLoadedTrue, setLoadedFalse] = useBoolean(false);

    const handleDeviceChange = (device: Device) => {
        currentDevice.current = device;

        if (iframe.current && frameWrapper.current) {
            iframe.current.style.width =
                typeof device.size[0] === "number"
                    ? `${device.size[0]}px`
                    : device.size[0];
            iframe.current.style.height =
                typeof device.size[1] === "number"
                    ? `${device.size[1]}px`
                    : device.size[1];

            const scale = getScale({
                element: iframe.current,
                parent: frameWrapper.current,
            });
            iframe.current.style.transformOrigin = "center center";
            iframe.current.style.transform = `scale(${scale})`;
        }
    };

    useLayoutEffect(() => {
        if (external || !frameWrapper.current || !iframe.current) return;

        const observer = new ResizeObserver(() => {
            if (currentDevice.current) {
                handleDeviceChange(currentDevice.current);
            }
        });

        observer.observe(frameWrapper.current);
        observer.observe(iframe.current);

        return () => observer.disconnect();
    }, [external]);

    useEffect(() => {
        const controller = new AbortController();
        htmlAdded.current = false;
        setLoadedFalse();
        data.current = getData();
        const load = async () => {
            try {
                const r = await fetch(previewUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data.current),
                    signal: controller.signal,
                });
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
                const html = await r.text();
                if (controller.signal.aborted || !iframe.current) return;
                htmlAdded.current = true;
                iframe.current.srcdoc = html;
            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error(
                        `Preview unavailable (${previewUrl}):`,
                        error,
                    );
                }
            }
        };
        void load();
        return () => controller.abort();
    }, [previewUrl]);

    const onLoad = async () => {
        if (!htmlAdded.current) return;

        const iFrameDoc = iframe.current!.contentDocument!;

        iFrameDoc.addEventListener("click", (e) => {
            e.preventDefault();
        });

        const componentsRoot = iFrameDoc.querySelector(
            "#components-root",
        ) as HTMLDivElement | null;
        if (!componentsRoot) return;
        root.current = componentsRoot;
        const latestData = getData();
        initHTML.current = Array.from(componentsRoot.children).reduce<
            Record<string, string>
        >((acc, c, i) => {
            const initial = data.current[i];
            if (initial && latestData.some((block) => block === initial)) {
                acc[initial._id] = c.outerHTML;
            }
            return acc;
        }, {});

        const style = iFrameDoc.createElement("style");
        //style.textContent = unoCss;
        iFrameDoc.head.appendChild(style);
        root.current.innerHTML = "";
        setLoadedTrue();
    };

    return (
        <div
            className={`${external ? "w-full" : "md:w-[calc(100%_-_2_*var(--spacing))] md-left-2"} h-full flex flex-col relative`}>
            {!external && (
                <div className='flex items-center'>
                    <PreviewSize
                        selectedIndex={selectedIndex}
                        onSelect={onDeviceChange}
                        onChange={handleDeviceChange}
                    />
                    {onOpenExternal && (
                        <Tooltip
                            text={
                                VisualEditor.lang.openExternalPreview ??
                                FR.openExternalPreview
                            }>
                            <button
                                type='button'
                                aria-label={
                                    VisualEditor.lang.openExternalPreview ??
                                    FR.openExternalPreview
                                }
                                className='px-4 py-2 text-5 cursor-pointer'
                                onClick={onOpenExternal}>
                                <ExternalWindowIcon aria-hidden='true' />
                            </button>
                        </Tooltip>
                    )}
                </div>
            )}
            {!loaded && <Loader />}
            <div
                className={`relative w-full h-1 grow-1 flex items-center justify-center transition-opacity ${!loaded ? "opacity-0" : "opacity-100"} overflow-hidden  bg-ve-primary/2`}
                ref={frameWrapper}>
                <iframe
                    onLoad={onLoad}
                    className={
                        external
                            ? "h-full w-full border-0"
                            : "h-full top-0 left-0 w-full transition-all outline-.3 outline-solid outline-ve-dark/5 shadow-lg max-md:w-full! max-md:h-full! max-md:scale-100! max-md:translate-x-0! max-md:translate-y-0!"
                    }
                    ref={iframe}></iframe>
                {loaded &&
                    createPortal(
                        <PreviewBlocks
                            initHTML={initHTML.current}></PreviewBlocks>,
                        root.current!,
                    )}
            </div>
        </div>
    );
}

const DevicesIcons = {
    desktop: <DesktopIcon />,
    tablet: {
        portrait: <TabletPortraitIcon />,
        landscape: <TabletLandscapeIcon />,
    },
    mobile: {
        portrait: <MobilePortraitIcon />,
        landscape: <MobileLandscapeIcon />,
    },
};

function PreviewSize({
    selectedIndex,
    onSelect,
    onChange,
}: {
    selectedIndex: number;
    onSelect: (index: number) => void;
    onChange: (device: Device) => void;
}) {
    const devices = VisualEditor.devices;

    const handleChange = (index: number) => {
        onSelect(index);
        onChange(devices[index]);
    };

    useEffect(() => {
        onChange(devices[selectedIndex]);
    }, [selectedIndex]);

    return (
        <div className='flex w-full justify-center max-md:hidden'>
            {devices.map((device, index) => (
                <Tooltip
                    key={device.name}
                    text={`${translation("width")} : ${typeof device.size[0] === "number" ? device.size[0] + "px" : device.size[0]}<br>${translation("height")} : ${typeof device.size[1] === "number" ? device.size[1] + "px" : device.size[1]}`}>
                    <button
                        type='button'
                        key={device.name}
                        className={`px-4 py-2 text-5 ${selectedIndex === index ? "bg-ve-primary text-ve-light" : "bg-ve-light text-black"} cursor-pointer`}
                        onClick={() => handleChange(index)}>
                        {device.type === "desktop"
                            ? DevicesIcons.desktop
                            : DevicesIcons[device.type][
                                  device.orientation || "portrait"
                              ]}
                    </button>
                </Tooltip>
            ))}
        </div>
    );
}
