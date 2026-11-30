import { useState, useEffect, useRef } from "react";
import { PHASES, WEEKS, PASS, todayStr } from "../../lib/learning";
import { getRec } from "../../lib/storage";
import { dmy, phaseTone } from "../../lib/format";
import PageHeader from "../../components/ui/PageHeader";
import Section from "../../components/ui/Section";
import Tag from "../../components/ui/Tag";
import Icon from "../../components/ui/Icon";
import CriteriaTable from "./CriteriaTable";
import WeekReview from "./WeekReview";
import "./track.css";

export default function TrackPage({ data, week, go, startPhase, openWeek: initialWeek }) {
  const [openWeek, setOpenWeek] = useState(initialWeek ?? week);
  const [recs, setRecs] = useState({});    // { [week]: objectURL }

  useEffect(() => {
    const urls = {}; let alive = true;
    Promise.all(WEEKS.map((w) => getRec('w' + w.week).then((b) => { if (b) urls[w.week] = URL.createObjectURL(b); }).catch(() => {})))
      .then(() => { if (alive) setRecs(urls); });
    return () => { alive = false; Object.values(urls).forEach((u) => URL.revokeObjectURL(u)); };
  }, []);

  const fileRef = useRef(null);
  const [backupMsg, setBackupMsg] = useState('');
  function exportBackup() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data.exportData(), null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `english-hub-${dmy(todayStr()).replaceAll('/', '-')}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function importBackup(file) {
    if (!file) return;
    let b; try { b = JSON.parse(await file.text()); } catch { b = null; }
    if (!b || !window.confirm('Khôi phục sẽ thay toàn bộ tiến độ, cụm từ, đánh giá và hồ sơ hiện tại bằng dữ liệu trong file. Tiếp tục?')) { if (!b) setBackupMsg('File không đọc được.'); return; }
    setBackupMsg(await data.importData(b) ? 'Đã khôi phục dữ liệu.' : 'File không phải bản sao lưu của English Hub hoặc đã bị hỏng.');
  }

  async function clearAll() {
    if (!window.confirm('Xoá toàn bộ tiến độ, cụm từ, đánh giá và bản ghi âm? Không thể hoàn tác.')) return;
    await data.clearAll();
    go('home');
  }

  return (<>
    <PageHeader kicker="Theo dõi kết quả mỗi tuần" title={<>Bạn có thực sự <em>tiến bộ?</em></>}>
      Cuối mỗi tuần tự chấm 5 tiêu chí (1 = chưa đạt, 5 = đạt mục tiêu). Mỗi Chủ nhật ghi âm lại cùng một chủ đề và nghe so sánh với tuần trước.
    </PageHeader>

    <Section icon="flag" title="Đánh giá cuối giai đoạn" meta={`đạt từ ${PASS}%`}>
      <div className="divided">
        {PHASES.map((p) => {
          const tries = data.phaseRes[p.n] || []; const best = data.bestPhase(p.n);
          return (
            <div key={p.n} className="row between phase-row">
              <div className="grow">
                <div className="row"><span className={`icon-badge tone-${phaseTone(p.n)}`} style={{ width: 26, height: 26, fontSize: 13, fontWeight: 600 }}>{p.n}</span><span className="h3">{p.name}</span><Tag>{p.level}</Tag>
                  {best != null && <Tag tone={best >= PASS ? 'ok' : 'warn'}>{best >= PASS ? 'đạt' : 'chưa đạt'} · {best}%</Tag>}</div>
                <div className="small muted" style={{ marginTop: 2 }}>
                  {tries.length ? tries.slice(-4).map((t) => `${dmy(t.date).slice(0, 5)}: ${t.total ?? '—'}%${t.level ? ` (${t.level})` : ''}`).join(' · ') : `Nên làm vào cuối tuần ${p.weeks[1]}.`}
                </div>
              </div>
              <button className="btn btn-sm" onClick={() => startPhase(p.n)}>{tries.length ? 'Làm lại' : 'Làm bài'}</button>
            </div>
          );
        })}
      </div>
    </Section>

    <Section icon="track" tone="blue" title="Điểm tự chấm theo tuần">
      <CriteriaTable data={data} week={week} />
    </Section>

    <Section icon="check" tone="teal" title="Chấm từng tuần">
      {Array.from({ length: week }, (_, i) => week - i).map((w) => (
        <WeekReview key={w} w={w} current={w === week} open={openWeek === w} onToggle={() => setOpenWeek(openWeek === w ? 0 : w)} data={data} recs={recs} />
      ))}
    </Section>

    <Section icon="save" tone="ok" title="Sao lưu dữ liệu" meta="dữ liệu chỉ nằm trong trình duyệt này">
      <div className="card">
        <p className="dim">Tải file sao lưu định kỳ để không mất tiến độ khi xoá dữ liệu trình duyệt hoặc đổi máy. File gồm tiến độ, cụm từ, điểm, tự chấm và hồ sơ; không gồm bản ghi âm.</p>
        <div className="row mt">
          <button className="btn btn-primary" onClick={exportBackup}><Icon name="download" size={16} /> Tải bản sao lưu</button>
          <button className="btn" onClick={() => fileRef.current?.click()}>Khôi phục từ file…</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { importBackup(e.target.files[0]); e.target.value = ''; }} />
          {backupMsg && <span className="small muted">{backupMsg}</span>}
        </div>
      </div>
    </Section>

    <div className="danger-zone">
      <button className="btn btn-sm btn-ghost btn-bad" onClick={clearAll}>Xoá toàn bộ dữ liệu và bắt đầu lại</button>
    </div>
  </>);
}
