// Lấy MỌI người dùng auth qua auth.admin.listUsers theo trang. Một lời gọi
// listUsers({ perPage: 1000 }) chỉ trả trang đầu → quá 1000 người là thiếu.
// Có giới hạn số trang để không lặp vô hạn nếu API trả trang đầy mãi.
export async function listAllAuthUsers(admin, { perPage = 1000, maxPages = 100 } = {}) {
  const all = [];
  for (let page = 1; page <= maxPages; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`listUsers trang ${page}: ${error.message}`);
    const users = data?.users ?? [];
    all.push(...users);
    if (users.length < perPage) break;
  }
  return all;
}
