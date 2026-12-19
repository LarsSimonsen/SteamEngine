import type { ReactElement, ReactNode } from "react";

export type CalculatorPageHeaderProps = {
    readonly title: string;
    readonly description?: ReactNode;
    readonly eyebrow?: string;
    readonly actions?: ReactNode;
    readonly className?: string;
    readonly copyClassName?: string;
    readonly actionsClassName?: string;
};

export const CalculatorPageHeader = ({
    title,
    description,
    eyebrow,
    actions,
    className,
    copyClassName,
    actionsClassName,
}: CalculatorPageHeaderProps): ReactElement =>
    <header className={`se-page-header${className === undefined ? "" : ` ${className}`}`}>
        <div className={copyClassName}>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h1>{title}</h1>
            {description && <p>{description}</p>}
        </div>
        {actions && <div className={`se-page-header__actions${actionsClassName === undefined
            ? ""
            : ` ${actionsClassName}`}`}>{actions}</div>}
    </header>;
