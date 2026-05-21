/* ============================================
   Custom Apparel - main.js
   ============================================ */

// ====== 設定 ======
// GASウェブアプリのURL（管理者メール通知用）
// 実際の運用ではこちらに GAS のデプロイURLを設定してください
const GAS_URL = 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec';

// 商品価格マスタ
const PRODUCT_PRICES = {
  tshirt: { name: 'Tシャツ', price: 2800 },
  polo:   { name: 'ポロシャツ', price: 3800 },
  hoodie: { name: 'パーカー', price: 4800 },
  sweat:  { name: 'スウェット', price: 4200 },
  tote:   { name: 'トートバッグ', price: 1800 }
};

const COLOR_NAMES = {
  white: 'ホワイト', black: 'ブラック', navy: 'ネイビー',
  gray: 'グレー', beige: 'ベージュ', red: 'レッド'
};

// ====== 要素取得 ======
const designFile      = document.getElementById('designFile');
const uploadFilename  = document.getElementById('uploadFilename');
const designOverlay   = document.getElementById('designOverlay');
const productBase     = document.getElementById('productBase');
const productRadios   = document.querySelectorAll('input[name="product"]');
const colorRadios     = document.querySelectorAll('input[name="color"]');
const sizeInputs      = document.querySelectorAll('.size-input');
const totalQty        = document.getElementById('totalQty');
const totalPrice      = document.getElementById('totalPrice');
const orderForm       = document.getElementById('orderForm');
const submitBtn       = document.getElementById('submitBtn');
const completeModal   = document.getElementById('completeModal');
const closeModal      = document.getElementById('closeModal');

// アップロードした画像の Base64 データを保持
let uploadedImageData = null;
let uploadedFileName  = '';

// ====== 1. デザイン画像のアップロード処理 ======
designFile.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  // ファイルサイズチェック（5MB以下）
  if (file.size > 5 * 1024 * 1024) {
    alert('ファイルサイズは5MB以下にしてください。');
    designFile.value = '';
    return;
  }

  uploadedFileName = file.name;
  uploadFilename.textContent = `選択中: ${file.name}`;

  // FileReader で Base64 化
  const reader = new FileReader();
  reader.onload = (event) => {
    uploadedImageData = event.target.result;
    designOverlay.src = uploadedImageData;
    designOverlay.style.display = 'block';
  };
  reader.readAsDataURL(file);
});

// ====== 2. 商品選択時のプレビュー切替 ======
productRadios.forEach(radio => {
  radio.addEventListener('change', () => {
    updateProductImage();
    updatePrice();
  });
});

function updateProductImage() {
  const selectedProduct = document.querySelector('input[name="product"]:checked').value;
  productBase.src = `images/${selectedProduct}-white.svg`;
  // カラー再適用
  updateProductColor();
}

// ====== 3. カラー選択時のフィルタ適用 ======
colorRadios.forEach(radio => {
  radio.addEventListener('change', updateProductColor);
});

function updateProductColor() {
  const selectedColor = document.querySelector('input[name="color"]:checked').value;
  // 既存のカラークラスを削除
  productBase.className = '';
  if (selectedColor !== 'white') {
    productBase.classList.add(`product-color-${selectedColor}`);
  }
}

// ====== 4. 枚数と価格の計算 ======
sizeInputs.forEach(input => {
  input.addEventListener('input', updatePrice);
  input.addEventListener('change', updatePrice);
});

function updatePrice() {
  let qty = 0;
  sizeInputs.forEach(input => {
    const v = parseInt(input.value, 10);
    if (!isNaN(v) && v > 0) qty += v;
  });
  const selectedProduct = document.querySelector('input[name="product"]:checked').value;
  const unitPrice = PRODUCT_PRICES[selectedProduct].price;
  const total = qty * unitPrice;

  totalQty.textContent = qty;
  totalPrice.textContent = '¥' + total.toLocaleString();
}

// ====== 5. ドラッグ&ドロップ対応 ======
const uploadLabel = document.querySelector('.upload-label');
['dragenter', 'dragover'].forEach(ev => {
  uploadLabel.addEventListener(ev, (e) => {
    e.preventDefault();
    uploadLabel.style.borderColor = '#1a1a1a';
    uploadLabel.style.background = '#f0ebe0';
  });
});
['dragleave', 'drop'].forEach(ev => {
  uploadLabel.addEventListener(ev, (e) => {
    e.preventDefault();
    uploadLabel.style.borderColor = '';
    uploadLabel.style.background = '';
  });
});
uploadLabel.addEventListener('drop', (e) => {
  e.preventDefault();
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    designFile.files = e.dataTransfer.files;
    designFile.dispatchEvent(new Event('change'));
  }
});

