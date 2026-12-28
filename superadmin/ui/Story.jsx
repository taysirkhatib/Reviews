import { usernameOf } from "../../src/core/usernames";
import { clock, dayName, dayOf } from "../lib/days";
import { LOG_ICONS, whoDid } from "../lib/log";
import Icon from "./Icon";
import { Pair } from "./Parts";
import { ShopLink } from "./ShopLink";

// WHAT WAS DONE LAST, as a short list with a line from one to the next. `shops` when it is about all of them: each entry then
// names its shop
export default function Story({ list, shops }) {
  return (
    <ol className="story">
      {list.map((entry) => {
        const shop = shops?.find((s) => s.id === entry.shop);
        return (
          <li key={entry.id}>
            <i>
              <Icon name={LOG_ICONS[entry.type]} size={15} />
            </i>
            <div>
              <Pair first={entry.what} second={shop ? <ShopLink shop={shop} /> : usernameOf(entry.more) || whoDid(entry)} />
            </div>
            <small>
              {dayName(dayOf(entry.at))}
              <br />
              {clock(entry.at)}
            </small>
          </li>
        );
      })}
    </ol>
  );
}
