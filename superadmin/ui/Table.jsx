import Icon from "./Icon";
import { IconButton } from "./Parts";
import { num } from "../lib/text";

// A TABLE. On a phone each row becomes a small block (styles/small.css): the cells carry their column's name.
//   columns  [name, class, sort key]. Classes: n = a number; xl, far, less, mid = hidden one after the other as the room
//            gets smaller; state, end = the status and the buttons
//   rows     { key, cells: […], className }; a cell with "–" isn't shown on a phone
//   sort     { by: "name" | "-name" (the other way round), set }
export default function Table({ columns, rows, className = "", empty = "Nothing here.", sort }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <div className="scroll">
      <table className={`t ${className}`.trim()}>
        <thead>
          <tr>
            {columns.map(([name, cls, key], i) => (
              <Heading key={i} name={name} cls={cls} sortKey={key} sort={sort} />
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className={row.className}>
              {row.cells.map((cell, i) => (
                <td key={i} className={[columns[i][1], cell === "–" && "no"].filter(Boolean).join(" ") || undefined} data-l={i && columns[i][0] ? columns[i][0] : undefined}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Heading({ name, cls, sortKey, sort }) {
  if (!sortKey) return <th className={cls || undefined} scope="col">{name || <span className="sr">Actions</span>}</th>;
  const up = sort.by === sortKey;
  const down = sort.by === `-${sortKey}`;
  // the first click: names from A, numbers and days from the biggest
  const [first, second] = sortKey === "name" ? [sortKey, "-name"] : [`-${sortKey}`, sortKey];
  return (
    <th className={cls || undefined} scope="col" aria-sort={up ? "ascending" : down ? "descending" : "none"}>
      <button type="button" onClick={() => sort.set(sort.by === first ? second : first)}>
        {name}
        {(up || down) && <Icon name={up ? "up" : "down"} size={13} />}
      </button>
    </th>
  );
}

// sorts a list the way its headings say: keys = { name: (item) => what to compare }
export function inOrder(list, by, keys) {
  const of = keys[by.replace("-", "")];
  const way = by.startsWith("-") ? -1 : 1;
  return [...list].sort((a, b) => {
    const [x, y] = [of(a), of(b)];
    return (x < y ? -1 : x > y ? 1 : 0) * way;
  });
}

export const PAGE_SIZE = 25;
export const Pager = ({ page, total, onPage }) =>
  total > 0 && (
    <footer className="pager">
      <span>
        {num(page * PAGE_SIZE + 1)} to {num(Math.min(total, (page + 1) * PAGE_SIZE))} of {num(total)}
      </span>
      <IconButton icon="left" label="Page before" disabled={!page} onClick={() => onPage(page - 1)} />
      <IconButton icon="right" label="Next page" disabled={(page + 1) * PAGE_SIZE >= total} onClick={() => onPage(page + 1)} />
    </footer>
  );
