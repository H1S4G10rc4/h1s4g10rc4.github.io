# Research Notes

**公開サイト**　https://h1s4g10rc4.github.io/

## このMacで更新する

1. デスクトップの「個人サイト」から **編集する** を開く。作業フォルダの `編集.command` でも同じ[編集画面](http://127.0.0.1:4321/?edit)が開く。
2. ページ上の文字をクリックして書き換える。本文や説明文は、文字を選んで上のツールバーから太字やリンク、箇条書きなどを設定できる。⌘Zで直前の入力を取り消せる。
3. 変更はこのMacに自動保存される。保存状態を確認し、**プレビュー** で公開時の表示を確認する。「このページを編集」で編集に戻れる。
4. 公開するときは **変更を公開する**（`公開.command`）をダブルクリックする。公開用のページ・記事・画像の変更をまとめてコミットし、GitHubへ送信する。[Actions](https://github.com/H1S4G10rc4/h1s4g10rc4.github.io/actions/workflows/pages.yml) の `deploy` が成功すると公開サイトに反映される。

Homeの「関心領域を追加」で分野名と説明を入力する。Aboutには経歴やスキル、Researchには研究ごとの概要・時期・リンク・図、Devには開発実績を追加できる。「上へ」「下へ」で順番を変更する。サイト名や記事のURLを変更するときは **管理画面** を開く。

### ブログと下書き

- 編集画面のBlogで「下書きを作成」を押し、記事のURL用の名前を入力する。既存の記事は一覧でタイトルをクリックして編集する。本文はMarkdownを拡張したMarkdoc形式で保存する。ツールバーの「文中数式」「独立数式」でLaTeXを入力できる。数式の修正はダブルクリック、記事の削除は管理画面から行う。
- 執筆中の記事は **下書き（このMacのみ）** に作る。下書きの本文と画像はGit管理外の `content/drafts/` にあり、編集画面からプレビューできる。下書きはどの記事も本番ビルドの対象外になる。
- 下書きを公開するときは、このフォルダで `./公開.command 記事のURL用の名前` を実行する。選んだ記事と画像を「公開用の記事」へ移し、他の公開用の変更と一緒に配信する。同じURL用の名前の公開記事があれば移動を中止する。
- 非公開の研究メモは `private/` に置ける。公開用の記事・ページと `public/` に入れた素材は、公開リポジトリに残る。公開後に削除しても過去のGit履歴には残る。

## 別のMacでの準備

Git、Node.js 24とnpmを用意し、このリポジトリを `git clone` する。Homebrewなら `brew install node@24` で導入できる。`編集.command` は初回起動時に `npm ci` を実行する。公開には、このリポジトリへpushできるGitHubアカウントでGitの認証を済ませておく。

ターミナルでは `npm run edit` で編集画面を開き、`npm run stop` でローカルサーバーを終了できる。HomebrewのNode.js 24で `npm` が見つからない場合は、先に `export PATH="$(brew --prefix node@24)/bin:$PATH"` を実行する。

## 構成と公開設定

Astroで静的HTMLを生成し、GitHub Pagesに配信する。GitHub Freeの公開リポジトリを使用する。管理用のReactとKeystaticは `astro.studio.config.mjs` でのみ読み込む。

| 場所 | 内容 |
| --- | --- |
| `content/pages/` | プロフィール、経歴、研究、開発実績のJSON |
| `content/posts/` | 公開用の記事本文と記事内画像 |
| `public/media/` | 固定ページに掲載する画像 |
| `src/pages/` | サイトのページと記事のテンプレート |

本番ビルドは `npm ci`、`npm run build` の順に実行する。`npm run preview` で生成した `dist/` を確認できる。管理画面の起動時にはGitのローカル除外設定（`info/exclude`）に下書きフォルダを登録する。これでKeystatic内で繰り返し編集でき、通常の `git add` ではステージされない。

このリポジトリは **Settings → Pages → Source → GitHub Actions** に設定済み。`main` へのpushで `.github/workflows/pages.yml` が動き、`dist/` だけを配信する。別の公開リポジトリで使う場合も同じSourceを選ぶ。サイトのURLとベースパスはActionsが取得する。