// ====== 6. フォーム送信 ======
orderForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  // バリデーション
  if (!uploadedImageData) {
    alert('デザインを準備してください（画像アップロード、または AI生成）。');
    return;
  }

  // 枚数チェック
  const totalQuantity = parseInt(totalQty.textContent, 10);
  if (totalQuantity < 1) {
    alert('注文枚数を1枚以上指定してください。');
    return;
  }

  // 注文データ収集
  const formData = new FormData(orderForm);
  const selectedProduct = formData.get('product');
  const selectedColor   = formData.get('color');

  const sizes = {
    XS:  parseInt(formData.get('size_xs'),  10) || 0,
    S:   parseInt(formData.get('size_s'),   10) || 0,
    M:   parseInt(formData.get('size_m'),   10) || 0,
    L:   parseInt(formData.get('size_l'),   10) || 0,
    XL:  parseInt(formData.get('size_xl'),  10) || 0,
    XXL: parseInt(formData.get('size_xxl'), 10) || 0
  };

  // 注文IDを生成
  const orderId = 'ORD-' + Date.now();

  const orderData = {
    orderId:         orderId,
    timestamp:       new Date().toISOString(),
    productCode:     selectedProduct,
    productName:     PRODUCT_PRICES[selectedProduct].name,
    unitPrice:       PRODUCT_PRICES[selectedProduct].price,
    colorCode:       selectedColor,
    colorName:       COLOR_NAMES[selectedColor],
    sizes:           sizes,
    totalQty:        totalQuantity,
    totalPrice:      totalQuantity * PRODUCT_PRICES[selectedProduct].price,
    customerName:    formData.get('customerName'),
    customerEmail:   formData.get('customerEmail'),
    customerTel:     formData.get('customerTel'),
    customerAddress: formData.get('customerAddress'),
    note:            formData.get('note'),
    designFileName:  uploadedFileName,
    designImageData: uploadedImageData  // Base64
  };

  // 送信中表示
  submitBtn.disabled = true;
  submitBtn.textContent = '送信中...';

  try {
    // GASへ送信（管理者メール通知）
    await sendOrderToGAS(orderData);

    // ローカルストレージにも保存（admin.htmlで参照可能）
    saveOrderLocally(orderData);

    // 完了モーダル表示
    completeModal.classList.add('active');
    orderForm.reset();
    designOverlay.style.display = 'none';
    uploadFilename.textContent = '';
    uploadedImageData = null;
    productBase.className = '';
    productBase.src = 'images/tshirt-white.svg';
    // AI生成パネルもクリア（APIキーは保持）
    if (aiResult) aiResult.hidden = true;
    if (aiPrompt) aiPrompt.value = '';
    hideAiStatus();
    updatePrice();

  } catch (err) {
    console.error(err);
    alert('送信中にエラーが発生しました。時間をおいて再度お試しください。');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = '注文を送信する';
  }
});

// ====== 7. GASへ送信 ======
async function sendOrderToGAS(orderData) {
  // GAS_URL が未設定の場合はスキップ（ローカルテスト用）
  if (!GAS_URL || GAS_URL.includes('YOUR_DEPLOYMENT_ID')) {
    console.warn('GAS_URL 未設定のため、サーバー送信をスキップします。');
    return;
  }

  const res = await fetch(GAS_URL, {
    method: 'POST',
    mode: 'no-cors',  // GAS の CORS 制約回避
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(orderData)
  });
  return res;
}

// ====== 8. ローカル保存（管理画面用） ======
function saveOrderLocally(orderData) {
  try {
    const orders = JSON.parse(localStorage.getItem('apparel_orders') || '[]');
    orders.unshift(orderData);
    // 最新50件のみ保持
    localStorage.setItem('apparel_orders', JSON.stringify(orders.slice(0, 50)));
  } catch (e) {
    console.error('ローカル保存に失敗:', e);
  }
}

