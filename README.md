# ゲームイベントまとめ

ブルーアーカイブ・原神・ゼンレスゾーンゼロ・崩壊：スターレイルのオフラインイベントを、日時と場所でまとめた**非公式ファンサイト**です。

ビルド不要の静的サイト（HTML / CSS / JavaScript）なので、Vercel にそのままデプロイできます。

## ファイル構成

```text
game-event-app/
├── index.html    … ページ本体
├── style.css     … デザイン
├── app.js        … 表示・フィルター・カレンダー・保存の処理
├── events.json   … イベントデータ（ここを編集して更新）
├── vercel.json   … Vercel 用の最小設定
└── README.md     … このファイル
```

## ローカルで確認する

`events.json` を読み込むため、`index.html` をダブルクリックで開くと表示できない場合があります。
簡易サーバーを起動して確認してください。

```bash
cd game-event-app
python3 -m http.server 8000
```

ブラウザで <http://localhost:8000> を開きます。止めるときはターミナルで `Ctrl + C` です。

Node.js がある場合はこちらでも構いません。

```bash
npx serve .
```

## イベントデータを更新する

`events.json` の `events` 配列に、1イベント = 1オブジェクトで追加・編集します。

```json
{
  "id": "unique-event-id",
  "game": "blue-archive",
  "title": "イベント名",
  "startDate": "2026-12-02",
  "endDate": "2026-12-31",
  "venue": "開催場所",
  "area": "東京・池袋",
  "description": "内容の説明（自分の言葉で短く）",
  "sourceName": "公式特設サイト",
  "sourceUrl": "https://example.com/official-page"
}
```

- `game` は `blue-archive`（ブルーアーカイブ）/ `genshin`（原神）/ `zenless`（ゼンレスゾーンゼロ）/ `star-rail`（崩壊：スターレイル）のいずれか
- `id` は他のイベントと重ならない英数字の文字列（「行きたい」保存のキーになります。公開後に変えると保存が外れます）
- 日付は `YYYY-MM-DD` 形式
- `sourceUrl` は**公式サイト／公式Xのみ**にしてください。公式ページが確認できない場合は空文字 `""` にするとリンクが表示されません
- 公式画像・ロゴは使わないでください
- 更新したら `updatedAt` の日付も書き換えてください

## GitHub へ push して Vercel で公開する手順

### 1. GitHub にリポジトリを作る

1. [GitHub](https://github.com/) にログインし、右上の「+」→「New repository」を開く
2. Repository name に `game-event-app` など好きな名前を入れる
3. Public を選び、「Create repository」を押す

### 2. コードを push する

このフォルダで以下を実行します（URL のユーザー名とリポジトリ名は自分のものに置き換え）。

```bash
cd game-event-app
git init
git add .
git commit -m "ゲームイベントまとめを公開"
git branch -M main
git remote add origin https://github.com/<ユーザー名>/game-event-app.git
git push -u origin main
```

Git を使わず、GitHub のリポジトリ画面で「uploading an existing file」からファイルをドラッグ＆ドロップしても構いません。

### 3. Vercel で公開する

1. [Vercel](https://vercel.com/) に GitHub アカウントでログインする
2. 「Add New…」→「Project」を開く
3. 先ほどのリポジトリを選んで「Import」を押す
4. Framework Preset は「Other」のまま、Build Command と Output Directory は空欄でよい（静的サイトのため）
5. 「Deploy」を押すと、1〜2分で `https://<プロジェクト名>.vercel.app` が発行される

### 4. 更新する

`events.json` などを直して GitHub に push すると、Vercel が自動で新しい版を公開します。

```bash
git add .
git commit -m "イベント情報を更新"
git push
```

### 独自ドメイン（任意）

Vercel のプロジェクト画面「Settings」→「Domains」から、取得したドメインを追加できます。ドメイン代は年1,000〜1,500円程度です。

## 注意事項

- 本サイトは非公式ファンサイトです。各ゲームの運営会社・権利者とは関係ありません。
- イベントの開催期間・場所・内容は変更される場合があります。公式情報を必ず確認してください。
- 「行きたい」保存は閲覧者のブラウザ（localStorage）にのみ保存されます。
