# Yosakoi｜現行デザインと継承記録

[全社の管理索引](https://github.com/tetsufujiki/usi-creative-system/blob/74377188f6d6bce271458b90da80ade27cbcfae1/USDL_INDEX.md) ｜ USDL v4（サイト表記）。固定版は参照用で、アプリから読み込まない。通信不可時は取得済みの usi-creative-system で git show 74377188f6d6bce271458b90da80ade27cbcfae1:USDL_INDEX.md を読む。未取得なら固有資料の確認まで。

## 採用基準
演舞チームが作品と制作背景から依頼を判断する。紅と金、隊列・鼓動を思わせる動きに「制御された熱量」を置く。作品の芸術性を具体的に語り、検索・再生中は演出より操作を優先する。

- [文脈](docs/PROJECT_CONTEXT.md)、[v4実装方針](docs/IMPLEMENTATION_PROFILE.md)、[運用](docs/CODEX_WORKFLOW.md)、[作品](docs/ARCHIVE_DATA_GUIDE.md)。旧構成図・作品数より現在のcomponents/studio/StudioHome.tsx（StudioTop→Journey→Approach→Invitation）と公開データが基準。旧プレビューは対象外。
- --color-paper #F7EFE3、--color-night #26070D、--color-tide #B71532、--color-studio-gold #D89A4B。Helvetica Neue／ヒラギノ角ゴと游明朝系。--frame は左右計40pxを引き上限1240px、--reading 42rem、--section-space clamp(5.5rem,10vw,10rem)、角丸3/12px。
- 上記はグローバルの定義。**現行トップは白・墨・紅が主役**。金を一律に追加しない。StudioHomeが直接読む [本番スタイル](app/top-preview/studio.css) はディレクトリ名だけで除外しない。比較ページ自体は基準外。.studio の --ink #0B0B0B、--red #ED2024、--pad clamp(22px,3.8vw,64px)。明朝の主見出し32–48px/500、700px以下で31–52px、写真面からコピーを分離し「音」に紅を使う。
- ロゴタイプと副題（2433cb3、51f3f75）は企業帰属の共通点。components/studio/StudioTop.tsx のStudioHeader、MarkOrbit、ArchiveBrowser、StudioFooterが基準。チームマークと映像、長い作品名、動き低減、再生中の年度・チーム探索を確認。

## 変更履歴
2026-12-18 JST｜[基準実装 1a76a6f](https://github.com/tetsufujiki/usi-yosakoi/tree/1a76a6fbc6b090ea8fdf92b5f7a3d6df5d073d98)。GitHub Production 8618890684 success、[公開トップ](https://yosakoi.united-studio.com/) HTTP 200。既存の正式採用表現を維持するため記録。全画面の視覚試験や全草案の採用を意味しない。共通原則の一括適用なし。

[CSS](app/globals.css)・[書体](app/layout.tsx)・[構成](app/page.tsx)が値の確認先。重要な改定は日付／対象・理由／値と例外／実装SHA／検証／公開確認日・未反映事項を追記。軽微な修正はコミット履歴で足りる。
