# データベースマイグレーション

他のユーザー支出情報活用機能のためのデータベース構造を整備します。

## 📋 マイグレーション内容

### 001_add_privacy_and_aggregation_tables.sql
- `user_privacy_settings` テーブル追加
- `aggregated_statistics` テーブル追加
- 適切なインデックスとRLSポリシー設定

### 002_update_existing_tables.sql
- 既存テーブルのパフォーマンス改善
- `monthly_expense_summary` マテリアライズドビュー追加
- 統計計算用の関数追加

### 003_seed_initial_data.sql
- 既存ユーザーのデフォルトプライバシー設定
- テスト用の集約統計データ

## 🚀 実行方法

### 1. Supabaseプロジェクトの場合

```bash
# 環境変数設定
export DATABASE_URL="postgresql://postgres:[password]@[host]:[port]/postgres"

# マイグレーション実行
./migrations/run_migrations.sh
```

### 2. 個別実行の場合

```bash
# 各ファイルを順番に実行
psql $DATABASE_URL -f migrations/001_add_privacy_and_aggregation_tables.sql
psql $DATABASE_URL -f migrations/002_update_existing_tables.sql
psql $DATABASE_URL -f migrations/003_seed_initial_data.sql
```

### 3. Supabase SQLエディタの場合

各SQLファイルの内容をSupabase SQLエディタで順番に実行してください。

## 📊 追加されるテーブル構造

### user_privacy_settings
```sql
id UUID PRIMARY KEY
user_id UUID (users.idへの外部キー)
share_data BOOLEAN -- 基本データ共有許可
share_with_region BOOLEAN -- 地域別統計参加
share_with_age_group BOOLEAN -- 年齢層別統計参加
share_amount_range BOOLEAN -- 金額範囲での共有
anonymization_level TEXT -- 'none', 'partial', 'full'
created_at, updated_at TIMESTAMPTZ
```

### aggregated_statistics
```sql
id UUID PRIMARY KEY
region TEXT -- 地域名（NULLは全地域）
age_group TEXT -- 年齢グループ（NULLは全年齢）
category_id UUID -- カテゴリID（NULLは全カテゴリ）
month TEXT -- YYYY-MM形式
total_amount DECIMAL -- 総額
avg_amount DECIMAL -- 平均額
count INTEGER -- データ件数
created_at TIMESTAMPTZ
```

## 🔒 プライバシー保護

- すべてのテーブルでRLS（Row Level Security）有効
- 個人データは匿名化されて集約統計のみ保存
- 最小5件のデータ要件でプライバシー保護

## 🧪 テストデータ

マイグレーション後、以下のテストデータが利用可能：
- 各地域の模擬統計データ
- 年齢グループ別の模擬データ
- カテゴリ別の模擬データ

本番環境では実際の集約処理で置き換えられます。

## 🔧 トラブルシューティング

### エラー: relation "users" does not exist
既存のテーブルが存在しない場合は、まず基本テーブルを作成してください。

### エラー: permission denied
データベースユーザーに適切な権限があることを確認してください。

### パフォーマンス問題
マテリアライズドビューの更新が必要な場合：
```sql
REFRESH MATERIALIZED VIEW monthly_expense_summary;
```

## 📝 確認クエリ

マイグレーション後の確認：

```sql
-- テーブル一覧
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' ORDER BY table_name;

-- プライバシー設定の確認
SELECT COUNT(*) as users_count FROM users;
SELECT COUNT(*) as privacy_settings_count FROM user_privacy_settings;

-- 集約統計の確認
SELECT COUNT(*) as stats_count FROM aggregated_statistics;
SELECT DISTINCT month FROM aggregated_statistics ORDER BY month;
```