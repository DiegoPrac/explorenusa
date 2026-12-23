// @vitest-environment jsdom
import React from "react";
import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { blank, Summary } from "../app/Planner";
import { costs, days, distance, rank, type Place } from "../lib/travel";
const plan = {
  ...blank(),
  start: "2026-12-31",
  end: "2027-01-02",
  people: 2,
  room: 200,
  food: 50,
  ride: 100,
  extra: 10,
};
test("inclusive dates across years", () => expect(days(plan)).toBe(3));
test("room nights and meal days", () =>
  expect(costs(plan)).toMatchObject({ total: 810, each: 405 }));
test("accessible expense breakdown", () => {
  render(<Summary plan={plan} />);
  expect(screen.getByText("Lodging")).toBeTruthy();
});
test("unknown admission excluded", () =>
  expect(
    costs({ ...plan, stops: [{ id: 1, day: 1, note: "", minutes: 0, entry: null }] }).unknown,
  ).toBe(1));
test("preference and proximity", () => {
  const p = { lat: 10, lng: 20, reviews: [], category: "Water" } as unknown as Place;
  expect(distance(p, p)).toBe(0);
  expect(rank(p, "Water", p)).toBe(7);
});
