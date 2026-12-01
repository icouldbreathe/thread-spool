import { useEffect, useState, type ReactNode } from "react";
import { joinClasses } from "../../utils/classNames";
import styles from "./card.module.css";

interface Props {
  url: string;
  /** Drawn instead of a logo that cannot load. */
  fallback: ReactNode;
}

/**
 * A host's provider logo in the marks' own grey: the image masks a block of that
 * colour, so only its shape shows.
 */
export function ProviderLogo({ url, fallback }: Props) {
  const [failed, setFailed] = useState<string | null>(null);

  // A mask reports no failure, so the image is also asked for the way a mask asks,
  // with CORS, to hear of one.
  useEffect(() => {
    const probe = new Image();
    probe.crossOrigin = "anonymous";
    probe.onerror = () => setFailed(url);
    probe.src = url;
    return () => {
      probe.onerror = null;
    };
  }, [url]);

  if (failed === url) return fallback;

  return (
    <span
      className={joinClasses(styles.providerGlyph, styles.providerLogo)}
      // Set here rather than through a variable, so a relative URL is the page's.
      style={{ maskImage: `url(${JSON.stringify(url)})` }}
      aria-hidden="true"
    />
  );
}
