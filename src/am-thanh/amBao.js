/* =============================================================================
   ÂM BÁO ĐÚNG / SAI KHI TRẢ LỜI (chép từ Riyi Nihongo, quyết định 7.53)
   =============================================================================
   Tiếng "ting" hai nốt khi đúng, một tiếng trầm ngắn khi sai. Tạo bằng Web
   Audio ngay trong trình duyệt, không tải file âm thanh nào.
   Đây KHÔNG phải phát âm tiếng Trung (phần đó nằm duy nhất ở phatAm.js).
   Nếu thẻ <html> có data-am-bao="tat" thì không phát (chưa có nút bật/tắt
   trong Cài đặt; dành cho sau này).
   ============================================================================= */

let boAm = null;

/** @param {boolean} dung */
export function phatAmBao(dung) {
  if (document.documentElement.dataset.amBao === "tat") return;
  try {
    const Lop = window.AudioContext || window.webkitAudioContext;
    if (!Lop) return;
    boAm ??= new Lop();
    if (boAm.state === "suspended") boAm.resume();
    const t = boAm.currentTime;
    // [tần số Hz, bắt đầu sau (giây), kéo dài (giây)]
    const not = dung
      ? [
          [880, 0, 0.18],
          [1320, 0.09, 0.26],
        ]
      : [[196, 0, 0.3]];
    for (const [tanSo, cho, dai] of not) {
      const dao = boAm.createOscillator();
      const to = boAm.createGain();
      dao.type = dung ? "sine" : "triangle";
      dao.frequency.value = tanSo;
      to.gain.setValueAtTime(0.0001, t + cho);
      to.gain.exponentialRampToValueAtTime(0.16, t + cho + 0.012);
      to.gain.exponentialRampToValueAtTime(0.0001, t + cho + dai);
      dao.connect(to).connect(boAm.destination);
      dao.start(t + cho);
      dao.stop(t + cho + dai + 0.02);
    }
  } catch {
    // Máy không phát được âm báo thì thôi, không ảnh hưởng việc làm bài
  }
}
