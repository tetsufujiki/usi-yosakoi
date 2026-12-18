# よさこい移行候補（切替前）
基準 cb0cf2e。USDL v4、作品119件。通常Nextは app/api/contact/route.ts から、Cloudflareはworker.mjsから同じ lib/contact-handler.ts に接続する。入力、判定、件名・本文・返信先は共通。エッジではCF-Connecting-IP由来の識別子ごとに10分5回をDurable Objectで直列化し、時刻のみ記録し期限処理する。署名・鍵・本文をログに残さない。production専用ホスト以外は拒否。静的優先、/archiveと/api/contactのみ先行。

## 再現
1. Node 24.16、npm ci --ignore-scripts、npm run typecheck、npm run lint、npm run validate:archive、node --test tests/*.mjs tests/*.ts。静的版はTurbopack。既存Vercel webpackは別途Google Fonts取得も検査。
2. USI_STAGE=validation とTurnstile公式テスト公開ID（static-check.yml）で node delivery/build.mjs → node delivery/config.mjs。新規work/yosa-*を生成し、work/validation.jsonにハッシュと出力先を記録。追跡・アップロードするのはソースのみ。work内の各世代を混ぜない。配布対象はoutだけ。実行前に同じstageで node delivery/verify.mjs。
3. work/validation.jsoncは認証専用。ランダム256bitのBearerのSHA256をDIGEST、有効期限ミリ秒をEXPIRESに設定。未設定・期限切れは404。全経路について認証・no-store・noindexを確認。秘密は一時的にメモリのみで扱う。workers.devの匿名robotsは基盤の案内が返る場合がある。テスト用transportは外部配送せずsynthetic-okだけ許可。実Turnstileと実メールの合格を意味しない。
4. 本番は正規サイトキーとUSI_STAGE=productionを明示。work/production.jsoncは経路なし・workers.devなしの準備構成。リリース前に既存送信元・宛先、Resend・Turnstileの専用鍵、許可ホストを確認し、認証された別経路で実認証と合成配送を検証する。既存検証スタブに本番鍵を入れない。実送信は個別の承認先・上限内、送信先固定と重複防止必須。未確認なら公開しない。
5. 公開前に旧Vercelの正常性と最新mainとの差を確認。証明書と既存DNSを記録し、対象ホストだけの経路を登録してからプロキシを有効化。/・/contact・/process、JSON-LD、robots・sitemap、旧archiveクエリ、404、プレイヤー、API、キャッシュ、タグの単一発火を確認。問題時は直前の正常版に復帰、初回は旧配信確認後に対象CNAMEをDNS only・元TTLへ戻す。永続状態は版復元と独立。NS/MX変更禁止。
