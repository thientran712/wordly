// /dev/design chỉ chạy ở `next dev` (plan Phase 1 Task 6). Production và test → 404.
export const devOnlyGuard = (env) => env?.NODE_ENV === "development";
