import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAPS, RECHECK_DAYS, addDays, todayStr, isDue, grade, scoreReading, dayNumber, dateOfDay, weekOf, isSunday, phaseOf, WEEKS, PHASES, tasksFor, dayDone, quizFor, pick, mcqScore, totalScore, weakParts, PASS, PHASE_TESTS, validListening, streak, daysBehind, shiftKeys, validBackup, aboutMe, canDo, CRITERIA } from './learning.js';

const phrase = (over = {}) => ({ text: 'Could you explain that again?', reviewCount: 0, nextReview: todayStr(), mastered: false, ...over });

test('Chưa nhớ: về bậc đầu, ôn lại ngày mai (kể cả khi đã ôn nhiều lần)', () => {
  const w = grade(phrase({ reviewCount: 3 }), false);
  assert.equal(w.reviewCount, 0);
  assert.equal(w.nextReview, addDays(1));
  assert.equal(w.mastered, false);
});

test('Đã nhớ: giãn dần theo GAPS rồi thành thạo, kiểm tra lại sau RECHECK_DAYS', () => {
  let w = phrase();
  for (let i = 1; i < GAPS.length; i++) {
    w = grade(w, true);
    assert.equal(w.nextReview, addDays(GAPS[i]));
    assert.equal(w.mastered, false);
  }
  w = grade(w, true);
  assert.equal(w.mastered, true);
  assert.equal(w.nextReview, addDays(RECHECK_DAYS));
});

test('Cụm thành thạo đến hạn kiểm tra lại thì vẫn được ôn; quên thì mất trạng thái thành thạo', () => {
  const w = phrase({ mastered: true, reviewCount: 5, nextReview: addDays(-1) });
  assert.equal(isDue(w), true);
  assert.equal(grade(w, false).mastered, false);
});

test('Chấm shadowing: đọc một phần thì điểm thấp; bỏ qua hoa/thường, dấu câu; tính thứ tự', () => {
  const r = scoreReading('Tell me about your experience please.', 'tell me');
  assert.equal(r.pct, 33);
  assert.deepEqual(r.missed, ['about', 'your', 'experience', 'please']);
  assert.equal(scoreReading("Hi, I'm Nam. Nice to meet you!", 'hi im nam nice to meet you').pct, 100);
  assert.equal(scoreReading('one two three four', 'four three two one').correct, 1);
  assert.equal(scoreReading('nice to meet you', 'the the nice to meet you you you').pct, 100);
});

test('Ngày học và tuần: ngày bắt đầu là ngày 1, qua tháng/năm, tối đa tuần 12', () => {
  assert.equal(dayNumber('2026-11-27', '2026-11-27'), 1);
  assert.equal(dayNumber('2026-11-27', '2026-12-03'), 7);
  assert.equal(dayNumber('2026-12-30', '2027-01-02'), 4);
  assert.equal(dayNumber('2026-03-28', '2026-03-30'), 3); // qua ngày đổi giờ mùa hè (ở nước có DST)
  assert.equal(dayNumber('2026-11-27', '2026-11-20'), 1); // ngày bắt đầu ở tương lai
  assert.deepEqual([1, 7, 8, 84, 200].map(weekOf), [1, 1, 2, 12, 12]);
  assert.equal(dateOfDay('2026-12-30', 4), '2027-01-02');
  for (const n of [1, 30, 84]) assert.equal(dayNumber('2026-03-01', dateOfDay('2026-03-01', n)), n);
  assert.equal(isSunday('2026-11-29'), true);
  assert.equal(isSunday('2026-11-27'), false);
});

