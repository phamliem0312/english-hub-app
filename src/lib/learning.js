// Logic học thuần (không React/DOM) — test bằng `npm test`.
import { WEEKS, PHASE_TESTS } from "./content.js";
export { WEEKS, PHASE_TESTS };

// ─── Ngày tháng ─────────────────────────────────────────────────────────────
// Ngày theo giờ máy (không dùng toISOString vì đó là giờ UTC: 0h–7h sáng ở VN sẽ bị tính là hôm qua).
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
export const todayStr = () => addDays(0);
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

// Ngày học thứ mấy kể từ ngày bắt đầu (ngày bắt đầu = ngày 1). Math.round để không lệch khi đổi giờ mùa hè.
export const dayNumber = (start, today = todayStr()) => Math.max(1, Math.round((parse(today) - parse(start)) / 864e5) + 1);
export const dateOfDay = (start, n) => { const d = parse(start); d.setDate(d.getDate() + n - 1); return ymd(d); };
export const weekOf = (day) => Math.min(12, Math.ceil(day / 7));
export const TOTAL_DAYS = 84;
export const isSunday = (date = todayStr()) => parse(date).getDay() === 0;

// ─── Spaced repetition (ôn cụm từ) ──────────────────────────────────────────
export const GAPS = [1, 3, 7, 14, 30];
export const RECHECK_DAYS = 90; // cụm đã thành thạo vẫn được kiểm tra lại định kỳ
export const nextRev = (c) => addDays(GAPS[Math.min(c, GAPS.length - 1)]);
export const isDue = (w) => w.nextReview <= todayStr();

// Đã nhớ → lên một bậc; Chưa nhớ → về bậc đầu (ôn lại ngày mai).
export function grade(w, ok) {
  const c = ok ? w.reviewCount + 1 : 0;
  const mastered = c >= GAPS.length;
  return { ...w, reviewCount: c, mastered, nextReview: mastered ? addDays(RECHECK_DAYS) : nextRev(c) };
}

