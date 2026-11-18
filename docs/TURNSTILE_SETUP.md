# お問い合わせのCloudflare Turnstile設定

CloudflareでManagedウィジェットを作成し、許可ホストに `yosakoi.united-studio.com` を登録します。

Vercelの既存usi-yosakoiプロジェクトのProduction環境に以下を設定し、再ビルドします。

- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`：公開サイトキー（ビルド時に必要）
- `TURNSTILE_SECRET_KEY`：秘密キー。ブラウザやGit、チャットには記載しない
- `TURNSTILE_ALLOWED_HOSTNAMES`：`yosakoi.united-studio.com`（省略時も同値）

Previewを検証する場合は、その環境にもキーを設定し、Cloudflareと `TURNSTILE_ALLOWED_HOSTNAMES` の両方に対象ホストを追加します。複数ホストはカンマ区切り。ローカル検証にはCloudflare公式テストキーを使い、本番では使いません。

クライアントは明示的レンダリングと `action: contact` を使用します。認証の失敗・期限切れでトークンを消去し、送信を試みた後は成功・失敗とも再取得します。入力チェックだけで失敗した場合は有効なトークンを維持します。

サーバーはメール送信前にSiteverifyを呼び、成功・hostname・actionを検証します。トークンなし・不正は403、秘密キーなし・検証サービス障害は503で送信を止めます。既存の入力検証・Origin検証・ハニーポット・送信間隔制限は維持します。

キー設定前の公開はしないでください。キー設定後は、認証表示、期限切れからの再取得、不正トークンの拒否、通常の送信を確認してください。実メールの送信テストは別途明示的な許可のもとで行います。

テスト：`node --experimental-strip-types --test tests/turnstile.test.ts`
