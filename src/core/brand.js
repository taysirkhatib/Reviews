// THE SHOP'S BRAND as the site uses it: its brand.js (tenants/<shop>/), with the shop's address name and its name from super
// admin where brand.js leaves them empty (the _template look of a shop without its own folder). A look saved in super admin
// changes the name, small line, logo and tab (core/siteLook.js).
import { BRAND as FILE } from "@shop/brand";
import { LOOK } from "@shop/look";
import { SHOP } from "./shop";

export const BRAND = {
  ...FILE,
  logo: FILE.logo || LOOK.logo,
  word: FILE.name, // the name as the pages write it ("" = the shop's name in super admin)
  nameFont: "", // the web font of the name, when the look chose another one than the folder
  theme: "dark", // the dashboard's theme until someone picks one
  get id() {
    return FILE.id || SHOP.slug;
  },
  get name() {
    return this.word || SHOP.name;
  },
};
