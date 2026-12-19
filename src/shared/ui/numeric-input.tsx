import { createContext, useContext, useEffect, useId, useRef, useState,
    type InputHTMLAttributes, type ReactElement } from "react";
import { createPortal } from "react-dom";
import { messagesFor } from "../../i18n/messages";
import { pageLocale } from "../../i18n/page-locale";
import { formatDisplayNumber, parseNumericInput } from "../domain/numeric";

export const NumericDraftReset = createContext<unknown>(undefined);

/** Calculation results must not replace the text of an edit in progress. */
export const useNumericDraft = (value: string | number, resetKey?: unknown) => {
    const [draft, setDraft] = useState(String(value));
    const editing = useRef(false);
    const previousReset = useRef(resetKey);
    useEffect(() => {
        if (!editing.current || previousReset.current !== resetKey) {
            setDraft(String(value));
        }
        previousReset.current = resetKey;
    }, [value, resetKey]);
    return {
        draft,
        begin: () => { editing.current = true; },
        change: (raw: string) => {
            setDraft(raw);
        },
        finish: () => { editing.current = false; },
        editing: () => editing.current,
    };
};

/**
 * Whether an error may be linked to its input as the input's description. NVDA reads out a description that changes
 * on the focused input, so together with the alert that announces the error it was spoken twice. An error that
 * appears while its input has focus, including in the input's blur handler, is linked once focus has moved on.
 */
export const useErrorDescription = (shown: boolean) => {
    const focused = useRef(false);
    const focusChanges = useRef(0);
    const [deferred, setDeferred] = useState(false);
    const [wasShown, setWasShown] = useState(shown);
    if (shown !== wasShown) {
        setWasShown(shown);
        setDeferred(shown && focused.current);
    }
    return {
        linked: shown && !deferred,
        onFocus: () => {
            focusChanges.current += 1;
            focused.current = true;
        },
        onBlur: () => {
            const blur = ++focusChanges.current;
            window.setTimeout(() => {
                if (blur !== focusChanges.current) return;
                focused.current = false;
                setDeferred(false);
            });
        },
    };
};

type NumericLimits = {
    readonly min?: string | number;
    readonly max?: string | number;
    readonly integer?: boolean;
};

const hasLimit = (limit: string | number | undefined): limit is string | number =>
    limit !== undefined && limit !== "" && Number.isFinite(Number(limit));

/** Describes the values an input accepts, in the page language. */
export const numericInputErrorMessage = ({ min, max, integer }: NumericLimits): string => {
    const locale = pageLocale();
    const messages = messagesFor(locale).numericInput;
    const format = (limit: string | number): string => formatDisplayNumber(Number(limit), 10, locale);
    const message = hasLimit(min) && hasLimit(max) ? messages.range(format(min), format(max))
        : hasLimit(min) ? messages.atLeast(format(min))
            : hasLimit(max) ? messages.atMost(format(max))
                : messages.enterNumber;
    return integer ? `${message} ${messages.wholeNumber}` : message;
};

type NumericInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "type"> & {
    readonly value: string | number;
    readonly resetKey?: unknown;
    /** For numeric-only models: incomplete edits must not become zero or NaN. */
    readonly validChangesOnly?: boolean;
    readonly integer?: boolean;
    /** Set to false when the surrounding field shows the error text itself. */
    readonly showErrorMessage?: boolean;
    readonly onInvalidChange?: (invalid: boolean) => void;
};

export const NumericInput = ({
    value, resetKey, validChangesOnly = false, integer = false, showErrorMessage = true, onInvalidChange,
    onChange, onFocus, onBlur, onKeyDown, "aria-invalid": ariaInvalid, "aria-describedby": ariaDescribedBy,
    ...props
}: NumericInputProps): ReactElement => {
    const scopeReset = useContext(NumericDraftReset);
    const draft = useNumericDraft(value, resetKey ?? scopeReset);
    const [invalid, setInvalid] = useState(false);
    const errorId = useId();
    const required = props.required ?? validChangesOnly;
    useEffect(() => { setInvalid(false); }, [resetKey, scopeReset]);
    useEffect(() => { onInvalidChange?.(invalid); }, [invalid, onInvalidChange]);
    // The page may replace the value after an error, for example with the last valid one; an error about the
    // replaced value would then describe a value that is no longer there.
    useEffect(() => {
        if (draft.editing()) return;
        const number = parseNumericInput(String(value));
        if (number === undefined || integer && !Number.isInteger(number)) return;
        if (hasLimit(props.min) && number < Number(props.min) || hasLimit(props.max) && number > Number(props.max)) {
            return;
        }
        setInvalid(false);
        // Only a new value from the page clears the error; the limits and draft are read as they are then.
    }, [value]);
    const showMessage = showErrorMessage && invalid && ariaInvalid === undefined;
    const errorDescription = useErrorDescription(showMessage);
    const describedBy = [ariaDescribedBy, errorDescription.linked ? errorId : undefined].filter(Boolean).join(" ")
        || undefined;
    const valid = (input: HTMLInputElement): boolean => {
        const number = parseNumericInput(input.value);
        // Step controls arrow increments, not the precision users may enter.
        return number !== undefined && (!integer || Number.isInteger(number))
            && !input.validity.rangeUnderflow && !input.validity.rangeOverflow;
    };
    const input = <input {...props} required={required} type="number" value={draft.draft}
        // Always explicit: without it, Chrome reports a value off the step (0.74 with step 0.1) as invalid.
        aria-invalid={ariaInvalid ?? invalid} aria-describedby={describedBy}
        onFocus={(event) => { draft.begin(); errorDescription.onFocus(); onFocus?.(event); }}
        onChange={(event) => {
            draft.change(event.currentTarget.value);
            setInvalid(false);
            if (!validChangesOnly || valid(event.currentTarget)) onChange?.(event);
        }}
        onBlur={(event) => {
            draft.finish();
            errorDescription.onBlur();
            setInvalid(event.currentTarget.value === "" && !required
                ? event.currentTarget.validity.badInput : !valid(event.currentTarget));
            onBlur?.(event);
        }}
        onKeyDown={(event) => {
            if (event.key === "Enter") {
                setInvalid(event.currentTarget.value === "" && !required
                    ? event.currentTarget.validity.badInput : !valid(event.currentTarget));
            }
            onKeyDown?.(event);
        }} />;
    if (!showMessage) return input;
    // The text reaches screen readers as the input's description. Hiding this copy keeps it out of the accessible
    // name when the input sits inside its <label>; the alert, outside any label, announces it when it appears.
    const message = numericInputErrorMessage({ min: props.min, max: props.max, integer });
    return <>
        {input}
        <small className="se-input-error" id={errorId} aria-hidden="true">{message}</small>
        {createPortal(<p className="sr-only" role="alert">{message}</p>, document.body)}
    </>;
};
