import type { ButtonHTMLAttributes, ReactNode } from "react";
import Spinner from "./Spinner";
import styles from "./Button.module.css";

type Variant = "primary" | "secondary" | "ghost" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
}

export default function Button({
  variant = "primary",
  loading = false,
  icon,
  fullWidth = false,
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  const classes = [
    styles.button,
    styles[variant],
    fullWidth ? styles.fullWidth : "",
    className ?? "",
  ].join(" ");

  return (
    <button className={classes} disabled={disabled || loading} {...rest}>
      {loading ? <Spinner size={16} /> : icon}
      {children}
    </button>
  );
}