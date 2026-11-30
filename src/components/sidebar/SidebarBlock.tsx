import { memo, useEffect, useRef, useMemo } from "react";
import { useBlockDefinition, usePartialStore } from "../../Store";
import { FieldsRenderer } from "./FieldsRenderer";
import { ButtonAddComponent } from "../ui/ButtonAddComponent";
import { RoundedButton } from "../ui/RoundedButton";
import ArrowIcon from "../../assets/imgs/arrow.svg?react";
import TrashIcon from "../../assets/imgs/delete.svg?react";
import useBoolean from "../../hooks/useBoolean";
import SettingsIcon from "../../assets/imgs/settings.svg?react";
import EditIcon from "../../assets/imgs/edit.svg?react";
import { Tooltip } from "../ui/Tooltip";
import { FR, translation, VisualEditor } from "../../visual-editor";
import { BlockConfig } from "./BlockConfig";
import { useToast } from "../ui/Toast";

export const SidebarBlock = memo(function SidebarBlock({
    name,
    id,
    hasInsertBefore,
    onUpdate,
}: {
    hasInsertBefore: boolean;
    name: string;
    id: string;
    onUpdate: (v: any, path: string) => void;
}) {
    const [isCollapsed, collapse, extended, toggle] = useBoolean(false);
    const { addToast } = useToast();

    const [settingsOpened, openSettings, closeSettings, toggleSettings] =
        useBoolean(false);

    const blockDefinition = useBlockDefinition(name);
    useEffect(() => {
        if (!blockDefinition) {
            console.warn(`Block "${name}" is not registered in the editor.`);
        }
    }, [blockDefinition, name]);
    const {
        removeData,
        setFocusIndex,
        focusIndex,
        getIndexById,
        restoreData,
        editorOptions,
        requiredIds,
    } = usePartialStore(
        "removeData",
        "setFocusIndex",
        "focusIndex",
        "getIndexById",
        "setFocusIndex",
        "restoreData",
        "editorOptions",
        "requiredIds",
    );
    const canDelete = !requiredIds.includes(id);
    const { allowAdd } = editorOptions;
    const ref = useRef<HTMLDivElement>(null);

    const isFocused = useMemo(
        () => focusIndex === getIndexById(id),
        [focusIndex, getIndexById, id],
    );

    useEffect(() => {
        if (!isFocused || !ref.current) {
            return;
        }

        ref.current.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    }, [isFocused]);

    useEffect(() => {
        if (isFocused && isCollapsed) {
            toggle();
        }
    }, [isFocused, isCollapsed, toggle]);

    return (
        <div
            ref={ref}
            className='relative bg-ve-light w-full flex flex-col shadow rounded-.6 gap-4 border-[1px] border-ve-dark/20 p-is-5 p-ie-2 py-2'>
            {hasInsertBefore && allowAdd && (
                <ButtonAddComponent addType='before' blockId={id} />
            )}

            <div
                onClick={() => {
                    setFocusIndex(null);
                    toggle();
                }}
                className='group w-full flex justify-start gap-2 w-full cursor-pointer flex-items-center ml-auto'>
                <h2 className='font-bold text-5 mr-auto'>
                    {blockDefinition?.label ?? name}
                </h2>
                {canDelete && (
                    <Tooltip axis='y' text={translation("deleteComponent")}>
                        <RoundedButton
                            onClick={(e) => {
                                e.stopPropagation();
                                removeData(id);
                                addToast(
                                    {
                                        title: translation("deletion"),
                                        message:
                                            translation("deletionInProgress"),
                                        actions: [
                                            {
                                                label: translation(
                                                    "cancelDeletion",
                                                ),
                                                type: "primary",
                                                onClick: () => {
                                                    restoreData();
                                                },
                                            },
                                        ],
                                    },
                                    3000,
                                );
                            }}
                            classes='p-1 delete-btn hover:bg-ve-dark/10 hover:text-ve-danger  text-5 cursor-pointer opacity-0 group-hover:opacity-100'>
                            <TrashIcon />
                        </RoundedButton>
                    </Tooltip>
                )}{" "}
                <Tooltip
                    axis='y'
                    text={
                        settingsOpened
                            ? translation("editComponent")
                            : translation("settingsComponent")
                    }>
                    <RoundedButton
                        onClick={(e) => {
                            e.stopPropagation();
                            toggleSettings();
                            extended();
                        }}
                        classes='p-1 delete-btn hover:bg-ve-dark/10   text-5 cursor-pointer'>
                        {settingsOpened ? <EditIcon /> : <SettingsIcon />}
                    </RoundedButton>
                </Tooltip>
                <RoundedButton
                    classes={`[.header:hover:not(:has(.delete-btn:hover))_&]:bg-ve-dark/10  hover:bg-ve-dark/10 p-.5 text-6 cursor-pointer transition-transform transition-200  ${isCollapsed ? "rotate--90" : "rotate-0"}`}>
                    <ArrowIcon />
                </RoundedButton>
            </div>

            {settingsOpened && !isCollapsed && (
                <BlockConfig id={id} onUpdate={onUpdate} />
            )}

            {blockDefinition ? (
                <FieldsRenderer
                    isVisible={!isCollapsed && !settingsOpened}
                    onUpdate={onUpdate}
                    dataPath={`${id}`}
                    id={id}
                    fields={blockDefinition.fields}
                />
            ) : (
                !isCollapsed &&
                !settingsOpened && (
                    <p role='alert'>
                        {VisualEditor.lang.unknownComponent ??
                            FR.unknownComponent}
                    </p>
                )
            )}

            {allowAdd && <ButtonAddComponent blockId={id} />}
        </div>
    );
});
