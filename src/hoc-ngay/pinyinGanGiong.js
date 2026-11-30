/* =============================================================================
   LỰA CHỌN SAI CỦA CÂU "CHỌN PINYIN" (quyết định 18.96, mục 2)
   =============================================================================

   Thay cho docGanGiong.js của Riyi Nihongo (cách đọc kana gần giống).

   Lựa chọn sai là pinyin GẦN GIỐNG đáp án, chỉ khác ở những chỗ người Việt hay nhầm:
     - THANH ĐIỆU: cùng âm, khác thanh (hǎo → háo, hāo, hào)
     - ÂM ĐẦU dễ nhầm: zh/z, ch/c, sh/s, n/l
     - VẦN dễ nhầm: an/ang, en/eng, in/ing, ian/iang, uan/uang, và u/ü sau n, l
   Chỉ tạo ra âm tiết CÓ THẬT trong tiếng Trung (đối chiếu bảng âm tiết bên dưới, lấy từ
   danh sách âm tiết đã có ghi âm), không bịa âm tiết lạ.

   Cách bố trí 2×2 như Nihongo (quyết định 7.76): bốn lựa chọn = 2 chỗ đổi × 2. Mỗi chỗ đổi
   có mặt ở đúng 2 trong 4 lựa chọn, nên đáp án đúng không phải "cái giống các cái còn lại
   nhất", không đoán mò được:
        hǎo yǒu   (đúng)
        háo yǒu   (đổi thanh âm 1)
        hǎo yóu   (đổi thanh âm 2)
        háo yóu   (đổi cả hai)
   Từ chỉ có một âm tiết: hai chỗ đổi khác loại (ví dụ đổi thanh × đổi vần) trên cùng âm tiết.
   ============================================================================= */

import { danhDauThanh, tachThanh } from "../am-thanh/dauThanh.js";
import { ngauNhien } from "./hocNgay.js";

// Âm tiết hợp lệ (ü viết là v, như tên file âm thanh). Lấy từ public/am-thanh/am-tiet/danh-sach.json,
// bỏ các âm không dùng cho chữ thường gặp (m, n, ng, hm, hng) và hai âm gần như không có (fiao, lvan).
const AM_HOP_LE = new Set(
  (
    "a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cei cen ceng " +
    "cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan " +
    "cui cun cuo da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en eng " +
    "er fa fan fang fe fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun " +
    "guo ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin " +
    "jing jiong jiu ju juan jue jun ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai " +
    "lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lv lve ma mai man mang " +
    "mao me mei men meng mi mian miao mie min ming miu mo mou mu na nai nan nang nao ne nei nen neng ni nia nian niang " +
    "niao nie nin ning niu nong nou nu nuan nun nuo nv nve o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping " +
    "po pou pu qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun ran rang rao re ren reng ri rong rou ru rua " +
    "ruan rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai " +
    "shuan shuang shui shun shuo si song sou su suan sui sun suo ta tai tan tang tao te tei teng ti tian tiao tie ting " +
    "tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan " +
    "xue xun ya yai yan yang yao ye yi yin ying yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai " +
    "zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi zong zou zu zuan " +
    "zui zun zuo"
  ).split(" "),
);

// Âm đầu, từ dài đến ngắn để zh, ch, sh khớp trước z, c, s
const AM_DAU = ["zh", "ch", "sh", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "r", "z", "c", "s", "y", "w"];
const DOI_DAU = { z: "zh", zh: "z", c: "ch", ch: "c", s: "sh", sh: "s", n: "l", l: "n" };
const DOI_VAN = {
  an: "ang", ang: "an", en: "eng", eng: "en", in: "ing", ing: "in",
  ian: "iang", iang: "ian", uan: "uang", uang: "uan",
};
// Kiểu nhầm hay gặp hơn thì được ưu tiên chọn (vần > âm đầu > thanh điệu)
const TRONG_SO = { van: 4, dau: 3, thanh: 2 };

/** "zhang" → { dau: "zh", van: "ang" }. */
function tachDauVan(am) {
  const dau = AM_DAU.find((d) => am.startsWith(d)) ?? "";
  return { dau, van: am.slice(dau.length) };
}

/** "Lǐ" → { dau: "l", van: "i", thanh: 3, hoa: true }; âm tiết không có thật thì null. */
function phanTich(py) {
  const { am, thanh } = tachThanh(py);
  if (!AM_HOP_LE.has(am)) return null;
  return { ...tachDauVan(am), thanh, hoa: py[0] !== py[0].toLowerCase() };
}

/** Ghép lại thành pinyin có dấu thanh. */
function ghep({ dau, van, thanh, hoa }) {
  const s = danhDauThanh((dau + van).replace("v", "ü"), thanh);
  return hoa ? s[0].toUpperCase() + s.slice(1) : s;
}

