import { useRef, useLayoutEffect } from "react";
import { FieldComponent } from "../../types";
import { defineField } from "../../visual-editor";

function CheckboxComponent({
    value,
    onChange,
    label,
}: {
    value: boolean;
    onChange: (value: boolean) => void;
    label?: string;
}) {
    const element = useRef(null as HTMLLabelElement | null);
    const isRowElement = useRef(false);
    useLayoutEffect(() => {
        if (element.current) {
            isRowElement.current = element.current?.closest(".row") !== null;
            /* if (isRowElement.current) {
                const div = document.createElement("div");
                div.classList.add("opacity-0");
                div.innerText = "row";
                element.current.parentElement?.parentElement?.prepend(div);
                element.current.classList.add("translate-y--1");
            } */
        }
    }, []);

    return (
        <label
            ref={element}
            className={`flex items-center group cursor-pointer select-none ${isRowElement.current ? "p-bs-[calc(1lh_+_2_*_var(--spacing))]" : ""}`}>
            <div
                className={` gap-2 w-full flex items-center ${isRowElement.current ? "min-h-[calc(1lh_+_4_*_var(--spacing))]" : ""}`}>
                <input
                    type='checkbox'
                    className='hidden'
                    checked={value}
                    onChange={(e) => onChange(e.target.checked)}
                />
                <div
                    className={`w-11 h-6 relative rounded-7 transition-all ${value ? "bg-ve-primary group-hover:bg-ve-primary/90" : "bg-ve-primary/20 group-hover:bg-ve-primary/40"}`}>
                    <div
                        className={`h-4 w-4 absolute top-1 left-1 rounded-full bg-ve-light transition-transform ${value ? "translate-x-5" : "translate-x-0"}`}></div>
                </div>
                {label && <span>{label}</span>}
            </div>
        </label>
    );
}

const Component: FieldComponent<{ label?: string }, boolean> = ({
    value,
    onChange,
    options,
}) => {
    return (
        <CheckboxComponent
            value={value}
            onChange={onChange}
            label={options.label}></CheckboxComponent>
    );
};

export const Checkbox = defineField<
    { label?: string; defaultValue?: boolean },
    boolean
>({
    defaultOptions: {
        defaultValue: false,
        label: "",
    },
    render: Component,
});
