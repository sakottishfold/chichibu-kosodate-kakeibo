-- Supabase SQLエディタ用 統合マイグレーションファイル
-- 他のユーザー支出情報活用機能のためのデータベース構造整備
-- 実行日: 2025-01-19

-- ========================================
-- 001: プライバシー・集約テーブル追加
-- ========================================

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
    
    CONSTRAINT unique_user_privacy_settings UNIQUE (user_id)
);

-- 2. 集約統計テーブル
CREATE TABLE IF NOT EXISTS aggregated_statistics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    region TEXT NULL,
    age_group TEXT NULL,
    category_id UUID NULL REFERENCES expense_categories(id) ON DELETE CASCADE,
    month TEXT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    avg_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT valid_month_format CHECK (month ~ '^\d{4}-\d{2}$'),
    CONSTRAINT positive_amounts CHECK (total_amount >= 0 AND avg_amount >= 0),
    CONSTRAINT positive_count CHECK (count >= 0)
);

-- インデックスの作成
CREATE INDEX IF NOT EXISTS idx_user_privacy_settings_user_id ON user_privacy_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_aggregated_statistics_month ON aggregated_statistics(month);
CREATE INDEX IF NOT EXISTS idx_aggregated_statistics_region ON aggregated_statistics(region) WHERE region IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_aggregated_statistics_age_group ON aggregated_statistics(age_group) WHERE age_group IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_aggregated_statistics_lookup ON aggregated_statistics(month, region, age_group, category_id);

-- RLS設定
ALTER TABLE user_privacy_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE aggregated_statistics ENABLE ROW LEVEL SECURITY;

-- RLSポリシー
CREATE POLICY user_privacy_settings_policy ON user_privacy_settings
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY aggregated_statistics_read_policy ON aggregated_statistics
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- ========================================
-- 002: 既存テーブル改善
-- ========================================

-- expense_recordsテーブルのインデックス追加
CREATE INDEX IF NOT EXISTS idx_expense_records_user_id_date ON expense_records(user_id, expense_date);
CREATE INDEX IF NOT EXISTS idx_expense_records_category_date ON expense_records(category_id, expense_date);

-- usersテーブルのインデックス追加
CREATE INDEX IF NOT EXISTS idx_users_area ON users(area) WHERE area IS NOT NULL;

-- 統計関数の作成
CREATE OR REPLACE FUNCTION get_age_group(child_age_months INTEGER)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
    IF child_age_months IS NULL THEN
        RETURN NULL;
    ELSIF child_age_months < 12 THEN
        RETURN '0-1歳';
    ELSIF child_age_months < 24 THEN
        RETURN '1-2歳';
    ELSIF child_age_months < 36 THEN
        RETURN '2-3歳';
    ELSIF child_age_months < 48 THEN
        RETURN '3-4歳';
    ELSIF child_age_months < 60 THEN
        RETURN '4-5歳';
    ELSIF child_age_months < 72 THEN
        RETURN '5-6歳';
    ELSE
        RETURN '6歳以上';
    END IF;
END;
$$;

-- 地域正規化関数
CREATE OR REPLACE FUNCTION normalize_region(region_code TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
    CASE region_code
        WHEN 'chichibu-city' THEN RETURN '秩父市';
        WHEN 'yokoze-town' THEN RETURN '横瀬町';
        WHEN 'minano-town' THEN RETURN '皆野町';
        WHEN 'nagatoro-town' THEN RETURN '長瀞町';
        WHEN 'ogano-town' THEN RETURN '小鹿野町';
        WHEN 'other' THEN RETURN 'その他';
        ELSE RETURN region_code;
    END CASE;
END;
$$;

-- updated_atトリガー関数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- トリガー追加
DROP TRIGGER IF EXISTS update_user_privacy_settings_updated_at ON user_privacy_settings;
CREATE TRIGGER update_user_privacy_settings_updated_at
    BEFORE UPDATE ON user_privacy_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ========================================
-- 003: 初期データ投入
-- ========================================

-- 既存ユーザーのデフォルトプライバシー設定
INSERT INTO user_privacy_settings (user_id, share_data, share_with_region, share_with_age_group, share_amount_range, anonymization_level)
SELECT 
    id as user_id,
    FALSE as share_data,
    FALSE as share_with_region, 
    FALSE as share_with_age_group,
    FALSE as share_amount_range,
    'full' as anonymization_level
FROM users 
WHERE id NOT IN (SELECT user_id FROM user_privacy_settings);

-- テスト用集約統計データ
DO $$
DECLARE
    current_month TEXT;
    last_month TEXT;
BEGIN
    current_month := TO_CHAR(CURRENT_DATE, 'YYYY-MM');
    last_month := TO_CHAR(CURRENT_DATE - INTERVAL '1 month', 'YYYY-MM');
    
    -- 全体統計
    INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
    VALUES 
    (NULL, NULL, NULL, current_month, 250000, 50000, 5),
    (NULL, NULL, NULL, last_month, 230000, 46000, 5);
    
    -- 地域別統計
    INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
    VALUES 
    ('秩父市', NULL, NULL, current_month, 280000, 56000, 5),
    ('横瀬町', NULL, NULL, current_month, 220000, 44000, 5);
    
    -- 年齢グループ別統計
    INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
    VALUES 
    (NULL, '0-1歳', NULL, current_month, 300000, 60000, 5),
    (NULL, '1-2歳', NULL, current_month, 240000, 48000, 5),
    (NULL, '2-3歳', NULL, current_month, 200000, 40000, 5);
END;
$$;

-- 統計情報更新
ANALYZE user_privacy_settings;
ANALYZE aggregated_statistics;

-- 完了メッセージ
DO $$
DECLARE
    privacy_count INTEGER;
    user_count INTEGER;
    stats_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO privacy_count FROM user_privacy_settings;
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO stats_count FROM aggregated_statistics;
    
    RAISE NOTICE '✅ マイグレーション完了:';
    RAISE NOTICE '  ユーザー数: %', user_count;
    RAISE NOTICE '  プライバシー設定: %', privacy_count;
    RAISE NOTICE '  集約統計: %', stats_count;
END;
$$;