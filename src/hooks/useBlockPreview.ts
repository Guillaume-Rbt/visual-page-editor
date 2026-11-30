import { useEffect, useRef, useState } from "react";
import { ComponentValue } from "../types";

export function useBlockPreview(
    data: ComponentValue,
    previewUrl: string,
    initial?: string,
) {
    const [html, setHTML] = useState(initial ?? "");

    const isFirstRender = useRef(!!initial);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const controller = new AbortController();
        const timeout = window.setTimeout(async () => {
            try {
                const response = await fetch(previewUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data),
                    signal: controller.signal,
                });
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const result = await response.text();
                if (!controller.signal.aborted) setHTML(result);
            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error(
                        `Block preview unavailable (${previewUrl}):`,
                        error,
                    );
                }
            }
        }, 200);
        return () => {
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, [data, previewUrl]);

    return html;
}