// ====== 9. モーダル閉じる ======
closeModal.addEventListener('click', () => {
  completeModal.classList.remove('active');
});
completeModal.addEventListener('click', (e) => {
  if (e.target === completeModal) {
    completeModal.classList.remove('active');
  }
});

// ====== 10. AI生成（OpenAI gpt-image-1）======

const OPENAI_KEY_STORAGE = 'openai_api_key';
const OPENAI_IMAGE_ENDPOINT = 'https://api.openai.com/v1/images/generations';

const designTabs    = document.querySelectorAll('.design-tab');
const designPanels  = document.querySelectorAll('.design-panel');
const openaiKeyInput= document.getElementById('openaiKey');
const aiKeyArea     = document.getElementById('aiKeyArea');
const aiKeyStatus   = document.getElementById('aiKeyStatus');
const toggleKeyBtn  = document.getElementById('toggleKeyVisibility');
const saveKeyBtn    = document.getElementById('saveKey');
const clearKeyBtn   = document.getElementById('clearKey');
const aiPrompt      = document.getElementById('aiPrompt');
const aiPresets     = document.querySelectorAll('.ai-preset');
const generateBtn   = document.getElementById('generateBtn');
const aiResult      = document.getElementById('aiResult');
const aiResultImg   = document.getElementById('aiResultImg');
const aiResultPrompt= document.getElementById('aiResultPrompt');
const regenerateBtn = document.getElementById('regenerateBtn');
const aiStatus      = document.getElementById('aiStatus');

const STYLE_PRESETS = {
  '':              '',
  'minimal-line':  ', minimal line art illustration, clean simple strokes, monochrome',
  'vintage':       ', vintage retro illustration style, distressed texture, muted earth tones',
  'mono':          ', high contrast black and white illustration, no color',
  'streetwear':    ', bold streetwear graphic design, edgy modern style, strong silhouette',
  'cute':          ', cute kawaii character illustration, soft rounded shapes, friendly'
};

let selectedPreset = '';

// --- タブ切替 ---
designTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    designTabs.forEach(t => {
      const active = t === tab;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    designPanels.forEach(p => {
      p.classList.toggle('active', p.dataset.panel === target);
    });
  });
});

// --- APIキー管理 ---
function loadApiKey() {
  try {
    return localStorage.getItem(OPENAI_KEY_STORAGE) || '';
  } catch { return ''; }
}
function updateKeyStatus() {
  const k = loadApiKey();
  if (k) {
    aiKeyStatus.textContent = `✓ APIキー設定済み (${k.slice(0, 7)}…${k.slice(-4)})`;
    aiKeyStatus.classList.add('ok');
  } else {
    aiKeyStatus.textContent = '⚙ OpenAI APIキー未設定';
    aiKeyStatus.classList.remove('ok');
  }
}
// 初期ロード
openaiKeyInput.value = loadApiKey();
updateKeyStatus();
if (!loadApiKey()) {
  // キー未設定なら詳細を開いておく
  aiKeyArea.open = false; // タブ切替時に開かず、ユーザーが押した時に
}

toggleKeyBtn.addEventListener('click', () => {
  openaiKeyInput.type = openaiKeyInput.type === 'password' ? 'text' : 'password';
});
saveKeyBtn.addEventListener('click', () => {
  const v = openaiKeyInput.value.trim();
  if (!v) {
    showAiStatus('APIキーを入力してください。', 'error');
    return;
  }
  if (!v.startsWith('sk-')) {
    showAiStatus('OpenAI のAPIキーは通常 "sk-" で始まります。再確認してください。', 'error');
    return;
  }
  try {
    localStorage.setItem(OPENAI_KEY_STORAGE, v);
    updateKeyStatus();
    showAiStatus('APIキーを保存しました。', 'success');
    aiKeyArea.open = false;
  } catch {
    showAiStatus('localStorage に保存できませんでした。', 'error');
  }
});
clearKeyBtn.addEventListener('click', () => {
  try { localStorage.removeItem(OPENAI_KEY_STORAGE); } catch {}
  openaiKeyInput.value = '';
  updateKeyStatus();
  showAiStatus('APIキーを削除しました。', 'info');
});

// --- プリセット選択 ---
aiPresets.forEach(btn => {
  btn.addEventListener('click', () => {
    aiPresets.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedPreset = btn.dataset.preset || '';
  });
});