// ─── Chấm shadowing ─────────────────────────────────────────────────────────
const tokens = (s) => s.toLowerCase().replace(/['’]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// So khớp theo thứ tự (LCS). Điểm = số từ của bài gốc đọc đúng / tổng số từ bài gốc.
export function scoreReading(original, spoken) {
  const a = tokens(original), b = tokens(spoken);
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const okA = a.map(() => false), okB = b.map(() => false);
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { okA[i] = okB[j] = true; i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  return {
    spoken: b.map((w, j) => ({ w, ok: okB[j] })),
    missed: [...new Set(a.filter((_, i) => !okA[i]))],
    correct: L[0][0],
    total: a.length,
    pct: a.length ? Math.round((L[0][0] / a.length) * 100) : 0,
  };
}

// ─── Tài liệu ───────────────────────────────────────────────────────────────
export const LINKS = {
  levelTest: 'https://learnenglish.britishcouncil.org/online-english-level-test',
  voa: 'https://learningenglish.voanews.com/p/5644.html',
  bcListening: 'https://learnenglish.britishcouncil.org/skills/listening',
  bcSpeaking: 'https://learnenglish.britishcouncil.org/skills/speaking',
  bbc: 'https://www.bbc.co.uk/learningenglish/',
  bbc6min: 'https://www.bbc.co.uk/learningenglish/english/features/6-minute-english',
  bbcWork: 'https://www.bbc.co.uk/learningenglish/english/features/english-at-work',
  elllo: 'https://www.elllo.org/',
};

export const RESOURCES = [
  { group: 'Luyện nghe cơ bản', name: 'VOA Learning English', when: 'Ưu tiên tuần 1–4', url: LINKS.voa,
    points: ["Khoá Let's Learn English Level 1 (52 bài theo tuần, cho người mới bắt đầu)", 'Video hội thoại đời sống', 'Có bài học, từ vựng và bài luyện tập'] },
  { group: 'Luyện nghe cơ bản', name: 'British Council – Listening', when: 'Ưu tiên tuần 1–8', url: LINKS.bcListening,
    points: ['Listening A1, A2, B1', 'Hội thoại giao tiếp và tình huống công việc', 'Có bài tập kiểm tra nghe hiểu'] },
  { group: 'Luyện nói và phản xạ', name: 'British Council – Speaking', when: 'Tuần 5–12', url: LINKS.bcSpeaking,
    points: ['Luyện hội thoại theo từng cấp độ', 'Học cách đặt câu hỏi, trả lời và đưa ra ý kiến', 'Phù hợp để luyện phản xạ giao tiếp'] },
  { group: 'Luyện nói và phản xạ', name: 'BBC Learning English', when: 'Thêm khi nghe đã tốt hơn', url: LINKS.bbc,
    points: ['Real Easy English: làm quen hội thoại tự nhiên', '6 Minute English: luyện nghe, mở rộng từ vựng', 'English at Work: hội thoại công sở'] },
  { group: 'Nghe nhiều giọng', name: 'ELLLO', when: 'Tuần 9–12', url: LINKS.elllo,
    points: ['Hội thoại thật của người nói từ nhiều nước (Ấn Độ, Singapore, Nhật, châu Âu…)', 'Có transcript và câu hỏi nghe hiểu', 'Chuẩn bị cho cuộc họp với đồng nghiệp, đối tác không phải người bản ngữ'] },
];

// ─── Lộ trình 12 tuần ───────────────────────────────────────────────────────
export const PHASES = [
  { n: 1, weeks: [1, 4], name: 'Nền tảng', level: 'A1–A2', goals: ['Nghe hiểu hội thoại ngắn, tốc độ chậm đến vừa', 'Làm quen với phát âm và ngữ điệu', 'Giới thiệu bản thân, công việc, sở thích', 'Nói được những câu giao tiếp đơn giản'] },
  { n: 2, weeks: [5, 8], name: 'Phản xạ', level: 'A2–B1', goals: ['Nghe hiểu các cuộc hội thoại thông thường', 'Nói về công việc, kinh nghiệm và quan điểm cá nhân', 'Biết đặt câu hỏi và phản hồi tự nhiên', 'Duy trì hội thoại khoảng 5 phút về chủ đề quen thuộc'] },
  { n: 3, weeks: [9, 12], name: 'Ứng dụng', level: 'Hướng đến B1', goals: ['Nghe hiểu nội dung chính trong cuộc họp quen thuộc', 'Trình bày tiến độ công việc', 'Trao đổi với khách hàng và đối tác', 'Giải thích vấn đề kỹ thuật bằng tiếng Anh đơn giản'] },
];
export const phaseOf = (week) => PHASES.find((p) => week >= p.weeks[0] && week <= p.weeks[1]);

// ─── Kiểm tra ───────────────────────────────────────────────────────────────
export const PASS = 70; // % để coi là đạt
export const PART_NAMES = { dict: 'Nghe – chép', reflex: 'Phản xạ', listening: 'Nghe hiểu', shadowing: 'Shadowing', speaking: 'Nói 2 phút', recall: 'Nhớ cụm từ' };

// Chọn k phần tử xoay vòng theo seed: mỗi ngày một bộ khác, ổn định khi làm lại trong ngày.
export const pick = (arr, k, seed) => Array.from({ length: Math.min(k, arr.length) }, (_, i) => arr[(seed + i) % arr.length]);

// Kiểm tra cuối ngày: 2 câu chép của tuần + 1 câu ôn tuần cũ (tuần 1: 3 câu của tuần) và 2 câu hỏi phản xạ.
// Mỗi ngày dịch 2 câu để cả tuần ít lặp lại, tránh thành bài kiểm tra trí nhớ.
export function quizFor(day) {
  const week = weekOf(day), w = WEEKS[week - 1], seed = (day - 1) * 2;
  const lines = week === 1 ? pick(w.lines, 3, seed)
    : [...pick(w.lines, 2, seed), ...pick(WEEKS[day % (week - 1)].lines, 1, day)];
  return { lines, qs: pick(w.qs, 2, seed) };
}

export const mcqScore = (questions, answers) =>
  questions.length ? Math.round((questions.filter((q, i) => answers[i] === q.answer).length / questions.length) * 100) : 0;

// Điểm tổng = trung bình các phần có điểm. Phần người học bỏ qua phải truyền 0;
// chỉ phần không chấm được (AI lỗi) mới là null và không tính.
export function totalScore(parts) {
  const v = Object.values(parts).filter((x) => typeof x === 'number');
  return v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length) : null;
}
export const weakParts = (parts) => Object.keys(parts).filter((k) => typeof parts[k] === 'number' && parts[k] < PASS);

// Kiểm tra JSON bài nghe do AI tạo; sai dạng thì dùng bài dự phòng.
export function validListening(x) {
  return !!x && Array.isArray(x.lines) && x.lines.length >= 4 && x.lines.every((l) => typeof l?.text === 'string')
    && Array.isArray(x.questions) && x.questions.length >= 3
    && x.questions.every((q) => typeof q?.q === 'string' && Array.isArray(q.options) && q.options.length >= 2
      && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
}

// ─── Lịch 1 giờ mỗi ngày ────────────────────────────────────────────────────
// Nguồn nghe theo giai đoạn: VOA → British Council → BBC (không học cả 4 nguồn cùng lúc).
function listeningFor(day, week) {
  if (week <= 4) return { title: `VOA Let's Learn English – Lesson ${day}`, url: LINKS.voa };
  if (week <= 8) return { title: `British Council Listening ${week <= 6 ? 'A2' : 'B1'}`, url: LINKS.bcListening };
  return week <= 10 ? { title: 'BBC 6 Minute English', url: LINKS.bbc6min } : { title: 'BBC English at Work', url: LINKS.bbcWork };
}

// 5 khối cố định mỗi ngày; ngày 1 có nội dung riêng (Getting Started).
export function tasksFor(day) {
  const week = weekOf(day);
  if (day === 1) return [
    { id: 'test',   min: 10, kind: 'Kiểm tra',   title: 'Làm bài kiểm tra trình độ tiếng Anh', desc: 'Xác định nên bắt đầu ở A1 hay A2, rồi ghi trình độ vào hồ sơ ở trang Lộ trình để AI nói đúng mức.', url: LINKS.levelTest },
    { id: 'listen', min: 20, kind: 'Listening',  title: 'Học bài VOA – Lesson 1: Welcome!', desc: 'Nghe và tìm hiểu nội dung hội thoại theo 4 bước.', url: LINKS.voa },
    { id: 'shadow', min: 15, kind: 'Shadowing',  title: 'Luyện Shadowing', desc: 'Nghe và nhại lại 5–10 câu trong bài học.', url: LINKS.voa },
    { id: 'speak',  min: 10, kind: 'Speaking',   title: 'Tự giới thiệu bản thân', desc: 'Nói tiếng Anh và ghi âm trong 1 phút.', page: 'speak' },
    { id: 'vocab',  min: 5,  kind: 'Vocabulary', title: 'Ôn từ và cụm từ', desc: 'Ôn lại những cụm từ vừa học, lưu vào kho cụm từ.', page: 'phrases' },
  ];
  const l = listeningFor(day, week), W = WEEKS[week - 1];
  // Tuần 5–12 nguồn nghe là trang tổng: gợi ý chọn bài theo chủ đề tuần cho đỡ mất thời gian tìm.
  const pickHint = week > 4 ? ` Chọn bài gần chủ đề "${W.topic}".` : '';
  const accents = week >= 9 ? ' Còn thời gian thì nghe thêm 1 bài ELLLO giọng không bản ngữ.' : '';
  return [
    { id: 'pron',   min: 10, kind: 'Phát âm',    title: `Phát âm: ${W.pron.focus}`, desc: W.pron.tip, page: 'speak', params: { sample: 'pron' } },
    { id: 'listen', min: 20, kind: 'Listening',  title: l.title, desc: `Một đoạn 2–3 phút, nghe theo 4 bước (bên dưới).${pickHint}${accents}`, url: l.url },
    { id: 'shadow', min: 15, kind: 'Shadowing',  title: 'Nghe và nói nhại theo nhân vật', desc: 'Dùng lại đoạn vừa nghe: dừng sau từng câu và nhại theo.', url: l.url },
    { id: 'speak',  min: 10, kind: 'Speaking',   title: `Tự nói: ${W.topic}`, desc: W.prompt, page: 'speak' },
    { id: 'vocab',  min: 5,  kind: 'Vocabulary', title: 'Ôn lại 5–10 cụm từ', desc: 'Ôn các cụm từ đến hạn; thêm cụm gợi ý của tuần nếu kho còn ít.', page: 'phrases' },
  ];
}

export const LISTEN_STEPS = [
  'Nghe lần 1 không nhìn phụ đề: cố gắng hiểu nội dung chính.',
  'Nghe lần 2 có phụ đề: tìm những từ và câu chưa nghe được.',
  'Nghe lần 3: dừng sau từng câu và nói nhại theo.',
  'Tắt phụ đề, tự kể lại nội dung bằng tiếng Anh.',
];

// Một ngày coi là xong khi đánh dấu đủ 5 khối.
export const dayDone = (checks, date) => (checks[date] || []).filter(Boolean).length >= 5;

// ─── Đoạn mẫu để nghe / shadowing / luyện nói ───────────────────────────────
export const SAMPLES = [
  { id: 'intro', title: 'Bài mẫu: Introduce yourself', text: "Hello, my name is Thanh. I'm a software developer working in the banking industry.\nI mainly work with Java, PHP, and Node.js. My responsibilities include developing backend systems, integrating APIs, and maintaining business applications.\nI want to improve my English communication skills because I often work with international partners and technical documents.\nMy goal is to speak English confidently in meetings and everyday conversations." },
  { id: 'progress', title: 'Tình huống 1 – Báo cáo tiến độ', text: "I have completed the assigned task.\nI'm currently working on the API integration.\nI expect to finish it by tomorrow.\nThere is an issue with the authentication process." },
  { id: 'clarify', title: 'Tình huống 2 – Trao đổi khi chưa hiểu', text: "Could you explain that again?\nCould you speak a little more slowly?\nLet me make sure I understand correctly.\nDo you mean that we should update the existing API?" },
  { id: 'partner', title: 'Tình huống 3 – Họp với đối tác', text: "I'd like to discuss the current implementation.\nWe have completed the testing process.\nThere are a few issues that need to be resolved.\nCould you review the attached document?" },
];

// ─── Theo dõi tuần ──────────────────────────────────────────────────────────
// can: câu "Tôi làm được…" cho từng giai đoạn, cụ thể để tự chấm trung thực hơn.
export const CRITERIA = [
  { id: 'listening', name: 'Listening', can: ['Hiểu hội thoại ngắn, tốc độ chậm về chủ đề quen thuộc', 'Hiểu ý chính hội thoại thông thường ở tốc độ vừa', 'Hiểu ý chính một cuộc họp quen thuộc, kể cả giọng không bản ngữ'] },
  { id: 'pron', name: 'Pronunciation', can: ['Đọc rõ âm cuối và đuôi -s/-ed', 'Nhấn đúng trọng âm từ quen thuộc, phân biệt nguyên âm dài/ngắn', 'Nói có nhịp, biết ngắt cụm và lên xuống giọng tự nhiên'] },
  { id: 'speaking', name: 'Speaking', can: ['Tự giới thiệu và kể một ngày của mình 1 phút không cần ghi chú', 'Kể một sự việc ở công ty và nêu ý kiến trong 2 phút', 'Báo cáo tiến độ hoặc giải thích một lỗi kỹ thuật 2–3 phút'] },
  { id: 'vocab', name: 'Vocabulary', can: ['Dùng được 15 cụm từ giao tiếp cơ bản', 'Dùng được 30 cụm từ, gồm cụm hỏi lại và nêu ý kiến', 'Dùng được 50 cụm từ, gồm thuật ngữ IT thường gặp'] },
  { id: 'reflex', name: 'Reflex', can: ['Trả lời câu hỏi về bản thân mà không dịch trong đầu', 'Hỏi lại khi chưa hiểu và giữ hội thoại 5 phút', 'Trả lời câu hỏi bất ngờ trong cuộc họp bằng 2–3 câu'] },
];
export const canDo = (c, week) => c.can[phaseOf(week).n - 1];

export const SELF_CHECK = ['Phát âm có rõ ràng không?', 'Có thường xuyên dừng lại để suy nghĩ không?', 'Có thể diễn đạt lại một ý khi quên từ không?'];

export const ROLEPLAY_PROMPT = (topic, level = 'A2') => `Let's practise English speaking. You are my foreign colleague / business partner in an IT company. Topic: ${topic}. Speak at CEFR ${level} level, use short sentences, and ask me one question at a time. After each of my answers, first correct my mistakes briefly (grammar, word choice, more natural phrasing), then continue the conversation.`;

// ─── Hồ sơ người học ────────────────────────────────────────────────────────
export const LEVELS = ['A1', 'A2', 'B1', 'B2'];
// Mô tả người học để đưa vào prompt AI, ví dụ "a Vietnamese IT professional (backend developer; Java; banking)".
export function aboutMe(p = {}) {
  const bits = [p.role, p.stack, p.domain].map((x) => (x || '').trim()).filter(Boolean);
  return `a Vietnamese IT professional${p.name?.trim() ? ` named ${p.name.trim()}` : ''}${bits.length ? ` (${bits.join('; ')})` : ''}`;
}
// Trình độ dùng cho AI: theo hồ sơ nếu đã chọn, không thì theo giai đoạn.
export const levelFor = (profile, week) => profile?.level || phaseOf(week).level;

// ─── Chuỗi ngày, học bù ─────────────────────────────────────────────────────
// Số ngày liên tiếp đã xong, tính đến hôm nay (hôm nay chưa xong thì tính đến hôm qua).
export function streak(checks, today = todayStr()) {
  let n = 0, d = dayDone(checks, today) ? today : dateOfDay(today, 0);
  while (dayDone(checks, d)) { n++; d = dateOfDay(d, 0); }
  return n;
}
// Số ngày cần lùi ngày bắt đầu để hôm nay là ngày ngay sau ngày học xong gần nhất.
export function daysBehind(checks, start, today = todayStr()) {
  const done = Object.keys(checks).filter((d) => d <= today && d >= start && dayDone(checks, d)).map((d) => dayNumber(start, d));
  return Math.max(0, dayNumber(start, today) - (done.length ? Math.max(...done) : 0) - 1);
}
// Dời mọi khoá ngày YYYY-MM-DD đi k ngày (giữ nguyên tiến độ khi lùi ngày bắt đầu).
export const shiftKeys = (obj, k) => Object.fromEntries(Object.entries(obj).map(([d, v]) => [dateOfDay(d, k + 1), v]));

// ─── Sao lưu ────────────────────────────────────────────────────────────────
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
// Kiểm tra file sao lưu trước khi ghi đè dữ liệu (file do người dùng chọn, không tin tưởng).
export function validBackup(b) {
  return isObj(b) && b.app === 'english-hub' && typeof b.start === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.start)
    && ['checks', 'log', 'quiz', 'phaseRes', 'profile'].every((k) => b[k] === undefined || isObj(b[k]))
    && Array.isArray(b.phrases) && b.phrases.every((p) => isObj(p) && typeof p.text === 'string' && typeof p.id === 'string' && typeof p.nextReview === 'string');
}
