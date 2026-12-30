import fs from "node:fs";
import {
  asTransactionPoints,
  parsePortfolioCsv,
} from "../client/src/lib/portfolio.ts";

const csv = fs.readFileSync(
  new URL("../client/public/data/portfolio.csv", import.meta.url),
  "utf8"
);
const points = asTransactionPoints(parsePortfolioCsv(csv).records);
const serial = (date: string) => {
  const parsed = new Date(date);
  return parsed.getFullYear() * 12 + parsed.getMonth();
};
const dated = points.filter(point => point.oldestDate);
const firstMonth = Math.min(...dated.map(point => serial(point.oldestDate!)));
const lastMonth = Math.max(...dated.map(point => serial(point.oldestDate!)));
const rows = points
  .filter(
    point =>
      point.company === "Vikram Solar" ||
      point.company === "Bikaji Foods International"
  )
  .map(point => ({
    company: point.company,
    date: point.oldestDate,
    monthIndex: serial(point.oldestDate!) - firstMonth,
    finalMonthIndex: lastMonth - firstMonth,
  }));

console.log(JSON.stringify({ firstMonth, lastMonth, rows }, null, 2));
