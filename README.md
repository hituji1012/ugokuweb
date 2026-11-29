# UGOKUWEB / 制作受付アプリ

制作相談 → 運営者の確認 → 受注確定 → 制作 → 修正 → 公開の状態を管理する初版。公開サイトに相談フォームを置き、運営ページで相談内容と修正指示を確認できる。状態の「制作中」「公開済み」を変更しても、制作・DNS・広告・メール送信などの外部処理は実行しない。受付番号は見せるが、番号から第三者が内容を見られる機能は作っていない。

## ローカル

Node.js 22 以降。

```sh
npm ci
npm test
npm run test:infra
npm run preview
```

ブラウザで http://127.0.0.1:8080/ 、運営画面は http://127.0.0.1:8080/admin/ 。ローカルはループバックでしか待ち受けず、テスト用の運営ログイン・メモリ保存を使う。実データ・本番連絡先は入れない。ブラウザ検証は `npm run test:ui`（Playwright の Chromium を用意。既に環境の Chromium を使うなら `CHROME` に実行ファイルを指定）。

## AWS構成

- CloudFront + 非公開S3（OAC）: 公開フォームと運営画面の静的ファイル。CloudFront の無料枠や固定価格プランは前提にしない。
- HTTP API + Lambda: 公開の受付ルートと、Cognito JWT を必須にした運営ルート。Cognito は自己登録不可・TOTP 多要素認証必須、さらに API 側で運営グループを確認。件数上限、入力検証、ハニーポット、API のスロットリングあり。
- DynamoDB オンデマンド: 依頼・状態・修正指示。条件付き更新で操作の競合を検出し、削除保護と復旧設定を有効化。ランタイムに同梱される AWS SDK v3 を利用。ECS、EC2、ALB、RDS は使わない。
- 本番運用を始める際は、個人情報の取り扱い（問合せ窓口・保管期間・削除運用）と、公開受付のスパム対策・請求監視を運営方針に合わせて確認する。現時点で添付、依頼者への受付メール、外部制作、サブドメインの発行、成果物の公開は未実装。運営者への新着メールは `NotificationEmail` をデプロイ時に指定し、宛先で購読を承認すると有効になります。フォームのサブドメインは希望の記録のみ。

## CDKでデプロイする手順（未実行）

```sh
npm ci
npx cdk synth --quiet
```

### AWS提供のURLで先に動かす場合

東京リージョンのCDKブートストラップがない場合に先に実施する。シェルで `AWS_ACCOUNT_ID`（AWS アカウント番号）、`AUTH_PREFIX`（Cognito 用の利用可能な固有の接頭辞）を設定しておく。Cognito 用の接頭辞はドメイン購入ではない。

```sh
npx cdk bootstrap aws://$AWS_ACCOUNT_ID/ap-northeast-1
npx cdk deploy UgokuwebIntake --parameters AuthDomainPrefix="$AUTH_PREFIX"
```

### 既存の ugokuweb.com で公開する場合

既存の公開ホストゾーンIDを使う。CloudFront用ACM証明書は米国東部（バージニア北部）で作る。既に適切な証明書があれば証明書デプロイは省略する。証明書の CDK テンプレートはブートストラップなしで生成し、AWS CLI でそのテンプレートだけをデプロイする。事前に既存の A / AAAA レコードと CloudFront 別名との競合を確認する。

```sh
npx cdk --app "node infra/certificate.cjs" synth UgokuwebCertificate --quiet \
  -c domain=ugokuweb.com -c zoneId="$ZONE_ID" --output cdk.out/cert
aws cloudformation deploy --region us-east-1 --stack-name UgokuwebCertificate \
  --template-file cdk.out/cert/UgokuwebCertificate.template.json
# 上の出力 CertificateArn を設定してからデプロイ
npx cdk deploy UgokuwebIntake -c domain=ugokuweb.com -c zoneId=$ZONE_ID -c certArn=$CERT_ARN \
  --parameters AuthDomainPrefix="$AUTH_PREFIX"
```

運営者は AWS コンソールの Cognito で作成し、`operators` グループに追加する。問い合わせの受信者と管理者の役割を混同しない。新着通知の本文には個人情報を載せない。通知は保存が成功した新規依頼のみで、案件更新では送らない。購読確認前の通知は届かない。配信失敗時の再試行により、同じ通知が複数届くことがあります。初回ログインでパスワード変更とTOTP登録を本人が完了する。初回の本番デプロイ後は、テスト依頼の受付、運営画面の表示と更新、匿名から一覧が読めないこと、独自ドメインのHTTPSを実環境で確認する。CDK のローカル検証は AWS 側の実動作の確認ではない。
