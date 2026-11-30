import { useState } from "react";
import { aboutMe } from "../../lib/learning";
import { askAI, speak, useStt } from "../../lib/browser";
import Icon from "../../components/ui/Icon";
import { MicBox } from "../../components/ui/MicButton";

const MAX_TURNS = 8; // số lượt nói của người học trong một buổi

// Lịch sử hội thoại được gộp vào một prompt mỗi lượt (proxy chỉ nhận tin nhắn của user).
const rolePrompt = (topic, profile, level) => `You are role-playing as my foreign colleague or client in an IT company. I am ${aboutMe(profile)}, practising spoken English at CEFR ${level}.
Situation / topic: ${topic}
Rules: speak at ${level} level, 1-3 short sentences per turn, end each turn with one question, stay in the situation.`;
const history = (turns) => turns.map((t) => `${t.who === 'ai' ? 'You' : 'Me'}: ${t.text}`).join('\n');
const NOTE = '(my lines come from speech recognition: no punctuation, ignore recognition errors)';

// Hội thoại theo lượt: AI nói (giọng máy) → người học trả lời qua micro → AI sửa câu vừa nói rồi hỏi tiếp.
export default function RoleplayChat({ topic, profile, level, onSavePhrases }) {
  const stt = useStt();
  const [turns, setTurns] = useState([]);       // [{ who: 'ai' | 'me', text, fix }]
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null); // { text, phrases }
  const [saved, setSaved] = useState('');
  const role = rolePrompt(topic, profile, level);
  const myTurns = turns.filter((t) => t.who === 'me').length;

  async function call(prompt, onOk) {
    setBusy(true); setError('');
    try { await onOk(await askAI(prompt)); }
    catch { setError('AI không trả lời được lúc này (kiểm tra API key/kết nối). Thử lại sau.'); }
    setBusy(false);
  }
  const aiSays = (r, base) => {
    const reply = String(r?.reply || '').trim();
    if (!reply) throw new Error('empty');
    setTurns([...base, { who: 'ai', text: reply }]); speak(reply, 0.85);
  };

  const start = () => { setSummary(null); setSaved(''); call(`${role}\nStart the conversation. Return ONLY valid JSON: {"reply":"your first line"}`, (r) => aiSays(r, [])); };

  function answer(text) {
    if (!text) return;
    stt.reset(); // xoá chữ của lượt vừa nói khỏi ô nhận dạng
    const mine = [...turns, { who: 'me', text }];
    setTurns(mine);
    call(`${role}\nConversation so far ${NOTE}:\n${history(mine)}\n\nReturn ONLY valid JSON: {"fix":"a corrected, more natural version of my last line, or an empty string if it was already fine","reply":"your next line"}`, (r) => {
      const fixed = mine.map((t, i) => (i === mine.length - 1 ? { ...t, fix: String(r?.fix || '').trim() } : t));
      aiSays(r, fixed);
    });
  }

  const finish = () => call(`${role}\nConversation ${NOTE}:\n${history(turns)}\n\nThe conversation is over. Return ONLY valid JSON: {"summary":"2-3 sentences in Vietnamese: how I did and the most important thing to improve","phrases":["3-5 useful English phrases for this situation that I should learn"]}`, (r) => {
    setSummary({ text: String(r?.summary || ''), phrases: Array.isArray(r?.phrases) ? r.phrases.filter((p) => typeof p === 'string').slice(0, 5) : [] });
  });

  return (
    <div className="card tone-accent toned">
      {turns.length === 0 ? (
        <p className="dim">AI đóng vai đồng nghiệp hoặc khách hàng theo nội dung đang chọn ở trên, nói ở mức {level}. Bạn trả lời bằng giọng nói; sau mỗi lượt AI sửa câu của bạn rồi hỏi tiếp. Tối đa {MAX_TURNS} lượt, cuối buổi có nhận xét.</p>
      ) : (
        <div className="chat">
          {turns.map((t, i) => (
            <div key={i} className={`bubble ${t.who}`}>
              {t.who === 'ai' && <button className="btn btn-sm btn-icon btn-ghost" onClick={() => speak(t.text, 0.85)} aria-label="Nghe lại"><Icon name="volume" size={14} /></button>}
              <div>
                {t.text}
                {t.fix && <div className="small ok" style={{ marginTop: 4 }}><Icon name="arrow" size={12} /> {t.fix}</div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <p className="small bad" style={{ marginTop: 10 }}>{error}</p>}

      {summary ? (
        <div className="feedback">
          <p>{summary.text}</p>
          {summary.phrases.length > 0 && (<>
            <div className="label" style={{ margin: '10px 0 6px' }}>Cụm nên học</div>
            <ul className="list small">{summary.phrases.map((p) => <li key={p}>{p}</li>)}</ul>
            {onSavePhrases && <button className="link" style={{ marginTop: 8 }} onClick={() => { const n = onSavePhrases(summary.phrases.map((text) => ({ text }))); setSaved(n ? `Đã thêm ${n} cụm vào kho.` : 'Các cụm này đã có trong kho.'); }}><Icon name="plus" size={14} /> Lưu vào kho cụm từ</button>}
            {saved && <span className="small ok"> {saved}</span>}
          </>)}
          <button className="btn btn-block" style={{ marginTop: 14 }} onClick={start} disabled={busy}>Luyện lại từ đầu</button>
        </div>
      ) : turns.length === 0 ? (
        <button className="btn btn-primary btn-block mt" disabled={busy} onClick={start}>{busy ? 'AI đang chuẩn bị…' : <><Icon name="chat" size={16} /> Bắt đầu hội thoại</>}</button>
      ) : (<>
        {myTurns < MAX_TURNS && turns[turns.length - 1].who === 'ai' && !busy && <MicBox stt={stt} label="Trả lời" onDone={answer} />}
        {busy && <p className="small muted" style={{ marginTop: 12 }}>AI đang trả lời…</p>}
        <button className="btn btn-block" style={{ marginTop: 10 }} disabled={busy || stt.listening || myTurns === 0} onClick={finish}>Kết thúc & nhận xét ({myTurns}/{MAX_TURNS} lượt)</button>
      </>)}
    </div>
  );
}
