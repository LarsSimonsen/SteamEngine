import { useLayoutEffect, useRef, type ReactElement, type ReactNode, type SVGProps } from "react";
import "../styles/svg-graph.css";

/* SVG text is sized in viewBox units, so it shrinks and grows with the graph. To keep labels at
   one on-screen size, the graph publishes viewBox units per CSS pixel as --se-svg-scale, which
   svg-graph.css multiplies the label sizes by. Clamped so that on a phone the labels still fit
   the margins the graphs reserve for them. */
const minimumTextScale = 0.6;
const maximumTextScale = 1.8;

const useTextScale = (viewBoxWidth: number) => {
    const ref = useRef<SVGSVGElement>(null);
    useLayoutEffect(() => {
        const svg = ref.current;
        if (svg === null || typeof ResizeObserver === "undefined") return undefined;
        const update = (): void => {
            const renderedWidth = svg.getBoundingClientRect().width;
            if (renderedWidth <= 0) return;
            const scale = Math.min(maximumTextScale, Math.max(minimumTextScale, viewBoxWidth / renderedWidth));
            svg.style.setProperty("--se-svg-scale", scale.toFixed(3));
        };
        update();
        const observer = new ResizeObserver(update);
        observer.observe(svg);
        return () => observer.disconnect();
    }, [viewBoxWidth]);
    return ref;
};

export type SvgPoint = {
    readonly x: number;
    readonly y: number;
};

export const svgLinePath = (points: readonly SvgPoint[]): string => points
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`)
    .join(" ");

type SvgGraphProps = {
    readonly width: number;
    readonly height: number;
    readonly className?: string;
    readonly ariaLabel?: string;
    readonly ariaLabelledBy?: string;
    readonly ariaDescribedBy?: string;
    readonly children: ReactNode;
};

const classes = (base: string, className?: string): string =>
    `${base}${className === undefined ? "" : ` ${className}`}`;

export const SvgGraph = ({
    width,
    height,
    className,
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    children,
}: SvgGraphProps): ReactElement => {
    const ref = useTextScale(width);
    return <svg ref={ref} className={classes("se-svg-graph", className)}
        viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy} aria-describedby={ariaDescribedBy}>
        {children}
    </svg>;
};

export const SvgGridLine = ({ className, ...props }: SVGProps<SVGLineElement>): ReactElement =>
    <line className={classes("se-svg-graph__grid", className)} {...props} />;

export const SvgAxisLine = ({ className, ...props }: SVGProps<SVGLineElement>): ReactElement =>
    <line className={classes("se-svg-graph__axis", className)} {...props} />;

export const SvgExtrapolationBoundaries = ({
    className,
    domain,
    sourceRange,
    x,
    y1,
    y2,
}: {
    readonly className?: string;
    readonly domain: readonly [number, number];
    readonly sourceRange: readonly [number, number] | undefined;
    readonly x: (value: number) => number;
    readonly y1: number;
    readonly y2: number;
}): ReactElement | null => {
    if (!sourceRange) return null;
    const [domainMin, domainMax] = domain;
    const [sourceMin, sourceMax] = sourceRange;
    return <>
        {sourceMin > domainMin && <line className={classes("se-svg-graph__boundary", className)}
            x1={x(sourceMin)} x2={x(sourceMin)} y1={y1} y2={y2} />}
        {sourceMax < domainMax && <line className={classes("se-svg-graph__boundary", className)}
            x1={x(sourceMax)} x2={x(sourceMax)} y1={y1} y2={y2} />}
    </>;
};

export const SvgGraphLabel = ({
    className,
    axis = false,
    ...props
}: SVGProps<SVGTextElement> & { readonly axis?: boolean }): ReactElement => <text
    className={classes(axis ? "se-svg-graph__label se-svg-graph__axis-label" : "se-svg-graph__label", className)}
    {...props} />;

export const SvgCurve = ({ className, ...props }: SVGProps<SVGPathElement>): ReactElement =>
    <path className={classes("se-svg-graph__curve", className)} {...props} />;