const hopLe = (s) => AM_HOP_LE.has(s.dau + s.van);

/** Mọi "chỗ đổi" của cả từ: { i (vị trí âm tiết), loai, ap(âm tiết) → âm tiết mới }. */
function cacChoDoi(cacAm) {
  const ra = [];
  cacAm.forEach((s, i) => {
    if (!s) return;
    // Đổi thanh (thanh nhẹ thì thêm thanh 1–4)
    for (const t of [1, 2, 3, 4]) {
      if (t !== s.thanh) ra.push({ i, loai: "thanh", ap: (x) => ({ ...x, thanh: t }) });
    }
    // Đổi âm đầu zh/z, ch/c, sh/s, n/l
    const dauMoi = DOI_DAU[s.dau];
    if (dauMoi && hopLe({ dau: dauMoi, van: s.van })) {
      ra.push({ i, loai: "dau", ap: (x) => ({ ...x, dau: dauMoi }) });
    }
    // Đổi vần an/ang, en/eng, in/ing...
    const vanMoi = DOI_VAN[s.van];
    if (vanMoi && hopLe({ dau: s.dau, van: vanMoi })) {
      ra.push({ i, loai: "van", ap: (x) => ({ ...x, van: vanMoi }) });
    }
    // u ↔ ü sau n, l (nǚ/nǔ, lǜ/lù)
    if ((s.dau === "n" || s.dau === "l") && (s.van === "u" || s.van === "v")) {
      const vanMoi2 = s.van === "u" ? "v" : "u";
      if (hopLe({ dau: s.dau, van: vanMoi2 })) {
        ra.push({ i, loai: "van", ap: (x) => ({ ...x, van: vanMoi2 }) });
      }
    }
  });
  return ra;
}

/** Áp dụng các chỗ đổi lên từ; trả về chuỗi pinyin cách nhau bằng dấu cách, hoặc null nếu ra âm lạ. */
function apDung(goc, cacAm, cacCho) {
  const ra = [];
  for (let i = 0; i < goc.length; i += 1) {
    const cho = cacCho.filter((c) => c.i === i);
    if (!cho.length) {
      ra.push(goc[i]);
      continue;
    }
    const s = cho.reduce((x, c) => c.ap(x), cacAm[i]);
    if (!hopLe(s)) return null;
    ra.push(ghep(s));
  }
  return ra.join(" ");
}

/**
 * Tối đa 3 pinyin sai gần giống pinyin đúng của một từ.
 * @param {string[]} pinyin  các âm tiết có dấu của từ, ví dụ ["gōng", "jiāo", "chē"]
 * @param {string} hat       hạt giống: cùng hạt thì cùng kết quả
 * @returns {string[]}  các chuỗi cách nhau bằng dấu cách ("gōng jiāo chē"); [] nếu không tạo được
 */
export function pinyinGanGiong(pinyin, hat) {
  const goc = pinyin.filter(Boolean);
  if (!goc.length) return [];
  const cacAm = goc.map(phanTich);
  // Từ có âm tiết lạ (ví dụ âm erhua "diǎnr") thì chỉ đổi các âm tiết còn lại
  if (cacAm.every((s) => !s)) return [];
  const dung = goc.join(" ");
  const r = ngauNhien(`${hat}-py`);
  const cho = cacChoDoi(cacAm);

  // Bảng 2×2: hai chỗ đổi khác nhau, đủ 4 cách đọc khác nhau và đều là âm có thật
  let tot = null;
  for (let a = 0; a < cho.length; a += 1) {
    for (let b = a + 1; b < cho.length; b += 1) {
      if (cho[a].i === cho[b].i && cho[a].loai === cho[b].loai) continue;
      const mot = apDung(goc, cacAm, [cho[a]]);
      const hai = apDung(goc, cacAm, [cho[b]]);
      const ca = apDung(goc, cacAm, [cho[a], cho[b]]);
      if (!mot || !hai || !ca) continue;
      const bon = [dung, mot, hai, ca];
      if (new Set(bon).size < 4) continue;
      const diem =
        TRONG_SO[cho[a].loai] +
        TRONG_SO[cho[b].loai] +
        (cho[a].loai !== cho[b].loai ? 1 : 0) +
        (cho[a].i !== cho[b].i ? 1 : 0) +
        r() * 3;
      if (!tot || diem > tot.diem) tot = { diem, sai: bon.slice(1) };
    }
  }
  if (tot) return tot.sai;

  // Không đủ hai chỗ đổi: lấy các biến thể một chỗ, kiểu hay gặp trước
  const motCho = cho
    .map((c) => ({ s: apDung(goc, cacAm, [c]), diem: TRONG_SO[c.loai] + r() * 2 }))
    .filter((x) => x.s && x.s !== dung)
    .sort((x, y) => y.diem - x.diem)
    .map((x) => x.s);
  return [...new Set(motCho)].slice(0, 3);
}
