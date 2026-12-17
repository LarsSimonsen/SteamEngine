import { useEffect, useRef, useState, type ReactElement } from "react";

/** How long results must stay unchanged before they are announced; typing restarts the wait. */
export const resultAnnouncementDelay = 1000;

/** Joins result phrases with the page language's list separators, without a final "and". */
export const resultSummary = (locale: string, parts: readonly string[]): string =>
    new Intl.ListFormat(locale, { type: "unit", style: "short" }).format(parts);

/**
 * Announces a one-sentence result summary to screen readers once the results settle after the user changes an
 * input. Summaries that change without user input, such as the first calculation on page load, stay silent.
 */
export const ResultAnnouncement = ({
    summary,
    delay = resultAnnouncementDelay,
}: {
    readonly summary?: string;
    readonly delay?: number;
}): ReactElement => {
    const [announcement, setAnnouncement] = useState("");
    const userChangedInput = useRef(false);
    const pending = useRef<{ timer: number; summary: string } | undefined>(undefined);
    const schedule = (text: string, wait: number): void => {
        if (pending.current) window.clearTimeout(pending.current.timer);
        pending.current = {
            summary: text,
            timer: window.setTimeout(() => {
                pending.current = undefined;
                userChangedInput.current = false;
                setAnnouncement(text);
            }, wait),
        };
    };
    useEffect(() => {
        const markUserInput = (): void => {
            userChangedInput.current = true;
            // A results update from an earlier key press waits until typing stops too.
            if (pending.current) schedule(pending.current.summary, delay);
        };
        document.addEventListener("input", markUserInput, true);
        document.addEventListener("change", markUserInput, true);
        return () => {
            document.removeEventListener("input", markUserInput, true);
            document.removeEventListener("change", markUserInput, true);
        };
    }, [delay]);
    useEffect(() => {
        if (summary === undefined || !userChangedInput.current) return;
        schedule(summary, delay);
        return () => {
            if (pending.current) window.clearTimeout(pending.current.timer);
            pending.current = undefined;
        };
    }, [summary, delay]);
    return <p className="sr-only" role="status" data-result-summary="">{announcement}</p>;
};
