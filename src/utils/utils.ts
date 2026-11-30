import { RadioLabel } from "../components/fields/Radio";
import {
    ComponentDefinition,
    DataRef,
    FieldComponent,
    FieldDefinition,
    FieldData,
    FieldOptions,
    FieldOptionValue,
    FieldsdGroupDefinition,
    FieldsGroupComponent,
    Translation,
} from "../types";

import { VisualEditor } from "../visual-editor";

/** Creates a reference to a sibling data field. The value is resolved at render time. */
export function ref<T = unknown>(key: string): DataRef<T> {
    return { __isDataRef: true, key } as DataRef<T>;
}

/** Returns true if the value is a Promise or any thenable. */
export function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
    return (
        value instanceof Promise ||
        (typeof value === "object" &&
            value !== null &&
            typeof (value as PromiseLike<unknown>).then === "function")
    );
}

/** Returns true if the value is a DataRef created with `ref()`. */
export function isDataRef(value: unknown): value is DataRef<unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        (value as DataRef<unknown>).__isDataRef === true
    );
}

type OptionalDefaultKeys<
    Options extends FieldOptions,
    Defaults extends Partial<Options>,
> = Extract<keyof Options, keyof Defaults>;

type WithDataRefs<T> = {
    [K in keyof T]: FieldOptionValue<T[K]>;
};

type FieldInputOptions<
    Options extends FieldOptions,
    Defaults extends Partial<Options>,
> = WithDataRefs<
    Omit<Options, "enabled" | OptionalDefaultKeys<Options, Defaults>> &
    Partial<
        Pick<
            Options,
            Exclude<OptionalDefaultKeys<Options, Defaults>, "enabled">
        >
    >
> & {
    enabled?: FieldOptionValue<boolean>;
};

type MergedFieldOptions<
    Options extends FieldOptions,
    Defaults extends Partial<Options>,
> = Omit<Options, OptionalDefaultKeys<Options, Defaults>> &
    Required<Pick<Options, OptionalDefaultKeys<Options, Defaults>>> & {
        enabled: boolean;
    };

export function defineField<
    Options extends FieldOptions,
    Value,
    Defaults extends Partial<Options> = Partial<Options>,
>(args: {
    defaultOptions: Defaults;
    render: FieldComponent<MergedFieldOptions<Options, Defaults>, Value>;
}) {
    return (
        name: string,
        options = {} as FieldInputOptions<Options, Defaults>,
    ): FieldDefinition<
        MergedFieldOptions<Options, Defaults>,
        Value,
        FieldInputOptions<Options, Defaults>
    > => {
        const { defaultOptions } = args;
        const optionsWithFields = options as unknown as OptionsWithFields;
        const defaultValue = optionsWithFields.fields &&
            !("defaultValue" in defaultOptions) &&
            !("defaultValue" in options)
            ? getFieldsDefaultValues(optionsWithFields.fields)
            : ((
                { ...defaultOptions, ...options } as {
                    defaultValue?: unknown;
                }
            ).defaultValue ?? null);

        const mergedOptions = {
            enabled: true,
            ...args.defaultOptions,
            ...options,
            defaultValue,
        };
        return {
            ...args,
            name,
            options: mergedOptions as FieldInputOptions<Options, Defaults>,
        };
    };
}
type OptionsWithFields = {
    fields: FieldDefinition<any, any>[];
};

export function getFieldsDefaultValues(
    fields: ComponentDefinition["fields"],
): Record<string, any> {
    const data: Record<string, any> = {};

    function getDefaultValue(field: { options: FieldOptions }): any {
        const defaultValue = field.options.defaultValue;
        if (isPromiseLike(defaultValue)) return undefined;
        return typeof defaultValue === "function"
            ? defaultValue()
            : (defaultValue ?? null);
    }

    for (const field of fields) {
        if (!field.group) {
            data[field.name!] = getDefaultValue(field);
            continue;
        }

        if (Array.isArray(field.options)) {
            for (const tab of field.options) {
                const defaults = getFieldsDefaultValues(tab.fields);
                if (tab.useTabNameAsKey) {
                    const key = tab.key ?? tab.name;
                    data[key] = { ...data[key], ...defaults };
                } else {
                    Object.assign(data, defaults);
                }
            }
        } else {
            Object.assign(data, getFieldsDefaultValues(field.options.fields));
        }
    }

    return data;
}

