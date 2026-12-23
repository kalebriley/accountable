import { expect, test } from "vitest";
import { checkProbability, checkValue, parseDollars, parsePercent } from "./checks";

test.each([
  ["18000", 18000],
  ["18,000", 18000],
  ["$1,250,000", 1250000],
  [" $ 900 ", 900],
  ["0", 0],
])("%j is %d dollars", (text, dollars) => {
  expect(parseDollars(text)).toBe(dollars);
  expect(checkValue(text)).toBeUndefined();
});

test.each(["", "12,50", "1,2345", ",500", "5,", "1 2", "$1$2", "1.5", "-5", "18k", "50%"])(
  "%j isn't an amount in whole dollars",
  (text) => {
    expect(parseDollars(text)).toBeUndefined();
    expect(checkValue(text)).toMatch(/whole dollars/);
  },
);

test.each([
  ["50", 50],
  ["50%", 50],
  [" 100 % ", 100],
])("%j is %d percent", (text, percent) => {
  expect(parsePercent(text)).toBe(percent);
  expect(checkProbability(text)).toBeUndefined();
});

test.each(["", "5,5%", "5%5", "%5", "5 5", "$50", "5.5%", "101"])("%j isn't a probability", (text) => {
  expect(checkProbability(text)).toMatch(/from 0 to 100/);
});
