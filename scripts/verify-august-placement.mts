import fs from "node:fs";
import {
  asTransactionPoints,
  parsePortfolioCsv,
} from "../client/src/lib/portfolio.ts";
import { timelineMonthFromDate } from "../client/src/lib/timelineMonth.ts";

const csv = fs.readFileSync(
  new URL("../client/public/data/portfolio.csv", import.meta.url),
  "utf8"
);
const points = asTransactionPoints(parsePortfolioCsv(csv).records);
const dated = points.filter(point => point.oldestDate);
const firstMonth = Math.min(
  ...dated.map(point => timelineMonthFromDate(point.oldestDate)!)
);
const lastMonth = Math.max(
  ...dated.map(point => timelineMonthFromDate(point.oldestDate)!)
);
const rows = points
  .filter(
    point =>
      point.company === "Vikram Solar" ||
      point.company === "Bikaji Foods International"
  )
  .map(point => ({
    company: point.company,
    date: point.oldestDate,
    monthIndex: timelineMonthFromDate(point.oldestDate)! - firstMonth,
    finalMonthIndex: lastMonth - firstMonth,
  }));

console.log(JSON.stringify({ firstMonth, lastMonth, rows }, null, 2));