// --- 生成ボタン ---
generateBtn.addEventListener('click', () => runGenerate(aiPrompt.value.trim()));
regenerateBtn.addEventListener('click', () => runGenerate(aiPrompt.value.trim()));

async function runGenerate(userPrompt) {
  hideAiStatus();

  const apiKey = loadApiKey();
  if (!apiKey) {
    showAiStatus('まず OpenAI の APIキーを設定してください。', 'error');
    aiKeyArea.open = true;
    return;
  }
  if (!userPrompt) {
    showAiStatus('作りたいデザインの内容を入力してください。', 'error');
    aiPrompt.focus();
    return;
  }

  // アパレル印刷向けプロンプトに整形
  const stylePart = STYLE_PRESETS[selectedPreset] || '';
  const fullPrompt =
    `Apparel print design: ${userPrompt}${stylePart}. ` +
    `Centered composition, clean plain white background, no shadows, ` +
    `suitable for printing on a t-shirt.`;

  // UI ローディング
  generateBtn.disabled = true;
  generateBtn.classList.add('loading');
  generateBtn.querySelector('.generate-text').textContent = '生成中…（30秒〜1分ほど）';
  showAiStatus('OpenAI に画像生成をリクエストしています…', 'info');

  try {
    const dataUrl = await callOpenAiImage(apiKey, fullPrompt);

    // 既存のアップロード処理と同じ場所にセット
    uploadedImageData = dataUrl;
    uploadedFileName  = `ai-generated-${Date.now()}.png`;
    designOverlay.src = dataUrl;
    designOverlay.style.display = 'block';

    // 結果表示
    aiResultImg.src = dataUrl;
    aiResultPrompt.textContent = userPrompt;
    aiResult.hidden = false;

    // アップロード側の表示もクリア（混在防止）
    uploadFilename.textContent = '✨ AI生成デザインを使用中';

    showAiStatus('デザインを生成しました。プレビューに反映済みです。', 'success');
  } catch (err) {
    console.error(err);
    showAiStatus('生成に失敗しました：' + (err.message || err), 'error');
  } finally {
    generateBtn.disabled = false;
    generateBtn.classList.remove('loading');
    generateBtn.querySelector('.generate-text').textContent = 'デザインを生成する';
  }
}

async function callOpenAiImage(apiKey, prompt) {
  // まず gpt-image-1（高品質・透過背景対応）を試行
  try {
    return await requestImage(apiKey, {
      model: 'gpt-image-1',
      prompt: prompt,
      size: '1024x1024',
      n: 1,
      background: 'transparent',
      output_format: 'png'
    });
  } catch (err) {
    // gpt-image-1 が利用不可（未認証組織など）の場合は dall-e-3 にフォールバック
    const m = err.message || '';
    const fallbackable =
      /must be verified|not have access|model_not_found|invalid_model|does not have access/i.test(m);
    if (!fallbackable) throw err;
    console.warn('gpt-image-1 利用不可のため dall-e-3 にフォールバックします:', m);
    return await requestImage(apiKey, {
      model: 'dall-e-3',
      prompt: prompt + ' Pure white background (#FFFFFF), isolated subject.',
      size: '1024x1024',
      n: 1,
      response_format: 'b64_json',
      quality: 'standard'
    });
  }
}

async function requestImage(apiKey, body) {
  const res = await fetch(OPENAI_IMAGE_ENDPOINT, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const errJson = await res.json();
      errMsg = errJson?.error?.message || errMsg;
    } catch {}
    if (res.status === 401) errMsg = 'APIキーが無効です。再度ご確認ください。';
    if (res.status === 429) errMsg = 'リクエストが多すぎます。少し待って再試行してください。';
    throw new Error(errMsg);
  }

  const json = await res.json();
  const item = json?.data?.[0];
  if (!item) throw new Error('レスポンス形式が想定外です。');
  if (item.b64_json) return `data:image/png;base64,${item.b64_json}`;
  if (item.url)      return item.url;
  throw new Error('画像データが取得できませんでした。');
}

function showAiStatus(msg, type = 'info') {
  aiStatus.textContent = msg;
  aiStatus.className = 'ai-status ' + type;
  aiStatus.hidden = false;
}
function hideAiStatus() {
  aiStatus.hidden = true;
  aiStatus.textContent = '';
}

// ====== 11. 初期表示 ======
updatePrice();
