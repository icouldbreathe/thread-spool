import { joinClasses } from "../../utils/classNames";
import styles from "./card.module.css";

interface Props {
  url: string;
}

/**
 * A host's provider logo in the marks' own grey: the image masks a block of that
 * colour, so only its shape shows. A mask reports no failure, so a URL that
 * cannot load leaves its space empty; the URL must be reachable, and
 * cross-origin ones must allow CORS.
 */
export function ProviderLogo({ url }: Props) {
  return (
    <span
      className={joinClasses(styles.providerGlyph, styles.providerLogo)}
      // Set here rather than through a variable, so a relative URL is the page's.
      style={{ maskImage: `url(${JSON.stringify(url)})` }}
      aria-hidden="true"
    />
  );
}
