import { useEffect, useCallback, useState } from "react";
import ChevronIcon from "../../assets/imgs/arrow.svg?react";
import useBoolean from "../../hooks/useBoolean";
import { FieldComponent, ValueFieldOptions } from "../../types";
import { defineField } from "../../visual-editor";
import { Field } from "./Field";

type FieldArgs = ValueFieldOptions<number> & {
    min?: number;
    max?: number;
    each?: number;
    suffix?: string;
};

type NumberComponentProps = {
    value: number;
    each: number;
    onChange: (v: number) => void;
    min: number;
    max: number;
    suffix?: string;
};

const defaultOptions = {
    defaultValue: 0,
    max: Infinity,
    min: -Infinity,
    each: 1,
    suffix: "",
};

function NumberComponent({
    value,
    onChange,
    each,
    max,
    min,
    suffix,
}: NumberComponentProps) {
    const [active, setActiveTrue, setActiveFalse] = useBoolean(false);
    const [action, setAction] = useState<"increment" | "decrement" | null>(
        null,
    );
    const [inputValue, setInputValue] = useState(String(value));

    const allowDecimals = !Number.isInteger(each);
    const decimals = `${each}`.split(".")[1]?.length ?? 0;

    useEffect(() => {
        setInputValue(String(value));
    }, [value]);

    const update = useCallback(
        (type: "increment" | "decrement") => {
            const nextValue =
                type === "increment"
                    ? Math.min(value + each, max)
                    : Math.max(value - each, min);

            onChange(Number(nextValue.toFixed(decimals)));
        },
        [value, each, min, max, decimals, onChange],
    );

    useEffect(() => {
        if (!active || !action) return;

        const interval = setInterval(() => {
            update(action);
        }, 200);

        return () => clearInterval(interval);
    }, [active, action, update]);

    const stop = () => {
        setAction(null);
        setActiveFalse();
    };

    const onInput = (v: string) => {
        const regex = allowDecimals ? /^-?\d*(\.\d*)?$/ : /^-?\d*$/;

        if (!regex.test(v)) return;

        setInputValue(v);
    };

    // Clamp input value when min or max changes
    useEffect(() => {
        if (inputValue === "") return;
        const num = Number(inputValue);
        if (Number.isNaN(num)) return;
        const clamped = Math.min(Math.max(num, min), max);
        if (clamped !== num) setInputValue(String(clamped));
    }, [min, max, inputValue]);

    const commit = () => {
        const num = Number(inputValue);

        if (inputValue.trim() === "" || Number.isNaN(num)) {
            setInputValue(String(value));
            return;
        }

        const clamped = Math.min(Math.max(num, min), max);
        setInputValue(String(clamped));
        if (clamped !== value) onChange(clamped);
    };

    return (
        <div className='w-full flex relative bordered-input items-center'>
            <input
                type='text'
                value={inputValue}
                onChange={(e) => onInput(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => {
                    if (e.key === "Enter") {
                        e.preventDefault();
                        commit();
                    }
                }}
                className='w-0 min-w-0 flex-grow p-2'
            />
            {suffix && <span className='ml-2 mr-2'>{suffix}</span>}

            <div
                onMouseLeave={stop}
                className='flex flex-col relative  border-1 border-solid border-transparent hover:border-ve-primary self-stretch'>
                <button
                    type='button'
                    onMouseDown={() => {
                        update("increment");
                        setAction("increment");
                        setActiveTrue();
                    }}
                    onMouseUp={stop}
                    className='hover:bg-ve-primary/10 flex-grow'>
                    <ChevronIcon className='w-6 rotate-180' />
                </button>

                <button
                    type='button'
                    onMouseDown={() => {
                        update("decrement");
                        setAction("decrement");
                        setActiveTrue();
                    }}
                    onMouseUp={stop}
                    className='hover:bg-ve-primary/10 flex-grow'>
                    <ChevronIcon className='w-6' />
                </button>
            </div>
        </div>
    );
}

const Component: FieldComponent<FieldArgs & typeof defaultOptions, number> = ({
    value,
    onChange,
    options,
}) => {
    return (
        <Field label={options.label} description={options.description}>
            <NumberComponent
                value={
                    value ??
                    (Number.isFinite(options.min)
                        ? options.min
                        : options.defaultValue)
                }
                each={options.each}
                max={options.max}
                min={options.min}
                onChange={onChange}
                suffix={options.suffix}
            />
        </Field>
    );
};

export const NumberField = defineField<
    FieldArgs,
    number,
    typeof defaultOptions
>({
    defaultOptions,
    render: Component,
});
