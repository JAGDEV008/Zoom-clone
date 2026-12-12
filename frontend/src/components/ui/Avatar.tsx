import { assetUrl } from "@/lib/api";
import styles from "./Avatar.module.css";

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

interface AvatarProps {
  name: string;
  src?: string | null; // path like /uploads/user1-abc.png
  size?: number;
}

export default function Avatar({ name, src, size = 36 }: AvatarProps) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className={styles.avatar} style={style} src={assetUrl(src)} alt={`${name}'s profile photo`} />
    );
  }
  return (
    <span className={styles.avatar} style={style} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}