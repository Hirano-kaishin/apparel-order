/**
 * Custom Apparel - 注文受付GAS
 * ==========================================
 * このコードを Google Apps Script に貼り付けてデプロイし、
 * 取得したウェブアプリURLを js/main.js の GAS_URL に設定してください。
 *
 * デプロイ手順:
 * 1. script.google.com で新規プロジェクト作成
 * 2. このコードを貼り付け
 * 3. 下部の ADMIN_EMAIL を自分のメールアドレスに変更
 * 4. デプロイ → 新しいデプロイ → 種類「ウェブアプリ」
 *    - 次のユーザーとして実行: 自分
 *    - アクセスできるユーザー: 全員
 * 5. 表示されたURLを js/main.js の GAS_URL に貼り付け
 *
 * 更新時の注意:
 * Ctrl+S は保存のみ。本番反映には必ず
 * 「デプロイ → デプロイを管理 → 鉛筆 → 新バージョン → デプロイ」を実行。
 */

// ===== 設定 =====
const ADMIN_EMAIL = 'your-admin@example.com';  // ← 管理者メールアドレスに変更
const SHOP_NAME   = 'Custom Apparel';

// Drive保存用フォルダID（任意。空文字なら保存スキップ）
const DRIVE_FOLDER_ID = '';

// スプレッドシート記録用ID（任意。空文字なら記録スキップ）
const SHEET_ID = '';

// ===== POST受信 =====
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    // 1. デザイン画像を Drive に保存
    let designUrl = '';
    if (DRIVE_FOLDER_ID && data.designImageData) {
      designUrl = saveDesignToDrive(data);
    }

    // 2. スプレッドシートに記録
    if (SHEET_ID) {
      recordToSheet(data, designUrl);
    }

    // 3. 管理者にメール通知
    sendAdminNotification(data, designUrl);

    // 4. お客様に確認メール
    if (data.customerEmail) {
      sendCustomerConfirmation(data);
    }

    return ContentService
      .createTextOutput(JSON.stringify({ success: true, orderId: data.orderId }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    console.error(err);
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ===== デザイン画像をDriveに保存 =====
function saveDesignToDrive(data) {
  const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
  // Base64 → Blob
  const base64 = data.designImageData.split(',')[1];
  const contentType = data.designImageData.match(/data:(.*?);/)[1];
  const blob = Utilities.newBlob(
    Utilities.base64Decode(base64),
    contentType,
    `${data.orderId}_${data.designFileName || 'design'}`
  );
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

// ===== スプレッドシートに記録 =====
function recordToSheet(data, designUrl) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getActiveSheet();
  const sizes = data.sizes || {};
  sheet.appendRow([
    new Date(data.timestamp),
    data.orderId,
    data.customerName,
    data.customerEmail,
    data.customerTel,
    data.customerAddress,
    data.productName,
    data.colorName,
    sizes.XS, sizes.S, sizes.M, sizes.L, sizes.XL, sizes.XXL,
    data.totalQty,
    data.totalPrice,
    data.note,
    designUrl
  ]);
}

// ===== 管理者通知メール =====
function sendAdminNotification(data, designUrl) {
  const sizes = data.sizes || {};
  const sizeStr = Object.entries(sizes)
    .filter(([_, v]) => v > 0)
    .map(([k, v]) => `${k}: ${v}枚`)
    .join(', ');

  const subject = `【新規注文】${data.orderId} - ${data.customerName} 様`;

  const body = `
新しい注文が入りました。

━━━━━━━━━━━━━━━━━━━━
■ 注文番号
${data.orderId}
受付日時: ${new Date(data.timestamp).toLocaleString('ja-JP')}

■ 商品情報
商品: ${data.productName}
カラー: ${data.colorName}
サイズ別枚数: ${sizeStr}
合計枚数: ${data.totalQty} 枚
小計: ¥${(data.totalPrice||0).toLocaleString()}

■ お客様情報
お名前: ${data.customerName}
メール: ${data.customerEmail}
電話: ${data.customerTel || '-'}
住所:
${data.customerAddress}

■ ご要望・備考
${data.note || '-'}

■ デザイン画像
${designUrl || '（Drive保存未設定）'}
ファイル名: ${data.designFileName || '-'}
━━━━━━━━━━━━━━━━━━━━

このメールは自動送信されています。
  `.trim();

  // 画像を添付する場合（Base64から復元）
  const attachments = [];
  if (data.designImageData) {
    try {
      const base64 = data.designImageData.split(',')[1];
      const contentType = data.designImageData.match(/data:(.*?);/)[1];
      const blob = Utilities.newBlob(
        Utilities.base64Decode(base64),
        contentType,
        data.designFileName || 'design'
      );
      attachments.push(blob);
    } catch (e) {
      console.error('添付ファイル作成失敗:', e);
    }
  }

  GmailApp.sendEmail(ADMIN_EMAIL, subject, body, {
    name: SHOP_NAME,
    attachments: attachments
  });
}

// ===== お客様確認メール =====
function sendCustomerConfirmation(data) {
  const sizes = data.sizes || {};
  const sizeStr = Object.entries(sizes)
    .filter(([_, v]) => v > 0)
    .map(([k, v]) => `${k}: ${v}枚`)
    .join(', ');

  const subject = `【${SHOP_NAME}】ご注文ありがとうございます (${data.orderId})`;

  const body = `
${data.customerName} 様

このたびはご注文いただきありがとうございます。
以下の内容でご注文を承りました。

━━━━━━━━━━━━━━━━━━━━
■ 注文番号: ${data.orderId}

■ ご注文内容
商品: ${data.productName}
カラー: ${data.colorName}
サイズ別: ${sizeStr}
合計: ${data.totalQty}枚 / ¥${(data.totalPrice||0).toLocaleString()}

■ お届け先
${data.customerAddress}
━━━━━━━━━━━━━━━━━━━━

担当者より、デザインの最終確認と納期について
別途ご連絡いたします。今しばらくお待ちください。

━━━━━━━━━━━━━━━━━━━━
${SHOP_NAME}
${ADMIN_EMAIL}
━━━━━━━━━━━━━━━━━━━━
  `.trim();

  GmailApp.sendEmail(data.customerEmail, subject, body, {
    name: SHOP_NAME,
    replyTo: ADMIN_EMAIL
  });
}

// ===== テスト用 =====
function testSend() {
  const testData = {
    orderId: 'TEST-' + Date.now(),
    timestamp: new Date().toISOString(),
    productName: 'Tシャツ',
    colorName: 'ブラック',
    sizes: { XS:0, S:1, M:2, L:1, XL:0, XXL:0 },
    totalQty: 4,
    totalPrice: 11200,
    customerName: 'テスト 太郎',
    customerEmail: 'test@example.com',
    customerTel: '090-1234-5678',
    customerAddress: '東京都渋谷区1-2-3',
    note: 'テスト送信です',
    designFileName: 'test.png',
    designImageData: ''
  };
  sendAdminNotification(testData, 'https://drive.google.com/test');
}
