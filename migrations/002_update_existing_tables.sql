-- 既存テーブルの改善とインデックス追加
-- 実行日: 2025-01-19

-- expense_recordsテーブルの改善
-- is_anonymousフィールドが既に存在することを確認し、必要に応じて追加
DO $$
BEGIN
    -- is_anonymousカラムが存在しない場合のみ追加
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expense_records' 
        AND column_name = 'is_anonymous'
    ) THEN
        ALTER TABLE expense_records ADD COLUMN is_anonymous BOOLEAN NOT NULL DEFAULT FALSE;
    END IF;
END$$;

-- パフォーマンス向上のためのインデックス追加
CREATE INDEX IF NOT EXISTS idx_expense_records_user_id_date ON expense_records(user_id, expense_date);
CREATE INDEX IF NOT EXISTS idx_expense_records_category_date ON expense_records(category_id, expense_date);
CREATE INDEX IF NOT EXISTS idx_expense_records_date_month ON expense_records(DATE_TRUNC('month', expense_date::date));
CREATE INDEX IF NOT EXISTS idx_expense_records_child_age ON expense_records(child_age_months) WHERE child_age_months IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_expense_records_anonymous ON expense_records(is_anonymous);

-- usersテーブルのインデックス改善
CREATE INDEX IF NOT EXISTS idx_users_area ON users(area) WHERE area IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_child_birth ON users(child_birth_year_month) WHERE child_birth_year_month IS NOT NULL;

-- expense_categoriesテーブルのインデックス改善
CREATE INDEX IF NOT EXISTS idx_expense_categories_active ON expense_categories(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_expense_categories_parent ON expense_categories(parent_category_id) WHERE parent_category_id IS NOT NULL;

-- データ整合性のためのチェック制約追加
-- expense_recordsテーブル
DO $$
BEGIN
    -- 金額の妥当性チェック
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.check_constraints
        WHERE constraint_name = 'expense_records_amount_positive'
    ) THEN
        ALTER TABLE expense_records ADD CONSTRAINT expense_records_amount_positive CHECK (amount > 0);
    END IF;
    
    -- 子供の年齢の妥当性チェック
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.check_constraints
        WHERE constraint_name = 'expense_records_child_age_valid'
    ) THEN
        ALTER TABLE expense_records ADD CONSTRAINT expense_records_child_age_valid 
        CHECK (child_age_months IS NULL OR (child_age_months >= 0 AND child_age_months <= 300));
    END IF;
END$$;

-- 統計計算の高速化のためのマテリアライズドビュー
CREATE MATERIALIZED VIEW IF NOT EXISTS monthly_expense_summary AS
SELECT 
    user_id,
    DATE_TRUNC('month', expense_date::date) as month,
    COUNT(*) as expense_count,
    SUM(amount) as total_amount,
    AVG(amount) as avg_amount,
    users.area,
    users.child_birth_year_month
FROM expense_records
JOIN users ON expense_records.user_id = users.id
WHERE expense_date IS NOT NULL
GROUP BY user_id, DATE_TRUNC('month', expense_date::date), users.area, users.child_birth_year_month;

-- マテリアライズドビューのインデックス
CREATE INDEX IF NOT EXISTS idx_monthly_expense_summary_month ON monthly_expense_summary(month);
CREATE INDEX IF NOT EXISTS idx_monthly_expense_summary_area ON monthly_expense_summary(area) WHERE area IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_monthly_expense_summary_user_month ON monthly_expense_summary(user_id, month);

-- マテリアライズドビューの更新関数
CREATE OR REPLACE FUNCTION refresh_monthly_expense_summary()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY monthly_expense_summary;
    -- ログ出力（デバッグ用）
    RAISE NOTICE 'Monthly expense summary refreshed at %', NOW();
END;
$$;

-- 自動更新のためのトリガー関数
CREATE OR REPLACE FUNCTION trigger_refresh_monthly_summary()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    -- 非同期でマテリアライズドビューを更新
    PERFORM pg_notify('refresh_summary', 'expense_records_changed');
    RETURN COALESCE(NEW, OLD);
END;
$$;

-- expense_recordsの変更時にマテリアライズドビューを更新するトリガー
DROP TRIGGER IF EXISTS expense_records_summary_refresh ON expense_records;
CREATE TRIGGER expense_records_summary_refresh
    AFTER INSERT OR UPDATE OR DELETE ON expense_records
    FOR EACH STATEMENT
    EXECUTE FUNCTION trigger_refresh_monthly_summary();

-- usersテーブルの変更時にもマテリアライズドビューを更新
DROP TRIGGER IF EXISTS users_summary_refresh ON users;
CREATE TRIGGER users_summary_refresh
    AFTER UPDATE OF area, child_birth_year_month ON users
    FOR EACH STATEMENT
    EXECUTE FUNCTION trigger_refresh_monthly_summary();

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

-- コメント追加
COMMENT ON MATERIALIZED VIEW monthly_expense_summary IS '月別支出サマリー（パフォーマンス向上のため）';
COMMENT ON FUNCTION get_age_group(INTEGER) IS '子供の月齢から年齢グループを取得';
COMMENT ON FUNCTION normalize_region(TEXT) IS '地域コードを表示名に正規化';
COMMENT ON FUNCTION refresh_monthly_expense_summary() IS '月別支出サマリーの手動更新';

-- 初回のマテリアライズドビュー更新
SELECT refresh_monthly_expense_summary();