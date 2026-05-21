# Custom Apparel - オリジナルアパレル受注サイト

お客様がデザイン画像をアップロード → 商品・カラー・サイズを選択 → 注文すると、管理者にメール通知が届く受注サイトです。

## ディレクトリ構成

```
apparel-order/
├── index.html          # 注文ページ（お客様向け）
├── admin.html          # 管理画面（ローカル履歴表示）
├── css/
│   └── style.css       # スタイルシート
├── js/
│   ├── main.js         # 注文フォーム制御
│   └── admin.js        # 管理画面制御
├── images/
│   ├── tshirt-white.svg
│   ├── polo-white.svg
│   ├── hoodie-white.svg
│   ├── sweat-white.svg
│   └── tote-white.svg
└── gas/
    └── Code.gs         # Google Apps Script（メール通知用バックエンド）
```

## 主な機能

| 機能 | 説明 |
|------|------|
| デザインアップロード | JPG/PNG/SVG対応、ドラッグ&ドロップ可、最大5MB |
| プレビュー合成 | アップ画像を商品モックアップにリアルタイム重ね合わせ |
| 商品選択 | Tシャツ／ポロシャツ／パーカー／スウェット／トートバッグ |
| カラー選択 | 6色（ホワイト／ブラック／ネイビー／グレー／ベージュ／レッド） |
| サイズ別枚数 | XS〜XXL を個別指定、自動合計計算 |
| 価格自動計算 | 商品×枚数で小計表示 |
| 管理者メール通知 | GAS経由で注文内容＋デザイン画像を添付送信 |
| お客様確認メール | 注文受付完了の自動返信 |
| ローカル履歴 | admin.html で過去注文を一覧表示（localStorage） |

## セットアップ手順

### 1. ファイルをサーバーにアップロード

ConoHa WING や Xserver の `public_html/` 配下に丸ごとアップロードします。
GitHub Actions で自動デプロイする場合は、リポジトリのルートに配置してください。

### 2. Google Apps Script のセットアップ

`gas/Code.gs` を Google Apps Script に貼り付けてデプロイします。

1. https://script.google.com で新規プロジェクト作成
2. `gas/Code.gs` の内容を貼り付け
3. 上部の `ADMIN_EMAIL` を自分のメールアドレスに変更
4. （任意）`DRIVE_FOLDER_ID` に Drive フォルダIDを設定すると、デザイン画像を自動保存
5. （任意）`SHEET_ID` にスプレッドシートIDを設定すると、注文を行単位で記録
6. デプロイ → 新しいデプロイ → 種類「ウェブアプリ」
   - 実行者: 自分
   - アクセス: 全員
7. 表示された URL をコピー

### 3. JS にウェブアプリURLを設定

`js/main.js` 冒頭の `GAS_URL` を、コピーしたURLに置き換え：

```javascript
const GAS_URL = 'https://script.google.com/macros/s/AKfycbx.../exec';
```

### 4. 動作確認

1. `index.html` にアクセス
2. テスト注文を送信
3. 管理者メールアドレスに通知が届けばOK

## GAS 更新時の注意

**コード変更後は必ず再デプロイが必要です。**

`Ctrl+S` は保存のみ。本番反映には：

> デプロイ → デプロイを管理 → 鉛筆アイコン → バージョン「新バージョン」 → デプロイ

同じデプロイエントリを更新すれば URL は変わらないので、`main.js` の `GAS_URL` を書き換える必要はありません。

## カスタマイズポイント

- **商品追加**: `index.html` の `.product-select` に `<label>` を追加し、`js/main.js` の `PRODUCT_PRICES` にも追記
- **カラー追加**: `index.html` の `.color-select` に `<label>` を追加し、`css/style.css` に `.product-color-xxx` フィルタを追加
- **価格変更**: `js/main.js` の `PRODUCT_PRICES` を編集
- **商品画像の差し替え**: `images/*.svg` を実写画像（PNG/JPG）に差し替えれば、より実物に近いプレビューになります

## デプロイ（GitHub Actions 経由の場合）

`.github/workflows/deploy.yml` を作成し、ConoHa/Xserver への FTP デプロイを設定してください。
他プロジェクト（free-port-misumi 等）と同じ構成で動きます。

```yaml
- uses: SamKirkland/FTP-Deploy-Action@v4.3.5
  with:
    server: ${{ secrets.FTP_SERVER }}
    username: ${{ secrets.FTP_USERNAME }}
    password: ${{ secrets.FTP_PASSWORD }}
    protocol: ftps
    port: 21
    server-dir: /public_html/your-domain.com/
```
