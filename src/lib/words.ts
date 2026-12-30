/** Joins items the way people say them: "a", "a and b", "a, b and c". */
export const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
