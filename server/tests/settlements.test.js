
import test from "node:test";
import assert from "node:assert/strict";
import { calculateSettlements } from "../utils/settlements.js";

test("calculates settlements for the standard expense example", () => {
  const members = ["Aman", "Riya", "Karan"];

  const expenses = [
    { amount: 900, paidBy: "Aman" },
    { amount: 300, paidBy: "Riya" },
  ];

  const result = calculateSettlements(members, expenses);

  assert.deepEqual(result, [
    { from: "Riya", to: "Aman", amount: 100 },
    { from: "Karan", to: "Aman", amount: 400 },
  ]);
});

test("returns an empty array when everyone has paid equally", () => {
  const members = ["Aman", "Riya", "Karan"];

  const expenses = [
    { amount: 100, paidBy: "Aman" },
    { amount: 100, paidBy: "Riya" },
    { amount: 100, paidBy: "Karan" },
  ];

  assert.deepEqual(calculateSettlements(members, expenses), []);
});

test("handles amounts that cannot be divided equally into whole paise", () => {
  const members = ["Aman", "Riya", "Karan"];
  const expenses = [{ amount: 10, paidBy: "Aman" }];

  const result = calculateSettlements(members, expenses);

  assert.deepEqual(result, [
    { from: "Riya", to: "Aman", amount: 3.33 },
    { from: "Karan", to: "Aman", amount: 3.33 },
  ]);
});

test("rejects expenses paid by someone outside the group", () => {
  const members = ["Aman", "Riya"];
  const expenses = [{ amount: 500, paidBy: "Karan" }];

  assert.throws(
    () => calculateSettlements(members, expenses),
    /Unknown group member/
  );
});
