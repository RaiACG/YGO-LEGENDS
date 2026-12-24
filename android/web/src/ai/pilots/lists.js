// List helpers of the deck pilots.
export const up = (key) => ({ key, sign: 1 });
export const down = (key) => ({ key, sign: -1 });
const rank = (value) => (value == null ? -Infinity : Number(value));
// The list sorted by the first key, then the next ones where it ties.
export const orderBy = (list, ...keys) =>
  [...list].sort((a, b) => {
    for (const { key, sign } of keys) {
      const difference = rank(key(a)) - rank(key(b));
      if (difference) return sign * difference;
    }
    return 0;
  });
const same = (one) => one;
export const sum = (list, value = same) =>
  list.reduce((total, one) => total + Number(value(one)), 0);
export const largest = (list, value = same) =>
  list.length ? Math.max(...list.map(value)) : undefined;
export const smallest = (list, value = same) =>
  list.length ? Math.min(...list.map(value)) : undefined;
export function removeFrom(list, one) {
  const at = list.indexOf(one);
  if (at >= 0) list.splice(at, 1);
  return at >= 0;
}
export function removeAll(list, unwanted) {
  const kept = list.filter((one) => !unwanted(one));
  const removed = list.length - kept.length;
  list.splice(0, list.length, ...kept);
  return removed;
}
export const without = (list, others) =>
  list.filter((one) => ![...others].includes(one));
export const common = (list, others) =>
  list.filter((one) => [...others].includes(one));
export const takeWhile = (list, wanted) => {
  const end = list.findIndex((one) => !wanted(one));
  return end < 0 ? [...list] : list.slice(0, end);
};
export const sameList = (a, b) =>
  a.length === b.length && a.every((one, i) => one === b[i]);
export const range = (from, count) =>
  Array.from({ length: count }, (_, i) => from + i);
export const zip = (a, b, join = (x, y) => [x, y]) =>
  a.slice(0, b.length).map((one, i) => join(one, b[i]));
// Lists of the entries with the same key; each list also has that `key`.
export const groups = (list, key, value = same) =>
  [...Map.groupBy(list, key)].map(([name, members]) =>
    Object.assign(members.map(value), { key: name }),
  );
