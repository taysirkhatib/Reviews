import { shopHref } from "../lib/route";
import { isOpen } from "../lib/shops";

// a shop's name, which opens it where it has pages to manage
export const ShopLink = ({ shop, section }) => (!shop ? "–" : isOpen(shop) ? <a href={shopHref(shop, section)}>{shop.name}</a> : shop.name);
