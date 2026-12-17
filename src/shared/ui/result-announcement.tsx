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
    // Input events are counted; a summary is announced for input that no announcement has answered yet.
    const inputs = useRef(0);
    const answered = useRef(0);
    const pending = useRef<{ timer: number; summary: string; input: number } | undefined>(undefined);
    const schedule = (text: string, input: number, wait: number): void => {
        if (pending.current) window.clearTimeout(pending.current.timer);
        pending.current = {
            summary: text,
            input,
            timer: window.setTimeout(() => {
                pending.current = undefined;
                answered.current = input;
                setAnnouncement(text);
            }, wait),
        };
    };
    useEffect(() => {
        const markUserInput = (): void => {
            inputs.current += 1;
            // A results update from an earlier key press waits until typing stops too.
            if (pending.current) schedule(pending.current.summary, pending.current.input, delay);
        };
        document.addEventListener("input", markUserInput, true);
        document.addEventListener("change", markUserInput, true);
        return () => {
            document.removeEventListener("input", markUserInput, true);
            document.removeEventListener("change", markUserInput, true);
        };
    }, [delay]);
    useEffect(() => {
        if (summary === undefined || inputs.current === answered.current) return;
        schedule(summary, inputs.current, delay);
        return () => {
            if (pending.current) window.clearTimeout(pending.current.timer);
            pending.current = undefined;
        };
    }, [summary, delay]);
    return <p className="sr-only" role="status" data-result-summary="">{announcement}</p>;
};
