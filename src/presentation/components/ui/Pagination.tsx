import { Button } from "./Button";
import styles from "./Pagination.module.css";

/** "Showing 1–5 of 11" + Prev, page numbers, Next. Pages are 1-based. */
export function Pagination({ page, limit, total, onPage, noun = "" }: {
  page: number;
  limit: number;
  total: number;
  onPage: (page: number) => void;
  noun?: string;
}) {
  const pageCount = Math.max(1, Math.ceil(total / limit));
  const from = total ? (page - 1) * limit + 1 : 0;
  const to = Math.min(page * limit, total);
  return (
    <nav aria-label="Pagination" className={styles.bar}>
      <span className={styles.range}>
        {total ? `Showing ${from}–${to} of ${total}` : "Showing 0 of 0"}{noun && ` ${noun}`}
      </span>
      <div className={styles.pages}>
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">Prev</Button>
        {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" className={styles.page} aria-current={n === page ? "page" : undefined}
            aria-label={`Page ${n}`} onClick={() => onPage(n)}>
            {n}
          </button>
        ))}
        <Button variant="secondary" size="sm" disabled={page >= pageCount} onClick={() => onPage(page + 1)} aria-label="Next page">Next</Button>
      </div>
    </nav>
  );
}