export function defineFieldsGroup<
    Options extends OptionsWithFields | OptionsWithFields[],
    Value,
>(render: FieldsGroupComponent<Options, Value>) {
    return (
        options = {} as Options,
    ): FieldsdGroupDefinition<Options, Value> => {
        let name = "";

        const fields = Array.isArray(options)
            ? options.flatMap((obj) => obj.fields)
            : options.fields;

        if (options != null && typeof options == "object") {
            name =
                "name" in options
                    ? (options.name as string)
                    : fields.map((f) => f.name).join("-");
        }
        return {
            group: true,
            render: render,
            options: options,
            name: name,
            ...options,
        } as FieldsdGroupDefinition<Options, Value>;
    };
}

export function translation(key: keyof Translation): string {
    return VisualEditor.lang[key];
}

export function setDeepValue(obj: any, keys: string[], data: unknown): any {
    const [key, ...rest] = keys;

    const clone = Array.isArray(obj) ? [...obj] : { ...obj };
    if (Array.isArray(clone)) {
        const index = Number(key);
        if (!Number.isNaN(index)) {
            if (rest.length === 0) {
                clone[index] = data;
                return clone;
            }

            clone[index] = setDeepValue(clone[index], rest, data);
            return clone;
        }

        const itemIndex = clone.findIndex((item) => item && item._id === key);
        if (itemIndex === -1) {
            return clone;
        }

        if (rest.length === 0) {
            clone[itemIndex] = data;
            return clone;
        }

        clone[itemIndex] = setDeepValue(clone[itemIndex], rest, data);
        return clone;
    }

    if (rest.length === 0) {
        clone[key] = data;
        return clone;
    }

    clone[key] = setDeepValue(clone[key], rest, data);

    return clone;
}

export function debounce<T extends (...args: any[]) => void>(
    callback: T,
    delay: number,
) {
    let timeout: ReturnType<typeof setTimeout>;

    return (...args: Parameters<T>) => {
        clearTimeout(timeout);

        timeout = setTimeout(() => {
            callback(...args);
        }, delay);
    };
}

export function stringifyValue(
    v: number | string | string[] | number[],
): string {
    return Array.isArray(v) ? v.join(" ") : `${v}`;
}

export function insertIntoArray<T>(array: T[], index: number, value: T): T[] {
    return [...array.slice(0, index), value, ...array.slice(index)];
}

export function deleteFromArray<T>(array: T[], index: number): T[] {
    return [...array.slice(0, index), ...array.slice(index + 1)];
}

export function getScale(options: {
    element: HTMLElement;
    parent: HTMLElement;
}): number {
    const { element, parent } = options;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const targetWidth = parent.offsetWidth;
    const targetHeight = parent.offsetHeight;

    const scaleX = width > 0 ? targetWidth / width : 1;
    const scaleY = height > 0 ? targetHeight / height : 1;

    return Math.min(
        scaleX == 1 ? 1 : scaleX - 0.02,
        scaleY == 1 ? 1 : scaleY - 0.02,
    );
}
export function eventPointerToLocalCoordinates(
    event: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>,
    element: HTMLElement,
): { x: number; y: number } {
    const rect = element.getBoundingClientRect();
    if ("touches" in event) {
        const touch = event.touches.item(0) ?? event.changedTouches.item(0);
        if (!touch) {
            return { x: 0, y: 0 };
        }

        return {
            x: touch.clientX - rect.left,
            y: touch.clientY - rect.top,
        };
    }

    return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
    };
}
export function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

export function stopPropagation(cb: Function, ...args: any[]): any {
    return (
        e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>,
    ) => {
        e.stopPropagation();
        cb(...args);
    };
}
export function isHTMLElement(value: RadioLabel): value is HTMLElement {
    return typeof HTMLElement !== "undefined" && value instanceof HTMLElement;
}

export function getDeepValue(obj: Record<string, any>, path: string[]): any {
    if (path.length === 0) {
        return obj;
    }

    const [key, ...rest] = path;

    if (!(key in obj)) {
        return undefined;
    }

    return getDeepValue(obj[key], rest);
}
