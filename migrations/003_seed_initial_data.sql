-- 初期データとテスト用データの投入
-- 実行日: 2025-01-19

-- デフォルトのプライバシー設定を既存ユーザーに追加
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

-- テスト用の匿名化統計データ（開発・デモ用）
-- 注意：本番環境では実際の集約処理で生成されるため、このデータは削除すること

DO $$
DECLARE
    current_month TEXT;
    last_month TEXT;
BEGIN
    -- 現在月と先月の文字列を取得
    current_month := TO_CHAR(CURRENT_DATE, 'YYYY-MM');
    last_month := TO_CHAR(CURRENT_DATE - INTERVAL '1 month', 'YYYY-MM');
    
    -- 全体統計（現在月）
    INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
    VALUES 
    (NULL, NULL, NULL, current_month, 250000, 50000, 5),
    (NULL, NULL, NULL, last_month, 230000, 46000, 5);
    
    -- 地域別統計（サンプル）
    INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
    VALUES 
    ('秩父市', NULL, NULL, current_month, 280000, 56000, 5),
    ('秩父市', NULL, NULL, last_month, 260000, 52000, 5),
    ('横瀬町', NULL, NULL, current_month, 220000, 44000, 5),
    ('横瀬町', NULL, NULL, last_month, 200000, 40000, 5);
    
    -- 年齢グループ別統計（サンプル）
    INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
    VALUES 
    (NULL, '0-1歳', NULL, current_month, 300000, 60000, 5),
    (NULL, '0-1歳', NULL, last_month, 280000, 56000, 5),
    (NULL, '1-2歳', NULL, current_month, 240000, 48000, 5),
    (NULL, '1-2歳', NULL, last_month, 220000, 44000, 5),
    (NULL, '2-3歳', NULL, current_month, 200000, 40000, 5),
    (NULL, '2-3歳', NULL, last_month, 180000, 36000, 5);
    
    -- カテゴリ別統計（既存のカテゴリがある場合）
    INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
    SELECT 
        NULL as region,
        NULL as age_group,
        ec.id as category_id,
        current_month,
        CASE 
            WHEN ec.name LIKE '%食%' THEN 80000
            WHEN ec.name LIKE '%衣%' THEN 30000
            WHEN ec.name LIKE '%医%' OR ec.name LIKE '%健%' THEN 25000
            WHEN ec.name LIKE '%教%' OR ec.name LIKE '%学%' THEN 40000
            WHEN ec.name LIKE '%交通%' OR ec.name LIKE '%車%' THEN 35000
            ELSE 20000
        END as total_amount,
        CASE 
            WHEN ec.name LIKE '%食%' THEN 16000
            WHEN ec.name LIKE '%衣%' THEN 6000
            WHEN ec.name LIKE '%医%' OR ec.name LIKE '%健%' THEN 5000
            WHEN ec.name LIKE '%教%' OR ec.name LIKE '%学%' THEN 8000
            WHEN ec.name LIKE '%交通%' OR ec.name LIKE '%車%' THEN 7000
            ELSE 4000
        END as avg_amount,
        5 as count
    FROM expense_categories ec
    WHERE ec.is_active = TRUE
    AND ec.parent_category_id IS NULL  -- 親カテゴリのみ
    LIMIT 10;  -- 最大10カテゴリ
    
    RAISE NOTICE 'テスト用統計データを挿入しました（現在月: %、先月: %）', current_month, last_month;
END;
$$;

-- インデックスの統計情報を更新
ANALYZE user_privacy_settings;
ANALYZE aggregated_statistics;
ANALYZE expense_records;
ANALYZE users;

-- マテリアライズドビューを初期化
REFRESH MATERIALIZED VIEW monthly_expense_summary;

-- データベースの整合性チェック
DO $$
DECLARE
    privacy_count INTEGER;
    user_count INTEGER;
    stats_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO privacy_count FROM user_privacy_settings;
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO stats_count FROM aggregated_statistics;
    
    RAISE NOTICE 'データベース初期化完了:';
    RAISE NOTICE '  ユーザー数: %', user_count;
    RAISE NOTICE '  プライバシー設定: %', privacy_count;
    RAISE NOTICE '  集約統計: %', stats_count;
    
    IF privacy_count != user_count THEN
        RAISE WARNING 'プライバシー設定とユーザー数が一致しません';
    END IF;
    
    IF stats_count = 0 THEN
        RAISE WARNING '集約統計データがありません';
    END IF;
END;
$$;