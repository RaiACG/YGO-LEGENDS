// The Omega look's main menu: every entry in view as a list, in place of the card carousel (menu-motion.js). Used by
// mobile.js, which opens an entry by its data-menu index.

// Does the current look use the list?
export const usesMenuList = () =>
  document.documentElement.dataset.duelTheme === "omega";

// The entry shown large at the top: the first of these that the menu has.
const FEATURED_ACTIONS = ["continue", "characters"];

// items: [title, art card id, frame, subtitle, action]. picture gives an item's art; text translates and escapes a label.
export const menuListMarkup = (items, { picture, text }) => {
  const featured = FEATURED_ACTIONS.find((action) =>
    items.some((item) => item[4] === action),
  );
  return `<nav class="menu-list">${items
    .map(
      (item, index) =>
        `<button class="menu-row${item[4] === featured ? " featured" : ""}" style="--row:${index}" data-menu="${index}"><img src="${picture(item)}" alt=""><span><b>${text(item[0])}</b><small>${text(item[3])}</small></span></button>`,
    )
    .join("")}</nav>`;
};
