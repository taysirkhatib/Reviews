// THE SHOP'S BRAND as the site uses it: its brand.js (tenants/<shop>/), with the shop's address name and its
// name from super admin where brand.js leaves them empty (the _template look of a shop without its own folder).
import { BRAND as FILE } from "@shop/brand";
import { SHOP } from "./shop";

export const BRAND = {
  ...FILE,
  get id() {
    return FILE.id || SHOP.slug;
  },
  get name() {
    return FILE.name || SHOP.name;
  },
};
