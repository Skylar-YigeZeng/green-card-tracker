/* EB-1 Dates for Filing (Table B), All Chargeability Areas Except Those Listed.
   Months not listed in `limited` are Current. Series runs October 2015–December 2026.
   Source: U.S. Department of State Visa Bulletin. */
const EB1_TABLE_B = {
  start: [2015, 10],
  end: [2026, 12],
  currentSince: [2019, 12],
  limited: [
    { from: [2018, 10], to: [2019, 4], date: [2018, 6, 1] },
    { from: [2019, 5], to: [2019, 9], date: [2018, 9, 1] },
    { from: [2019, 10], to: [2019, 11], date: [2019, 7, 1] }
  ]
};
if (typeof window !== "undefined") window.EB1_TABLE_B = EB1_TABLE_B;
if (typeof module !== "undefined") module.exports = EB1_TABLE_B;
