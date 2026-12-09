# Research Notes — 岡田優真の個人サイト

**公開サイト**　https://h1s4g10rc4.github.io/

## このMacで更新する

1. **`編集.command` をダブルクリック**すると、ブラウザにKeystaticの管理画面が開く。起動済みなら同じ画面を開く。
2. 左側で **Home・Research・About** または **公開用の記事** を選んで編集し、「保存」（Save）を押す。記事の追加・削除、連絡先や経歴の並べ替え、画像の差し替えもここで行う。
3. 編集画面のプレビューリンクで表示を確認する。[ローカルサイト](http://127.0.0.1:4321/)からも各ページを開ける。保存した時点では、このMacだけに反映される。
4. **`公開.command` をダブルクリック**する。公開用のページ・記事・画像の変更をまとめてビルド、コミット、pushする。[Actions](https://github.com/H1S4G10rc4/h1s4g10rc4.github.io/actions/workflows/pages.yml)の `deploy` が成功すると公開サイトに反映される。通信に失敗した場合は、接続を確認して `公開.command` をもう一度ダブルクリックする。

### ブログと下書き

- 本文はMarkdownを拡張したMarkdoc形式で保存する。管理画面では見出し、リンク、画像、コードブロックを挿入できる。本文で `/` を入力し、「文中の数式」または「独立した数式」を選ぶとLaTeXを入力できる。投稿日、更新日、タグは本文の横で編集する。
- 執筆中の記事は **下書き（このMacのみ）** に作る。下書きの本文と画像はGit管理外の `content/drafts/` にあり、編集画面からプレビューできる。下書きはどの記事も本番ビルドの対象外になる。
- 下書きを公開するときは、このフォルダで `./公開.command 記事のURL用の名前` を実行する。選んだ記事と画像を「公開用の記事」へ移し、他の公開用の変更と一緒に配信する。同じURL用の名前の公開記事があれば移動を中止する。
- 非公開の研究メモは `private/` に置ける。公開用の記事・ページと `public/` に入れた素材は、公開リポジトリに残る。公開後に削除しても過去のGit履歴には残る。

## 別のMacでの準備

Git、Node.js 24とnpmを用意し、このリポジトリを `git clone` する。Homebrewなら `brew install node@24` で導入できる。`編集.command` は初回起動時に `npm ci` を実行する。公開には、このリポジトリへpushできるGitHubアカウントでGitの認証を済ませておく。

ターミナルでは `npm run edit` で管理画面を開き、`npm run stop` でローカルサーバーを終了できる。HomebrewのNode.js 24で `npm` が見つからない場合は、先に `export PATH="$(brew --prefix node@24)/bin:$PATH"` を実行する。

## 構成と公開設定

Astroで静的HTMLを生成し、GitHub Pagesに配信する。GitHub Freeの公開リポジトリを使用する。管理用のReactとKeystaticは `astro.studio.config.mjs` でのみ読み込む。

| 場所 | 内容 |
| --- | --- |
| `content/pages/` | プロフィール、研究、経歴のJSON |
| `content/posts/` | 公開用の記事本文と記事内画像 |
| `public/media/` | 固定ページに掲載する画像 |
| `src/pages/` | サイトのページと記事のテンプレート |

本番ビルドは `npm ci`、`npm run build` の順に実行する。`npm run preview` で生成した `dist/` を確認できる。管理画面の起動時にはGitのローカル除外設定（`info/exclude`）に下書きフォルダを登録する。これでKeystatic内で繰り返し編集でき、通常の `git add` ではステージされない。

このリポジトリは **Settings → Pages → Source → GitHub Actions** に設定済み。`main` へのpushで `.github/workflows/pages.yml` が動き、`dist/` だけを配信する。別の公開リポジトリで使う場合も同じSourceを選ぶ。サイトのURLとベースパスはActionsが取得する。
