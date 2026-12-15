import { constantTimeEqual } from "../lib/helpers/constant-time-equal.helper";

describe("constantTimeEqual", () => {
  it.each([
    ["", "", true],
    ["abc", "abc", true],
    ["abc", "abd", false],
    ["abc", "ab", false],
    ["ab", "abc", false],
    ["\u0000", "", false],
  ])("%p vs %p is %p", (a, b, expected) => {
    expect(constantTimeEqual(a, b)).toBe(expected);
  });
});