test('Lộ trình: 12 tuần, 3 giai đoạn phủ đủ các tuần', () => {
  assert.equal(WEEKS.length, 12);
  WEEKS.forEach((w, i) => assert.equal(w.week, i + 1));
  assert.deepEqual(WEEKS.map((w) => phaseOf(w.week).n), [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
  assert.equal(PHASES.length, 3);
});

test('Lịch ngày: luôn 5 khối, tổng 60 phút; ngày 1 là Getting Started; nguồn nghe theo giai đoạn', () => {
  for (const d of [1, 2, 28, 29, 57, 84, 100]) {
    const t = tasksFor(d);
    assert.equal(t.length, 5);
    assert.equal(t.reduce((s, x) => s + x.min, 0), 60);
  }
  assert.equal(tasksFor(1)[0].id, 'test');
  assert.match(tasksFor(5)[1].title, /VOA.*Lesson 5/);
  assert.match(tasksFor(29)[1].title, /British Council/);
  assert.match(tasksFor(84)[1].title, /BBC/);
  assert.match(tasksFor(84)[3].title, /Client Communication/);
});

test('Nội dung tuần: đủ câu nghe, câu hỏi, phát âm, khung câu, cụm từ', () => {
  WEEKS.forEach((w) => {
    assert.ok(w.lines.length >= 12 && w.qs.length >= 8, `tuần ${w.week}`);
    assert.ok(w.pron.focus && w.pron.tip && w.pron.text.includes('\n'));
    assert.ok(w.frames.length >= 2 && w.chunks.length >= 8);
    assert.equal(new Set(w.lines).size, w.lines.length);
  });
});

test('Kiểm tra cuối ngày: tuần 1 lấy 3 câu của tuần; từ tuần 2 có 1 câu ôn tuần cũ; ngày liền nhau không trùng câu', () => {
  quizFor(3).lines.forEach((l) => assert.ok(WEEKS[0].lines.includes(l)));
  for (let day = 8; day <= 84; day++) {
    const q = quizFor(day), wk = weekOf(day);
    assert.equal(q.lines.length, 3);
    assert.equal(q.qs.length, 2);
    q.lines.slice(0, 2).forEach((l) => assert.ok(WEEKS[wk - 1].lines.includes(l)));
    assert.ok(WEEKS.slice(0, wk - 1).some((w) => w.lines.includes(q.lines[2])), `ngày ${day}: câu ôn phải của tuần trước`);
    q.qs.forEach((x) => assert.ok(WEEKS[wk - 1].qs.includes(x)));
  }
  const a = quizFor(9).lines.slice(0, 2), b = quizFor(10).lines.slice(0, 2);
  assert.ok(a.every((l) => !b.includes(l)));
  assert.deepEqual(pick(['a', 'b', 'c', 'd'], 3, 3), ['d', 'a', 'b']);
});

test('Chấm điểm: trắc nghiệm, điểm tổng bỏ qua phần null, phần yếu < PASS', () => {
  const qs = [{ answer: 0 }, { answer: 2 }, { answer: 1 }, { answer: 1 }];
  assert.equal(mcqScore(qs, [0, 2, 0, undefined]), 50);
  assert.equal(totalScore({ a: 80, b: null, c: 60 }), 70);
  assert.equal(totalScore({ a: null }), null);
  assert.deepEqual(weakParts({ a: 80, b: null, c: PASS - 1 }), ['c']);
});

test('Đánh giá giai đoạn: 3 bài, bài nghe dự phòng hợp lệ; validListening loại JSON sai dạng', () => {
  assert.deepEqual(PHASE_TESTS.map((p) => p.n), [1, 2, 3]);
  PHASE_TESTS.forEach((p) => { assert.equal(p.recall.length, 5); assert.equal(p.fallbacks.length, 3); p.fallbacks.forEach((f) => assert.ok(validListening(f))); });
  assert.equal(validListening(null), false);
  assert.equal(validListening({ lines: [], questions: [] }), false);
  const bad = structuredClone(PHASE_TESTS[0].fallbacks[0]); bad.questions[0].answer = 9;
  assert.equal(validListening(bad), false);
});

test('Ngày xong khi đủ 5 khối', () => {
  assert.equal(dayDone({ d: [true, true, true, true, true] }, 'd'), true);
  assert.equal(dayDone({ d: [true, true, false, true, true] }, 'd'), false);
  assert.equal(dayDone({}, 'd'), false);
});

const done5 = [true, true, true, true, true];

test('Chuỗi ngày: đếm ngày liên tiếp; hôm nay chưa xong vẫn giữ chuỗi đến hôm qua', () => {
  const c = { '2026-11-27': done5, '2026-11-28': done5, '2026-11-29': done5, '2026-11-25': done5 };
  assert.equal(streak(c, '2026-11-29'), 3);
  assert.equal(streak(c, '2026-11-30'), 3);
  assert.equal(streak(c, '2026-12-01'), 0);
  assert.equal(streak({}, '2026-11-30'), 0);
});

test('Học bù: số ngày cần lùi để hôm nay nối tiếp ngày học xong gần nhất; dời khoá giữ tiến độ', () => {
  const start = '2026-11-01';
  const c = { '2026-11-01': done5, '2026-11-02': done5, '2026-11-03': [true] };
  assert.equal(daysBehind(c, start, '2026-11-03'), 0);
  assert.equal(daysBehind(c, start, '2026-11-10'), 7);
  assert.equal(daysBehind({}, start, '2026-11-05'), 4);
  const k = daysBehind(c, start, '2026-11-10');
  const moved = shiftKeys(c, k), newStart = dateOfDay(start, k + 1);
  assert.equal(dayNumber(newStart, '2026-11-10'), 3);
  assert.equal(daysBehind(moved, newStart, '2026-11-10'), 0);
  assert.deepEqual(Object.keys(moved), ['2026-11-08', '2026-11-09', '2026-11-10']);
});

test('Sao lưu: chỉ nhận đúng dạng của app', () => {
  const ok = { app: 'english-hub', start: '2026-11-01', checks: {}, phrases: [{ id: 'a', text: 'Hi', nextReview: '2026-11-02' }], log: {}, quiz: {}, phaseRes: {} };
  assert.equal(validBackup(ok), true);
  assert.equal(validBackup({ ...ok, app: 'x' }), false);
  assert.equal(validBackup({ ...ok, start: 'hôm nay' }), false);
  assert.equal(validBackup({ ...ok, phrases: [{ text: 1 }] }), false);
  assert.equal(validBackup({ ...ok, checks: [] }), false);
  assert.equal(validBackup(null), false);
});

test('Hồ sơ và tiêu chí theo giai đoạn', () => {
  assert.equal(aboutMe(), 'a Vietnamese IT professional');
  assert.equal(aboutMe({ name: 'Lan', role: 'tester', stack: '', domain: 'banking' }), 'a Vietnamese IT professional named Lan (tester; banking)');
  assert.equal(canDo(CRITERIA[0], 1), CRITERIA[0].can[0]);
  assert.equal(canDo(CRITERIA[0], 12), CRITERIA[0].can[2]);
});
