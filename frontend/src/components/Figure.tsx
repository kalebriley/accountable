import styles from "./Figure.module.css";

interface FigureProps {
  children: string | number;
  /** The usual font size in pixels. A figure that's too long for its place gets a smaller one. */
  size: number;
  /** Letter spacing, in ems. */
  spacing?: number;
  className?: string;
}

/** How wide a character of the brand's number font is, in ems, with a little to spare. */
const CHARACTER = 0.61;

/** An amount or a count that always fits on one line, however large it is. */
export function Figure({ children, size, spacing = 0, className = "" }: FigureProps) {
  const text = String(children);
  const fontSize = `min(${size}px, 100cqi / ${text.length * (CHARACTER + spacing)})`;
  return (
    <span className={`${styles.place} ${className}`}>
      <span className="mono" style={{ fontSize, letterSpacing: `${spacing}em` }}>
        {text}
      </span>
    </span>
  );
}
