-- 他ユーザー支出情報活用機能のためのテーブル追加
-- 実行日: 2025-01-19

-- 1. ユーザープライバシー設定テーブル
CREATE TABLE IF NOT EXISTS user_privacy_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    share_data BOOLEAN NOT NULL DEFAULT FALSE,
    share_with_region BOOLEAN NOT NULL DEFAULT FALSE,
    share_with_age_group BOOLEAN NOT NULL DEFAULT FALSE,
    share_amount_range BOOLEAN NOT NULL DEFAULT FALSE,
    anonymization_level TEXT NOT NULL DEFAULT 'full' CHECK (anonymization_level IN ('none', 'partial', 'full')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- 制約
    CONSTRAINT unique_user_privacy_settings UNIQUE (user_id)
);

-- 2. 集約統計テーブル
CREATE TABLE IF NOT EXISTS aggregated_statistics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    region TEXT NULL,
    age_group TEXT NULL,
    category_id UUID NULL REFERENCES expense_categories(id) ON DELETE CASCADE,
    month TEXT NOT NULL, -- YYYY-MM形式
    total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    avg_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- インデックス用の制約
    CONSTRAINT valid_month_format CHECK (month ~ '^\d{4}-\d{2}$'),
    CONSTRAINT positive_amounts CHECK (total_amount >= 0 AND avg_amount >= 0),
    CONSTRAINT positive_count CHECK (count >= 0)
);

-- インデックスの作成
CREATE INDEX IF NOT EXISTS idx_user_privacy_settings_user_id ON user_privacy_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_user_privacy_settings_share_data ON user_privacy_settings(share_data) WHERE share_data = TRUE;

CREATE INDEX IF NOT EXISTS idx_aggregated_statistics_month ON aggregated_statistics(month);
CREATE INDEX IF NOT EXISTS idx_aggregated_statistics_region ON aggregated_statistics(region) WHERE region IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_aggregated_statistics_age_group ON aggregated_statistics(age_group) WHERE age_group IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_aggregated_statistics_category ON aggregated_statistics(category_id) WHERE category_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_aggregated_statistics_lookup ON aggregated_statistics(month, region, age_group, category_id);

-- RLS (Row Level Security) の設定
ALTER TABLE user_privacy_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE aggregated_statistics ENABLE ROW LEVEL SECURITY;

-- プライバシー設定のRLSポリシー
-- ユーザーは自分の設定のみアクセス可能
CREATE POLICY user_privacy_settings_policy ON user_privacy_settings
    FOR ALL USING (auth.uid() = user_id);

-- 集約統計のRLSポリシー
-- 認証されたユーザーは集約統計を読み取り可能（個人データは含まれていないため）
CREATE POLICY aggregated_statistics_read_policy ON aggregated_statistics
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- 集約統計の書き込みは管理者のみ（現在は認証されたユーザー全員、後で制限予定）
CREATE POLICY aggregated_statistics_write_policy ON aggregated_statistics
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY aggregated_statistics_update_policy ON aggregated_statistics
    FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY aggregated_statistics_delete_policy ON aggregated_statistics
    FOR DELETE USING (auth.uid() IS NOT NULL);

-- トリガー関数：updated_atの自動更新
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- updated_atトリガーの追加
DROP TRIGGER IF EXISTS update_user_privacy_settings_updated_at ON user_privacy_settings;
CREATE TRIGGER update_user_privacy_settings_updated_at
    BEFORE UPDATE ON user_privacy_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- コメントの追加
COMMENT ON TABLE user_privacy_settings IS 'ユーザーのプライバシー設定とデータ共有許可レベル';
COMMENT ON COLUMN user_privacy_settings.share_data IS 'データ共有の基本許可';
COMMENT ON COLUMN user_privacy_settings.share_with_region IS '地域別統計への参加許可';
COMMENT ON COLUMN user_privacy_settings.share_with_age_group IS '年齢層別統計への参加許可';
COMMENT ON COLUMN user_privacy_settings.share_amount_range IS '金額範囲での統計共有許可';
COMMENT ON COLUMN user_privacy_settings.anonymization_level IS '匿名化レベル: none(なし), partial(部分), full(完全)';

COMMENT ON TABLE aggregated_statistics IS '匿名化された集約統計データ';
COMMENT ON COLUMN aggregated_statistics.region IS '地域名（nullの場合は全地域）';
COMMENT ON COLUMN aggregated_statistics.age_group IS '年齢グループ（nullの場合は全年齢）';
COMMENT ON COLUMN aggregated_statistics.category_id IS 'カテゴリID（nullの場合は全カテゴリ）';
COMMENT ON COLUMN aggregated_statistics.month IS '対象月（YYYY-MM形式）';
COMMENT ON COLUMN aggregated_statistics.total_amount IS '対象期間の総支出額';
COMMENT ON COLUMN aggregated_statistics.avg_amount IS '対象期間の平均支出額';
COMMENT ON COLUMN aggregated_statistics.count IS '対象データ件数';