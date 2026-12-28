import { Icon } from "./Icon.js";

interface Props {
  name: string;
  page: number;
  quote: string;
}

export function Citation({ name, page, quote }: Props) {
  return (
    <details className="citation">
      <summary>
        <span className="citation-top">
          <span className="citation-icon" aria-hidden="true">
            <Icon name="file" />
          </span>
          <span className="citation-name" title={name}>
            {name}
          </span>
          <span className="citation-page">p. {page}</span>
          <Icon name="chevron" className="citation-chevron" />
        </span>
        <span className="citation-quote">
          <mark>{quote}</mark>
        </span>
        <span className="citation-more" aria-hidden="true" />
      </summary>
    </details>
  );
}
