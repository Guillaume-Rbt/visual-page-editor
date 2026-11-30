import { FunctionComponent } from "react";

/**
 * A reference to a sibling data field resolved at render time.
 * Use the `ref<T>(key)` helper to create one.
 */
declare const dataRefValue: unique symbol;

export type DataRef<T> = {
    readonly __isDataRef: true;
    readonly key: string;
    readonly [dataRefValue]: T;
};

export type FieldData = Record<string, any>;

export type FieldOptionValue<Value> =
    | Value
    | Promise<Awaited<Value>>
    | DataRef<NonNullable<Value>>
    | ((data: FieldData) => Value | Promise<Awaited<Value>>);

export interface FieldProps {
    description?: string;
    label: string;
    enabled?: boolean;
}

export type ValueFieldOptions<Value> = FieldProps & {
    defaultValue?: Value;
};

export interface FieldOptions {
    label?: FieldOptionValue<string | undefined>;
    defaultValue?: any;
    enabled?: FieldOptionValue<boolean>;
    [key: string]: any;
}

export type ComponentDefinition = {
    name: string;
    label: string;
    fields: { name?: string; options: FieldOptions; group?: boolean }[];
    usableInSlot?: boolean;
    category?: string;
};

export type FieldDefinition<
    Options extends FieldOptions,
    Value = any,
    InputOptions = Options,
> = {
    name: string;
    options: InputOptions;
    render: FieldComponent<Options, Value>;
};

export type FieldsdGroupDefinition<Options extends FieldOptions, Value> = {
    group: true;
    options: Options;
    render: FieldsGroupComponent<Options, Value>;
    name: string;
};

export type FieldComponent<
    Options extends FieldOptions,
    FieldValue,
> = FunctionComponent<{
    value: FieldValue;
    onChange: (v: FieldValue) => void;
    options: Options;
}>;

export type FieldsGroupComponent<
    Options extends FieldOptions,
    FieldValue,
> = FunctionComponent<{
    value: FieldValue;
    onChange: (v: FieldValue) => void;
    options: Options;
}>;
export type Translation = Record<string, string> & {
    save: string;
    addComponent: string;
    deleteComponent: string;
    iconFor: string;
    slotAddComponent: string;
    add: string;
    selectSlotComponent: string;
    width: string;
    height: string;
    orientation: string;
    desktop: string;
    tablet: string;
    mobile: string;
    richTextHeading: string;
    richTextFontFamily: string;
    richTextFontSize: string;
    richTextFontWeight: string;
    richTextStyle: string;
    richTextDecoration: string;
    richTextLists: string;
    richTextColor: string;
    richTextBackgroundColor: string;
    richTextAlignment: string;
    richTextNoColor: string;
    richTextBold: string;
    richTextItalic: string;
    richTextUnderline: string;
    richTextStrike: string;
    richTextBulletList: string;
    richTextOrderedList: string;
    richTextAlignLeft: string;
    richTextAlignCenter: string;
    richTextAlignRight: string;
    richTextAlignJustify: string;
    richTextBoldShort: string;
    richTextItalicShort: string;
    richTextUnderlineShort: string;
    richTextStrikeShort: string;
    richTextBulletListShort: string;
    richTextOrderedListShort: string;
    richTextAlignLeftShort: string;
    richTextAlignCenterShort: string;
    richTextAlignRightShort: string;
    richTextAlignJustifyShort: string;
    default: string;
    defaultColor: string;
    defaultBackgroundColor: string;
    defaultFontFamily: string;
    defaultFontSize: string;
    defaultFontWeight: string;
    allCategory: string;
    searchComponentPlaceholder: string;
    closeEditor: string;
    noComponents: string;
    personnalCSS: string;
    editComponent: string;
    settingsComponent: string;
    otherAttributes: string;
    configAttributesName: string;
    configAttributesValue: string;
    deletion: string;
    deletionInProgress: string;
    cancelDeletion: string;
    copyToClipboard: string;
};

export type ComponentValue = {
    _name: string;
    _id: string;
    data: Record<string, any>;
    config?: { id: string; class: string; css: string };
};

export type Device = {
    name: string;
    type: "desktop" | "tablet" | "mobile";
    size: [number | string, number | string];
    orientation?: "portrait" | "landscape";
    default?: boolean;
};

export type DataAttributes = {
    [K in `data-${string}`]?: string | number | boolean;
};
