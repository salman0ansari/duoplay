import css from "./Skeleton.module.css";
export function Skeleton() {
  return <div className={css.loading} aria-label="Loading" role="status" />;
}
