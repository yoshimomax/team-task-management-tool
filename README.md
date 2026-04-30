# Team Task Management Tool

軽量なセルフホスト型のチームタスク管理ツール。

- **Project = Task の集合体** として扱う
- プロジェクト配下のタスクと、プロジェクトに属さない単発の **デイリー / 一時タスク** を同じデータモデルで扱う
- **Team / Private** の visibility でチーム共有とパーソナルタスクボックスを切り替え
- ブラウザベース（モバイルでも動作）／自前のサーバーに置くだけで運用できる

## ブラウザでお試し（GitHub Codespaces）

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/yoshimomax/team-task-management-tool/tree/claude/project-management-tool-MplQp?quickstart=1)

1. 上のバッジから Codespace を作成（無料枠で動作、初回 1〜2 分）
2. `.devcontainer/post-create.sh` が依存インストール、DB 作成、サンプルデータ投入を自動実行
3. 続けて `npm run dev` がバックグラウンドで起動 → ポート 3000 が転送され、プレビューが自動で開く
4. ログインは seed 済みアカウント:
   - `alice@example.com` / `password`
   - `bob@example.com`   / `password`

> Codespace 内のターミナルで `npm run dev` がすでに走っています。停止したい場合はそのターミナルで `Ctrl-C`。再起動は `npm run dev`。

## スタック

- Next.js 15 (App Router) + TypeScript
- Prisma + SQLite (PostgreSQL に切替可能)
- Tailwind CSS
- Cookie ベースのセッション (jose / JWT)

## セットアップ

```bash
# 1. 依存をインストール
npm install

# 2. .env を作成
cp .env.example .env
# SESSION_SECRET を必ず長いランダム文字列に書き換える

# 3. DB を作成
npm run db:push

# 4. (任意) サンプルデータを投入
npm run db:seed
# alice@example.com / bob@example.com (password: "password")

# 5. 起動
npm run dev          # 開発
# あるいは
npm run build && npm run start   # 本番
```

ブラウザで `http://localhost:3000` を開いて、サインアップまたは seed したアカウントでログイン。

## サーバーへのデプロイ

シンプルな構成なので Node が動くサーバーならどこでも置ける：

```bash
git clone <repo> /opt/team-tasks
cd /opt/team-tasks
npm ci
echo 'DATABASE_URL="file:./prod.db"'                  > .env
echo "SESSION_SECRET=\"$(openssl rand -hex 32)\""    >> .env
npm run db:push
npm run build
PORT=3000 npm run start
```

リバースプロキシ（nginx/Caddy）の後ろに置いて HTTPS を終端するのがおすすめ。
PostgreSQL に切り替える場合は `prisma/schema.prisma` の `datasource db` の `provider` を
`postgresql` に変更し、`DATABASE_URL` を Postgres 接続文字列にして `npm run db:push` を再実行。

## データモデル

```
User    1─┬─< Project (owner)
          ├─< Task    (creator)
          └─< Task    (assignee, optional)

Project 1─< Task   (projectId は nullable: 単独タスクが許容される)

Task.visibility = "team" | "private"
Task.status     = "todo" | "in_progress" | "done"
Task.priority   = "low"  | "medium"      | "high"
```

「個人のタスクボックス」と「チームタスク」は同じ `Task` テーブルで `visibility` フラグで切り替え。
あとから「private を team に昇格」も `PATCH /api/tasks/:id` で `visibility` を書き換えるだけ。

## 主な画面

- `/dashboard` — 自分のオープンタスク、アクティブプロジェクトの進捗、チーム最近のアクティビティ
- `/projects` — プロジェクト一覧（done/total と進捗バー）
- `/projects/:id` — プロジェクト詳細（カンバン: To do / In progress / Done）
- `/tasks` — チーム全タスク（プロジェクト横断）
- `/my-tasks` — マイタスクボックス（自分にアサインされたタスク + 自分の private タスク）

## API

すべて Cookie 認証必須（`/api/auth/login` でセッションを取得）。

- `POST /api/auth/signup` — `{ email, name, password }`
- `POST /api/auth/login`  — `{ email, password }`
- `POST /api/auth/logout`
- `GET  /api/me`
- `GET  /api/users`
- `GET/POST /api/projects`
- `GET/PATCH/DELETE /api/projects/:id`
- `GET/POST /api/tasks` — クエリで `?scope=mine|team`, `?projectId=...`, `?status=...`
- `GET/PATCH/DELETE /api/tasks/:id`

## 既知の制限 / 次のステップ

- ワークスペース / マルチテナントは未実装（登録ユーザー全員が同じチーム）
- リアルタイム同期はせず、操作後に `router.refresh()` で再取得する
- Next.js 同梱の transitive dep (postcss < 8.5.10) に moderate な脆弱性あり。Next.js 側の対応待ち
- 通知、コメント、添付ファイル、タグ、繰り返しタスクは未実装

機能拡張の方向性候補:

- WebSocket での同時編集 / プレゼンス表示
- Workspace / Team モデルとロール (admin / member)
- タスクのコメント、変更履歴
- カレンダー連携 (CalDAV / iCal export)
- タグ・ラベル付け、フィルタの保存
