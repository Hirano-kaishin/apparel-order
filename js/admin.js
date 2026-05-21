/* ============================================
   admin.js - 管理画面（ローカル履歴表示）
   ============================================ */

const orderList = document.getElementById('orderList');
const statCount = document.getElementById('statCount');
const statQty   = document.getElementById('statQty');
const statSales = document.getElementById('statSales');
const clearBtn  = document.getElementById('clearBtn');

function loadOrders() {
  try {
    return JSON.parse(localStorage.getItem('apparel_orders') || '[]');
  } catch {
    return [];
  }
}

function renderOrders() {
  const orders = loadOrders();

  // 統計
  statCount.textContent = orders.length;
  const totalQty   = orders.reduce((sum, o) => sum + (o.totalQty || 0), 0);
  const totalSales = orders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
  statQty.textContent   = totalQty;
  statSales.textContent = '¥' + totalSales.toLocaleString();

  // 一覧
  if (orders.length === 0) {
    orderList.innerHTML = '<div class="empty-msg">注文がまだありません。</div>';
    return;
  }

  orderList.innerHTML = orders.map(o => {
    const date = new Date(o.timestamp).toLocaleString('ja-JP');
    const sizeStr = Object.entries(o.sizes || {})
      .filter(([_, v]) => v > 0)
      .map(([k, v]) => `${k}:${v}`)
      .join(' / ');

    return `
      <div class="order-card">
        <div class="order-head">
          <div>
            <div class="order-id">${o.orderId}</div>
            <div class="order-date">${date}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:20px;font-weight:700;color:#c9302c;">¥${(o.totalPrice||0).toLocaleString()}</div>
            <div style="font-size:12px;color:#666;">${o.totalQty}枚</div>
          </div>
        </div>
        <div class="order-body">
          <div class="order-design">
            ${o.designImageData ? `<img src="${o.designImageData}" alt="design">` : '<div style="background:#f0f0f0;padding:40px;text-align:center;color:#999;font-size:11px;">画像なし</div>'}
            <div style="font-size:10px;color:#999;margin-top:4px;word-break:break-all;">${o.designFileName||''}</div>
          </div>
          <div class="order-info">
            <dl>
              <dt>商品</dt><dd>${o.productName} (¥${(o.unitPrice||0).toLocaleString()})</dd>
              <dt>カラー</dt><dd>${o.colorName}</dd>
              <dt>サイズ</dt><dd class="order-sizes">${sizeStr}</dd>
              <dt>お名前</dt><dd>${escapeHtml(o.customerName||'')}</dd>
              <dt>メール</dt><dd>${escapeHtml(o.customerEmail||'')}</dd>
              <dt>電話</dt><dd>${escapeHtml(o.customerTel||'-')}</dd>
              <dt>住所</dt><dd>${escapeHtml(o.customerAddress||'')}</dd>
              <dt>備考</dt><dd>${escapeHtml(o.note||'-')}</dd>
            </dl>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

clearBtn.addEventListener('click', () => {
  if (confirm('ローカル履歴をすべて削除します。よろしいですか？\n（サーバー側のデータには影響しません）')) {
    localStorage.removeItem('apparel_orders');
    renderOrders();
  }
});

renderOrders();
