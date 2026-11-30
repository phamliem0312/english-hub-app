import Icon from "../../components/ui/Icon";

// Hướng dẫn lấy API key (bản chi tiết kèm bảng lỗi nằm trong README, sửa thì sửa cả hai).
export default function ApiKeyGuide() {
  return (
    <details className="card">
      <summary className="h3" style={{ cursor: 'pointer' }}>Chưa dùng được AI? Cách lấy và gắn API key</summary>
      <ol className="steps" style={{ marginTop: 10 }}>
        <li><span>Đăng nhập hoặc tạo tài khoản <b>Claude Console</b> tại platform.claude.com. Đây là tài khoản API, tính tiền riêng, <b>không nằm trong gói Claude Pro/Max</b>.</span></li>
        <li><span>Thêm phương thức thanh toán và mua credit ở mục <b>Billing</b>. Nên đặt thêm giới hạn chi tiêu hằng tháng.</span></li>
        <li><span>
          <a className="link" href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener noreferrer">Mở trang API Keys <Icon name="external" size={14} /></a>, tạo key mới và sao chép ngay (dạng <code>sk-ant-…</code>, chỉ hiện một lần).
        </span></li>
        <li><span>Trong thư mục mã nguồn của app (cùng chỗ với <code>package.json</code>), tạo file tên <code>.env</code> có một dòng: <code>ANTHROPIC_API_KEY=sk-ant-…</code></span></li>
        <li><span>Tắt app rồi chạy lại (<code>npm run dev</code> hoặc <code>npm start</code>), sau đó thử <b>Bắt đầu hội thoại</b> ở trên.</span></li>
      </ol>
      <p className="footnote">Không dán key vào ô nhập trong app, vào code hay gửi cho người khác. Nếu bị lộ, xoá key đó ở trang API Keys và tạo key mới. Khi chạy trong Claude Artifact thì không cần key.</p>
    </details>
  );
}
