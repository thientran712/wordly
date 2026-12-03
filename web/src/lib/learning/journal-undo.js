// Xoá / hoàn tác một mục sổ tay ngay trên danh sách (logic thuần).
// Xoá trên server là xoá mềm, nên "Hoàn tác" chỉ cần đặt mục lại đúng chỗ
// cũ rồi gọi POST /api/journal/restore.

export function removeEntry(entries, id) {
  const index = entries.findIndex((e) => e.id === id);
  if (index < 0) return { entries, removed: null };
  return { entries: entries.filter((e) => e.id !== id), removed: { entry: entries[index], index } };
}

export function restoreEntry(entries, removed) {
  if (!removed) return entries;
  if (entries.some((e) => e.id === removed.entry.id)) return entries;
  const at = Math.min(removed.index, entries.length);
  return [...entries.slice(0, at), removed.entry, ...entries.slice(at)];
}
