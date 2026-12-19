import Icon from "../../../../ui/Icon";

// PAGE TABS under a list: ‹ 1 2 3 … 9 › (the current page, its neighbours, the first and the last).
// page: 0-based; pages: how many; onPage(n).
export function pageNumbers(page, pages) {
  const wanted = new Set(
    [0, pages - 1, page - 1, page, page + 1].filter((n) => n >= 0 && n < pages),
  );
  const list = [...wanted].sort((a, b) => a - b);
  const out = [];
  list.forEach((n, i) => {
    if (i > 0 && n - list[i - 1] > 1) out.push(`gap${n}`);
    out.push(n);
  });
  return out;
}

export default function Pager({ page, pages, onPage, label = "Pages" }) {
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label={label}>
      <button
        type="button"
        className="pager-btn"
        onClick={() => onPage(page - 1)}
        disabled={page === 0}
        aria-label="Previous page"
      >
        <Icon name="chevronLeft" size={15} />
      </button>
      {pageNumbers(page, pages).map((n) =>
        typeof n === "string" ? (
          <span key={n} className="pager-gap" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={n}
            type="button"
            className="pager-btn"
            aria-current={n === page ? "page" : undefined}
            aria-label={`Page ${n + 1}`}
            onClick={() => onPage(n)}
          >
            {n + 1}
          </button>
        ),
      )}
      <button
        type="button"
        className="pager-btn"
        onClick={() => onPage(page + 1)}
        disabled={page === pages - 1}
        aria-label="Next page"
      >
        <Icon name="chevronRight" size={15} />
      </button>
    </nav>
  );
}
