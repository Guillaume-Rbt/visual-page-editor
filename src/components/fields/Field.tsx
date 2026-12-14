import { type FieldProps } from "../../types";

export function Field({
    description,
    children,
    label,
    enabled = true,
}: FieldProps & {
    children: React.ReactNode;
}) {
    return (
        <div
            className={`w-full flex flex-col ${!enabled ? "opacity-0 pointer-events-none" : ""}`}>
            <p
                className={`font-400 text-ve-dark/60 text-4.2 [&:is(.small-labels_&)]:text-4  min-h-[1lh] ${description ? "" : "mb-1"}`}>
                {label}
            </p>
            {description && (
                <p className='text-ve-dark/70 text-3.5 font-italic mb-1'>
                    {description}
                </p>
            )}
            {children}
        </div>
    );
}
