import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CalculatorPageHeader } from "./calculator-page-header";

afterEach(cleanup);

describe("CalculatorPageHeader", () => {
    it("renders the page heading without the legacy note", () => {
        render(<CalculatorPageHeader title="Test calculator" />);

        expect(screen.getByRole("heading", { name: "Test calculator" })).toBeInTheDocument();
        expect(screen.queryByText("You can find the old version of this calculator", { exact: false }))
            .not.toBeInTheDocument();
    });
});
