import { useLayoutEffect, useRef, useState } from "react";
import {
    ComponentValue,
    FieldDefinition,
    FieldsGroupComponent,
} from "../../types";
import { defineFieldsGroup } from "../../utils/utils";
import { FieldsRenderer } from "../sidebar/FieldsRenderer";

type FieldArgs = {
    fields: FieldDefinition<any, any>[];
    columns?: string;
    collapsed?: boolean;
    label?: string;
};
type RowComponentProps = {
    options: FieldArgs;
    value: ComponentValue["data"];
    onChange: (v: any) => void;
    label?: string;
};
function RowComponent({ onChange, options, value }: RowComponentProps) {
    const rowRef = useRef<HTMLDivElement>(null);
    const [hasOverflow, setHasOverflow] = useState(false);
    const onUpdate = (v: any, path: string) => {
        const data = {} as { [key: string]: any };
        const key = path.substring(1, path.length);

        data[key] = v;

        onChange(data);
    };

    const fields = Array.isArray(options.fields) ? options.fields : [];
    const gridTemplate =
        options.columns ?? "repeat(auto-fit, minmax(min(100%, 12rem), 1fr))";

    useLayoutEffect(() => {
        const row = rowRef.current;
        if (!row) {
            return;
        }

        const checkOverflow = () => {
            const currentTemplate = row.style.gridTemplateColumns;
            row.style.gridTemplateColumns = gridTemplate;
            Array.from(row.children).forEach((child) => {
                child.classList.toggle(
                    "overflowing",
                    child.scrollWidth > child.clientWidth + 1,
                );
            });
            const overflow = Array.from(row.children).some(
                (child) => child.scrollWidth > child.clientWidth + 1,
            );
            row.style.gridTemplateColumns = currentTemplate;
            const children = Array.from(row.children);
            children.forEach((child, index) => {
                const previous = children[index - 1];
                child.classList.toggle(
                    "wrapped",
                    !!previous &&
                        child.getBoundingClientRect().top >
                            previous.getBoundingClientRect().top + 1,
                );
            });
            setHasOverflow(overflow);
        };

        checkOverflow();
        const observer = new ResizeObserver(checkOverflow);
        observer.observe(row);
        Array.from(row.children).forEach((child) => observer.observe(child));

        return () => observer.disconnect();
    });

    return (
        <div className='flex flex-col gap-2'>
            {options.label && (
                <p className='font-500 text-ve-dark/60 text-4.2 mb-2'>
                    {options.label}
                </p>
            )}
            <div
                ref={rowRef}
                style={{
                    gridTemplateColumns: hasOverflow
                        ? "minmax(0, 1fr)"
                        : gridTemplate,
                }}
                className={`row grid w-full ${options.collapsed ? "gap-0" : "gap-2"}`}>
                {fields.map((f) => {
                    return (
                        <div className='w-full min-w-0' key={f.name}>
                            <FieldsRenderer
                                key={f.name}
                                fields={[f]}
                                data={value}
                                dataPath=''
                                onUpdate={onUpdate}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

const Component: FieldsGroupComponent<FieldArgs, ComponentValue["data"]> = ({
    onChange,
    options,
    value,
}) => {
    return <RowComponent options={options} value={value} onChange={onChange} />;
};

export const Row = defineFieldsGroup<FieldArgs, ComponentValue["data"]>(
    Component,
);
