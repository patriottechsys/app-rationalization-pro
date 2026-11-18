import { createCn } from "cn/config";

// Custom type-scale utilities from globals.css. Registered as font sizes so merging
// `text-stat` with a colour such as `text-primary` keeps both instead of dropping the size.
const TYPE_SCALE = ["display-1", "display-2", "display-3", "stat-xl", "stat", "stat-sm", "title", "lede", "label"];

export const cn = createCn({
  extend: { classGroups: { "font-size": [{ text: TYPE_SCALE }] } },
});
