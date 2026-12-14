import { Ref, useCallback, useLayoutEffect, useMemo, useRef } from "react";
import ArrowIcon from "../../assets/imgs/arrow.svg?react";
import useBoolean from "../../hooks/useBoolean";
import { ComponentDefinition, DataAttributes } from "../../types";
import { isHTMLElement } from "../../utils/utils";
import { events } from "../../utils/events";

type SelectRenderValue = React.ReactNode | HTMLElement;

function RenderValue({ render }: { render: () => SelectRenderValue }) {
    const value = render();
    const containerRef = useRef<HTMLDivElement | null>(null);

    useLayoutEffect(() => {
        if (!isHTMLElement(value) || !containerRef.current) return;

        const container = containerRef.current;
        container.replaceChildren(value);

        return () => {
            if (value.parentNode === container) {
                container.removeChild(value);
            }
        };
    }, [value]);

    return (
        <div ref={isHTMLElement(value) ? containerRef : undefined}>
            {isHTMLElement(value) ? null : value}
        </div>
    );
}

export function Select({
    options,
    onChange,
    value,
    placeholder = "",
    hoverable = true,
    layout = "column",
    mode = "default",
    selectedRenderer,
    ref,
    listMaxHeight = 100,
    ...props
}: {
    options: {
        value: string | number | ComponentDefinition;
        render: () => SelectRenderValue;
    }[];
    onChange: (value: any) => void;
    hoverable?: boolean;
    placeholder?: string;
    listMaxHeight?: string | number;
    value?: any;
    mode?: "default" | "menu";
    selectedRenderer?: (opt: {
        value: string | number | ComponentDefinition;
        render: () => SelectRenderValue;
    }) => React.ReactNode;
    layout?:
        | "column"
        | {
              cols: number;
              width?: number | string;
          };
    ref?: Ref<HTMLDivElement>;
} & DataAttributes) {
    const mHeight = listMaxHeight
        ? typeof listMaxHeight === "number"
            ? `calc(${listMaxHeight} * var(--spacing))`
            : listMaxHeight
        : "300px";

    const [isOpen, open, close, toggle] = useBoolean(false);
    const handlerRef = useRef(null as HTMLDivElement | null);
    const listRef = useRef(null as HTMLDivElement | null);
    const selectedOption = useMemo(() => {
        const v = typeof value === "function" ? value() : value;

        return options.find(
            (option) => option.value === v || `${option.value}` === `${v}`,
        );
    }, [options, value]);
    const handleDocumentClick = useCallback(
        (e: Event) => {
            const target = e.target;
            const insideHandler =
                target instanceof Element
                    ? target.closest(".list-handler") === handlerRef.current
                    : false;

            if (isOpen && !insideHandler) {
                close();
            }
        },
        [isOpen, close],
    );

    const handleSelect = (value: string | number | ComponentDefinition) => {
        onChange(value);
        close();
    };

    useLayoutEffect(() => {
        let ro = null as unknown as ResizeObserver;
        document.addEventListener(events.CLICK_TOUCH, handleDocumentClick);
        document.addEventListener(events.CONTEXTMENU, handleDocumentClick);

        if (listRef.current && handlerRef.current) {
            ro = new ResizeObserver(() => {
                if (listRef.current && handlerRef.current) {
                    if (isOpen || mode === "menu") return;
                    listRef.current.style.minWidth = "auto";
                    handlerRef.current.style.minWidth = "auto";
                    const w = Math.max(
                        handlerRef.current.offsetWidth,
                        listRef.current.offsetWidth,
                    );
                    listRef.current.style.minWidth = `${w}px`;
                    handlerRef.current.style.minWidth = `${w}px`;
                }
            });

            ro.observe(window.document.body);
        }

        return () => {
            ro?.disconnect();
            ro = null as unknown as ResizeObserver;
            document.removeEventListener("click", handleDocumentClick);
            document.removeEventListener("contextmenu", handleDocumentClick);
        };
    }, [handleDocumentClick]);

    return (
        <div {...props} className='flex relative flex-col'>
            <div ref={ref} {...props}>
                <div
                    onClick={() => {
                        toggle();
                    }}
                    ref={handlerRef}
                    className={`gap-2 relative box-border cursor-pointer list-handler flex items-center p-2 ${isOpen ? "shadow-[0_0_0_1px_var(--colors-ve-dark)_inset]" : "bordered-input"} `}>
                    {selectedOption ? (
                        selectedRenderer ? (
                            selectedRenderer(selectedOption)
                        ) : (
                            <RenderValue render={selectedOption.render} />
                        )
                    ) : (
                        <span className='text-ve-dark/50 inline-block min-h-[1lh]'>
                            {placeholder}
                        </span>
                    )}
                    <ArrowIcon
                        className={`right-2 text-4 shrink-0 transition-transform ml-auto ${isOpen ? "rotate-180" : ""}`}
                    />
                </div>
            </div>

            <div
                data-mode={mode}
                onMouseOver={(e) => {
                    e.stopPropagation();
                }}
                ref={listRef}
                style={{
                    gridTemplateColumns:
                        layout == "column"
                            ? "1fr"
                            : `repeat(${layout.cols}, ${layout.width ?? "1fr"})`,
                    maxHeight: mHeight,
                }}
                className={`select-list overflow-auto gap-2 z-1000 grid border-x-1 border-ve-dark/30  min-w-full  top-full left-0 bg-ve-light  z-10 px-2 ${isOpen ? "opacity-100 pointer-events-auto py-2 h-auto absolute border-y-1" : "opacity-0 pointer-events-none py-0  h-0 border-y-0"} ${mode == "menu" ? "absolute" : ""}`}>
                {options.map((option) => (
                    <div
                        key={option.value.toString()}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleSelect(option.value);
                        }}
                        className={`w-full text-left  cursor-pointer ${selectedOption?.value === option.value || `${selectedOption?.value}` === `${option.value}` ? "bg-ve-primary/5" : ""}  ${hoverable ? "hover:bg-ve-primary/10" : ""} ${layout == "column" ? "mr-4 p-1" : ""} rounded-2`}>
                        <RenderValue render={option.render} />
                    </div>
                ))}
            </div>
        </div>
    );
}
