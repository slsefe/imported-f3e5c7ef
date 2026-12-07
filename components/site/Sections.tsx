// Shared section pieces: the approved copy renders through these in array
// order. One renderer per section kind (prose, items, steps, table, faq,
// image), so every page's sections come out in the same shapes and the same
// edges, and the owner can reorder sections in the Studio without code
// changes. Server components: no hooks, no client JS.
import type { ReactNode } from "react";
import type { PageImage, PageSection, PageTable } from "../../lib/content";

/** Markdown links inside approved copy ([label](href)) become real anchors. */
export function renderInline(text: string): ReactNode {
  const nodes: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    nodes.push(
      <a key={`l${key++}`} href={match[2]}>{match[1]}</a>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes.length === 1 ? nodes[0] : nodes;
}

function Media({ img }: { img: PageImage }) {
  return (
    <figure className="media">
      <img src={img.src} alt={img.alt} loading="lazy" />
      <figcaption>
        {img.caption}
        {img.credit ? (
          <>
            （图片来源：
            {img.sourceUrl
              ? <a href={img.sourceUrl} target="_blank" rel="noreferrer">{img.credit}</a>
              : img.credit}
            ）
          </>
        ) : null}
      </figcaption>
    </figure>
  );
}

function DataTable({ table }: { table: PageTable }) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>{table.columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i} className={row.status ? `row-${row.status}` : undefined}>
              {row.cells.map((cell, j) => (
                <td key={j}>{renderInline(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One section of approved copy, in the shape its fields call for. */
export function SectionBlock({ section, aside }: { section: PageSection; aside?: ReactNode }) {
  return (
    <section className="section" id={section.id} aria-labelledby={`sec-${section.id}-title`}>
      <h2 id={`sec-${section.id}-title`}>{section.title}</h2>
      {section.body ? <p className="section-body">{renderInline(section.body)}</p> : null}
      {section.table ? <DataTable table={section.table} /> : null}
      {section.steps ? (
        aside ? (
          <div className="steps-split">
            <ol className="steps-list">
              {section.steps.map((step) => (
                <li key={step.title}>
                  <strong>{step.title}</strong>
                  <span className="step-body">{renderInline(step.body)}</span>
                </li>
              ))}
            </ol>
            {aside}
          </div>
        ) : (
          <ol className="steps-list">
            {section.steps.map((step) => (
              <li key={step.title}>
                <strong>{step.title}</strong>
                <span className="step-body">{renderInline(step.body)}</span>
              </li>
            ))}
          </ol>
        )
      ) : null}
      {section.items ? (
        <div className="items-grid">
          {section.items.map((item) => {
            const it = item as { title?: string; label?: string; body?: string };
            const title = it.title ?? it.label ?? "";
            return (
              <article className="item" key={title}>
                <h3 className="item-title">
                  <span className="item-mark" aria-hidden="true" />
                  {title}
                </h3>
                <p className="item-body">{renderInline(it.body ?? "")}</p>
              </article>
            );
          })}
        </div>
      ) : null}
      {section.image ? <Media img={section.image} /> : null}
    </section>
  );
}

/** The FAQ of one page: a definition list, one item per question. */
export function FaqList({ items, titleId }: { items: { question: string; answer: string }[]; titleId: string }) {
  return (
    <dl className="faq-list" id={titleId}>
      {items.map((entry) => (
        <div className="faq-item" key={entry.question}>
          <dt>{entry.question}</dt>
          <dd>{renderInline(entry.answer)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The page's last-updated line: muted, with a machine-readable <time>. */
export function PageUpdated({ date }: { date: string }) {
  return (
    <p className="page-updated">
      最后更新：<time dateTime={date}>{date}</time>
    </p>
  );
}

/** A band of the site's own credited pictures under one label. */
export function GalleryBand({ images, label }: { images: PageImage[]; label: string }) {
  if (images.length === 0) return null;
  return (
    <section className="section" aria-label={label}>
      <h2>{label}</h2>
      <div className="gallery-grid">
        {images.map((img) => <Media key={img.src} img={img} />)}
      </div>
    </section>
  );
}

/** The body of a legal page: its sections in order, then the way back in. */
export function LegalDoc({ sections, backLabel, backHref }: { sections: PageSection[]; backLabel: string; backHref: string }) {
  return (
    <>
      <article className="legal-body">
        {sections.map((s) => (
          <section className="legal-section" id={s.id} key={s.id}>
            <h2>{s.title}</h2>
            {s.body ? <p>{renderInline(s.body)}</p> : null}
            {s.items ? (
              <ul className="legal-items">
                {s.items.map((item) => {
                  const it = item as { title?: string; label?: string; body?: string };
                  const title = it.title ?? it.label ?? "";
                  return (
                    <li key={title}>
                      <strong>{title}</strong>
                      {renderInline("：" + (it.body ?? ""))}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </section>
        ))}
      </article>
      <p className="doc-cta">
        <a href={backHref}>{backLabel}</a>
      </p>
    </>
  );
}
