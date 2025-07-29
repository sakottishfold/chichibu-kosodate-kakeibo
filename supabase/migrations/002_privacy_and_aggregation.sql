-- プライバシー設定と統計集約機能の追加
-- 他のユーザー支出情報活用機能のためのテーブル

-- ユーザープライバシー設定テーブル
CREATE TABLE IF NOT EXISTS user_privacy_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    share_data BOOLEAN DEFAULT FALSE, -- 基本データ共有許可
    share_with_region BOOLEAN DEFAULT FALSE, -- 地域別統計参加
    share_with_age_group BOOLEAN DEFAULT FALSE, -- 年齢層別統計参加
    share_amount_range BOOLEAN DEFAULT FALSE, -- 金額範囲での共有
    anonymization_level TEXT DEFAULT 'full' CHECK (anonymization_level IN ('none', 'partial', 'full')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- RLS有効化
ALTER TABLE user_privacy_settings ENABLE ROW LEVEL SECURITY;

-- ユーザーは自分のプライバシー設定のみアクセス可能
CREATE POLICY "Users can view own privacy settings" ON user_privacy_settings
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own privacy settings" ON user_privacy_settings
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own privacy settings" ON user_privacy_settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 集約統計テーブル
CREATE TABLE IF NOT EXISTS aggregated_statistics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    region TEXT, -- 地域名（NULLは全地域）
    age_group TEXT, -- 年齢グループ（NULLは全年齢）
    category_id UUID REFERENCES expense_categories(id), -- カテゴリID（NULLは全カテゴリ）
    month TEXT NOT NULL, -- YYYY-MM形式
    total_amount DECIMAL(15,2) NOT NULL, -- 総額
    avg_amount DECIMAL(15,2) NOT NULL, -- 平均額
    count INTEGER NOT NULL, -- データ件数
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(region, age_group, category_id, month)
);

-- RLS有効化（統計データは誰でも閲覧可能）
ALTER TABLE aggregated_statistics ENABLE ROW LEVEL SECURITY;

-- 統計データは誰でも閲覧可能
CREATE POLICY "Statistics are publicly readable" ON aggregated_statistics
    FOR SELECT USING (true);

-- 統計データの挿入・更新は管理者のみ
CREATE POLICY "Admins can manage statistics" ON aggregated_statistics
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.email LIKE '%admin%'
        )
    );

-- インデックス作成
CREATE INDEX IF NOT EXISTS idx_privacy_settings_user_id ON user_privacy_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_aggregated_stats_month ON aggregated_statistics(month);
CREATE INDEX IF NOT EXISTS idx_aggregated_stats_region ON aggregated_statistics(region);
CREATE INDEX IF NOT EXISTS idx_aggregated_stats_age_group ON aggregated_statistics(age_group);
CREATE INDEX IF NOT EXISTS idx_aggregated_stats_category ON aggregated_statistics(category_id);
CREATE INDEX IF NOT EXISTS idx_aggregated_stats_composite ON aggregated_statistics(region, age_group, category_id, month);

-- updated_atトリガーを設定
CREATE TRIGGER update_privacy_settings_updated_at 
    BEFORE UPDATE ON user_privacy_settings 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 月次支出サマリービュー（マテリアライズド）
CREATE MATERIALIZED VIEW IF NOT EXISTS monthly_expense_summary AS
SELECT 
    user_id,
    DATE_TRUNC('month', expense_date) AS month,
    category_id,
    SUM(amount) AS total_amount,
    AVG(amount) AS avg_amount,
    COUNT(*) AS count,
    MIN(amount) AS min_amount,
    MAX(amount) AS max_amount
FROM expense_records 
GROUP BY user_id, DATE_TRUNC('month', expense_date), category_id;

-- インデックス作成
CREATE INDEX IF NOT EXISTS idx_monthly_summary_user_month ON monthly_expense_summary(user_id, month);
CREATE INDEX IF NOT EXISTS idx_monthly_summary_category ON monthly_expense_summary(category_id);

-- 統計計算用関数
CREATE OR REPLACE FUNCTION calculate_age_group(birth_date DATE)
RETURNS TEXT AS $$
DECLARE
    age_months INTEGER;
BEGIN
    IF birth_date IS NULL THEN
        RETURN NULL;
    END IF;
    
    age_months := EXTRACT(YEAR FROM AGE(birth_date)) * 12 + EXTRACT(MONTH FROM AGE(birth_date));
    
    CASE 
        WHEN age_months < 12 THEN RETURN '0-1歳';
        WHEN age_months < 24 THEN RETURN '1-2歳';
        WHEN age_months < 36 THEN RETURN '2-3歳';
        WHEN age_months < 48 THEN RETURN '3-4歳';
        WHEN age_months < 60 THEN RETURN '4-5歳';
        WHEN age_months < 72 THEN RETURN '5-6歳';
        ELSE RETURN '6歳以上';
    END CASE;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- プライバシー保護を考慮した統計生成関数
CREATE OR REPLACE FUNCTION generate_anonymized_statistics(target_month TEXT DEFAULT TO_CHAR(CURRENT_DATE, 'YYYY-MM'))
RETURNS INTEGER AS $$
DECLARE
    processed_count INTEGER := 0;
    min_records INTEGER := 5; -- プライバシー保護のための最小レコード数
BEGIN
    -- 既存の統計データを削除（対象月のみ）
    DELETE FROM aggregated_statistics WHERE month = target_month;
    
    -- 全体統計（プライバシー設定に関係なく、最小件数を満たす場合のみ）
    WITH overall_stats AS (
        SELECT 
            COUNT(*) as record_count,
            SUM(er.amount) as total_amount,
            AVG(er.amount) as avg_amount
        FROM expense_records er
        JOIN users u ON er.user_id = u.id
        WHERE TO_CHAR(er.expense_date, 'YYYY-MM') = target_month
    )
    INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
    SELECT 
        NULL, NULL, NULL, target_month, total_amount, avg_amount, record_count
    FROM overall_stats 
    WHERE record_count >= min_records;
    
    GET DIAGNOSTICS processed_count = ROW_COUNT;
    
    RETURN processed_count;
END;
$$ LANGUAGE plpgsql;

-- デフォルトのプライバシー設定を既存ユーザーに追加する関数
CREATE OR REPLACE FUNCTION ensure_privacy_settings()
RETURNS INTEGER AS $$
DECLARE
    inserted_count INTEGER;
BEGIN
    INSERT INTO user_privacy_settings (user_id, share_data, share_with_region, share_with_age_group, share_amount_range, anonymization_level)
    SELECT 
        id as user_id,
        FALSE as share_data,
        FALSE as share_with_region, 
        FALSE as share_with_age_group,
        FALSE as share_amount_range,
        'full' as anonymization_level
    FROM users 
    WHERE id NOT IN (SELECT user_id FROM user_privacy_settings)
    ON CONFLICT (user_id) DO NOTHING;
    
    GET DIAGNOSTICS inserted_count = ROW_COUNT;
    RETURN inserted_count;
END;
$$ LANGUAGE plpgsql;