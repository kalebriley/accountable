import type { ComponentProps } from "react";
import styles from "./Button.module.css";
import { Icon, type IconName } from "./Icon";

interface ButtonProps extends ComponentProps<"button"> {
  look?: "primary" | "quiet" | "danger" | "plain";
  icon?: IconName;
}

export function Button({ look = "quiet", icon, children, ...props }: ButtonProps) {
  return (
    <button type="button" className={`${styles.button} ${styles[look]}`} {...props}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

interface IconButtonProps extends ComponentProps<"button"> {
  icon: IconName;
  /** What it does, for screen readers and as a tooltip. */
  label: string;
}

export function IconButton({ icon, label, ...props }: IconButtonProps) {
  return (
    <button type="button" className={styles.icon} aria-label={label} title={label} {...props}>
      <Icon name={icon} size={17} />
    </button>
  );
}
