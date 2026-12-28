// Nội dung trang lỗi (app/error.js, app/global-error.js, app/not-found.js).
// Không bao giờ hiện message gốc của lỗi: production Next đã ẩn message của
// Server Component, còn lỗi client có thể chứa chi tiết kỹ thuật tiếng Anh.

const GENERIC = {
  title: "Đã có lỗi xảy ra",
  body: "Trang này gặp sự cố ngoài ý muốn. Bạn thử lại nhé — nếu vẫn lỗi, hãy tải lại trang hoặc quay về trang chủ.",
};

function isChunkError(error) {
  if (!error || typeof error !== "object") return false;
  return error.name === "ChunkLoadError" || /Loading (CSS )?chunk [\w-]+ failed/i.test(String(error.message || ""));
}

/**
 * @param {unknown} error giá trị bị ném (có thể không phải Error)
 * @param {{ online?: boolean }} env navigator.onLine lúc hiển thị
 * @returns {{ title: string, body: string, code: string|null, reload: boolean }}
 */
export function errorPageCopy(error, { online } = {}) {
  const digest = error && typeof error === "object" && typeof error.digest === "string" ? error.digest : null;
  if (online === false) {
    return {
      title: "Không có kết nối mạng",
      body: "Kiểm tra Wi-Fi hoặc dữ liệu di động rồi thử lại.",
      code: null,
      reload: false,
    };
  }
  if (isChunkError(error)) {
    return {
      title: "Wordly vừa được cập nhật",
      body: "Tải lại trang để dùng phiên bản mới nhất.",
      code: null,
      reload: true,
    };
  }
  return { ...GENERIC, code: digest, reload: false };
}

export const NOT_FOUND_COPY = {
  title: "Không tìm thấy trang",
  body: "Đường dẫn có thể đã thay đổi hoặc không còn tồn tại.",
};
