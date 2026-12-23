import type { ComponentProps } from "react";
import styles from "./Checkbox.module.css";

interface CheckboxProps extends Omit<ComponentProps<"input">, "type" | "size"> {
  /** In pixels. */
  size: number;
}

/** A checkbox in the brand's green, which gives a small jump when it's ticked. */
export function Checkbox({ size, ...props }: CheckboxProps) {
  return <input type="checkbox" className={styles.checkbox} style={{ width: size, height: size }} {...props} />;
}
