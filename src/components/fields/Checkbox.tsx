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

    useLayoutEffect(() => {
        if (element.current) {
            const isRowElement = element.current?.closest(".row") !== null;
            if (isRowElement) {
                const div = document.createElement("div");
                element.current.parentElement?.parentElement?.prepend(div);
            }
        }
    }, []);

    return (
        <label
            ref={element}
            className='flex items-center gap-2 group cursor-pointer select-none'>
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
