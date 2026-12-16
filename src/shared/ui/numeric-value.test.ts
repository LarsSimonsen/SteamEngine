import { describe, expect, it } from "vitest";
import { isNumericDisplayValue } from "./numeric-value";

describe("isNumericDisplayValue", () => {
    it.each(["1.45", "14–15", "18 × 65", "3000 mAh", "36 A", "0.3–3.3", "7100", "20 W"])(
        "treats %s as a number", (value) => expect(isNumericDisplayValue(value)).toBe(true));
    it.each(["Unknown", "Full resistance curve", "Cylindrical (18650)", "1S1P", "—", "", "Lithium-ion"])(
        "treats %s as text", (value) => expect(isNumericDisplayValue(value)).toBe(false));
    it("ignores non-string values", () => expect(isNumericDisplayValue(42)).toBe(false));
});
