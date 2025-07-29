-- 検証用の拡張サンプルデータ
-- 実行日: 2025-01-19
-- 注意：このファイルは開発・検証用です。本番環境では使用しないでください。

-- より多様な統計データを追加（検証用）
DO $$
DECLARE
    current_month TEXT;
    last_month TEXT;
    two_months_ago TEXT;
    three_months_ago TEXT;
    regions TEXT[] := ARRAY['秩父市', '横瀬町', '皆野町', '長瀞町', '小鹿野町'];
    age_groups TEXT[] := ARRAY['0-1歳', '1-2歳', '2-3歳', '3-4歳', '4-5歳', '5-6歳'];
    r TEXT;
    ag TEXT;
    i INTEGER;
BEGIN
    -- 月の文字列を取得
    current_month := TO_CHAR(CURRENT_DATE, 'YYYY-MM');
    last_month := TO_CHAR(CURRENT_DATE - INTERVAL '1 month', 'YYYY-MM');
    two_months_ago := TO_CHAR(CURRENT_DATE - INTERVAL '2 months', 'YYYY-MM');
    three_months_ago := TO_CHAR(CURRENT_DATE - INTERVAL '3 months', 'YYYY-MM');
    
    RAISE NOTICE '検証用データ生成開始: %, %, %, %', current_month, last_month, two_months_ago, three_months_ago;
    
    -- 地域別統計（複数月）
    FOREACH r IN ARRAY regions LOOP
        FOR i IN 0..3 LOOP
            INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
            VALUES (
                r,
                NULL,
                NULL,
                CASE 
                    WHEN i = 0 THEN current_month
                    WHEN i = 1 THEN last_month
                    WHEN i = 2 THEN two_months_ago
                    ELSE three_months_ago
                END,
                (200000 + (EXTRACT(epoch FROM NOW()) * 100)::INTEGER % 150000), -- ランダムな総額
                (40000 + (EXTRACT(epoch FROM NOW()) * 100)::INTEGER % 30000),   -- ランダムな平均額
                5 + (EXTRACT(epoch FROM NOW())::INTEGER % 10) -- 5-14件のデータ数
            );
        END LOOP;
    END LOOP;
    
    -- 年齢グループ別統計（複数月）
    FOREACH ag IN ARRAY age_groups LOOP
        FOR i IN 0..3 LOOP
            INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
            VALUES (
                NULL,
                ag,
                NULL,
                CASE 
                    WHEN i = 0 THEN current_month
                    WHEN i = 1 THEN last_month
                    WHEN i = 2 THEN two_months_ago
                    ELSE three_months_ago
                END,
                (150000 + (ASCII(ag) * 1000) + (i * 5000)), -- 年齢と月に基づく総額
                (30000 + (ASCII(ag) * 200) + (i * 1000)),   -- 年齢と月に基づく平均額
                6 + (ASCII(ag) % 5) -- 6-10件のデータ数
            );
        END LOOP;
    END LOOP;
    
    -- 地域×年齢グループのクロス統計（現在月・先月のみ）
    FOREACH r IN ARRAY regions LOOP
        FOREACH ag IN ARRAY age_groups LOOP
            -- 現在月
            INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
            VALUES (
                r,
                ag,
                NULL,
                current_month,
                (100000 + (ASCII(r) * 500) + (ASCII(ag) * 300)), -- 地域と年齢に基づく総額
                (20000 + (ASCII(r) * 100) + (ASCII(ag) * 60)),   -- 地域と年齢に基づく平均額
                5 + (ASCII(r) % 3) + (ASCII(ag) % 3) -- 5-10件のデータ数
            );
            
            -- 先月
            INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
            VALUES (
                r,
                ag,
                NULL,
                last_month,
                (95000 + (ASCII(r) * 500) + (ASCII(ag) * 300)), -- 先月は少し少なめ
                (19000 + (ASCII(r) * 100) + (ASCII(ag) * 60)),
                5 + (ASCII(r) % 3) + (ASCII(ag) % 3)
            );
        END LOOP;
    END LOOP;
    
    RAISE NOTICE '地域×年齢グループ統計データを生成しました';
END;
$$;

-- カテゴリ別統計の拡張（複数月）
DO $$
DECLARE
    category_record RECORD;
    current_month TEXT;
    last_month TEXT;
    two_months_ago TEXT;
    three_months_ago TEXT;
    i INTEGER;
    base_amount INTEGER;
    base_avg INTEGER;
BEGIN
    -- 月の文字列を取得
    current_month := TO_CHAR(CURRENT_DATE, 'YYYY-MM');
    last_month := TO_CHAR(CURRENT_DATE - INTERVAL '1 month', 'YYYY-MM');
    two_months_ago := TO_CHAR(CURRENT_DATE - INTERVAL '2 months', 'YYYY-MM');
    three_months_ago := TO_CHAR(CURRENT_DATE - INTERVAL '3 months', 'YYYY-MM');
    
    -- 各カテゴリについて複数月のデータを生成
    FOR category_record IN 
        SELECT id, name FROM expense_categories 
        WHERE is_active = TRUE AND parent_category_id IS NULL
        LIMIT 15  -- 最大15カテゴリ
    LOOP
        -- カテゴリ名に基づく基本金額を設定
        base_amount := CASE 
            WHEN category_record.name LIKE '%食%' THEN 80000
            WHEN category_record.name LIKE '%衣%' THEN 30000
            WHEN category_record.name LIKE '%住%' THEN 60000
            WHEN category_record.name LIKE '%医%' OR category_record.name LIKE '%健%' THEN 25000
            WHEN category_record.name LIKE '%教%' OR category_record.name LIKE '%学%' THEN 40000
            WHEN category_record.name LIKE '%交通%' OR category_record.name LIKE '%車%' THEN 35000
            WHEN category_record.name LIKE '%娯%' OR category_record.name LIKE '%レジャー%' THEN 45000
            WHEN category_record.name LIKE '%光熱%' THEN 25000
            WHEN category_record.name LIKE '%通信%' THEN 15000
            ELSE 20000
        END;
        
        base_avg := base_amount / 5;
        
        -- 4ヶ月分のデータを生成
        FOR i IN 0..3 LOOP
            INSERT INTO aggregated_statistics (region, age_group, category_id, month, total_amount, avg_amount, count)
            VALUES (
                NULL,
                NULL,
                category_record.id,
                CASE 
                    WHEN i = 0 THEN current_month
                    WHEN i = 1 THEN last_month
                    WHEN i = 2 THEN two_months_ago
                    ELSE three_months_ago
                END,
                base_amount + (i * 2000) + ((EXTRACT(epoch FROM NOW())::INTEGER + ASCII(category_record.name)) % 10000), -- 月ごとの変動
                base_avg + (i * 400) + ((EXTRACT(epoch FROM NOW())::INTEGER + ASCII(category_record.name)) % 2000),
                5 + ((EXTRACT(epoch FROM NOW())::INTEGER + ASCII(category_record.name)) % 8) -- 5-12件
            );
        END LOOP;
    END LOOP;
    
    RAISE NOTICE 'カテゴリ別統計データ（4ヶ月分）を生成しました';
END;
$$;

-- 検証用ユーザーデータの追加（テスト専用）
-- 注意：実際のユーザーデータではなく、テスト用の匿名データです
DO $$
DECLARE
    test_user_ids UUID[] := ARRAY[
        'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        'f47ac10b-58cc-4372-a567-0e02b2c3d480',
        'f47ac10b-58cc-4372-a567-0e02b2c3d481'
    ];
    regions TEXT[] := ARRAY['秩父市', '横瀬町', '皆野町'];
    user_id UUID;
    region TEXT;
    i INTEGER := 1;
BEGIN
    -- テスト用ユーザーがusersテーブルに存在するかチェック
    FOREACH user_id IN ARRAY test_user_ids LOOP
        -- usersテーブルにテストユーザーが存在しない場合は追加
        IF NOT EXISTS (SELECT 1 FROM users WHERE id = user_id) THEN
            INSERT INTO users (id, email, display_name, region, child_birth_date, created_at, updated_at)
            VALUES (
                user_id,
                'test' || i || '@example.com',
                'テストユーザー' || i,
                regions[i],
                CURRENT_DATE - INTERVAL '2 years' + (i * INTERVAL '6 months'),
                NOW(),
                NOW()
            );
            
            RAISE NOTICE 'テストユーザー%を作成しました: %', i, user_id;
        END IF;
        
        -- プライバシー設定をより現実的に設定
        INSERT INTO user_privacy_settings (user_id, share_data, share_with_region, share_with_age_group, share_amount_range, anonymization_level)
        VALUES (
            user_id,
            CASE WHEN i = 1 THEN TRUE ELSE FALSE END,  -- 1人目は共有許可
            CASE WHEN i <= 2 THEN TRUE ELSE FALSE END, -- 2人目まで地域共有許可
            TRUE, -- 全員年齢グループ共有許可
            CASE WHEN i = 1 THEN TRUE ELSE FALSE END,  -- 1人目は金額範囲共有許可
            CASE WHEN i = 1 THEN 'partial' ELSE 'full' END -- 1人目は部分匿名化
        )
        ON CONFLICT (user_id) DO UPDATE SET
            share_data = EXCLUDED.share_data,
            share_with_region = EXCLUDED.share_with_region,
            share_with_age_group = EXCLUDED.share_with_age_group,
            share_amount_range = EXCLUDED.share_amount_range,
            anonymization_level = EXCLUDED.anonymization_level,
            updated_at = NOW();
        
        i := i + 1;
    END LOOP;
    
    RAISE NOTICE 'テストユーザーのプライバシー設定を更新しました';
END;
$$;

-- データの一貫性チェック
DO $$
DECLARE
    total_stats INTEGER;
    unique_months INTEGER;
    unique_regions INTEGER;
    unique_age_groups INTEGER;
    unique_categories INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_stats FROM aggregated_statistics;
    SELECT COUNT(DISTINCT month) INTO unique_months FROM aggregated_statistics;
    SELECT COUNT(DISTINCT region) INTO unique_regions FROM aggregated_statistics WHERE region IS NOT NULL;
    SELECT COUNT(DISTINCT age_group) INTO unique_age_groups FROM aggregated_statistics WHERE age_group IS NOT NULL;
    SELECT COUNT(DISTINCT category_id) INTO unique_categories FROM aggregated_statistics WHERE category_id IS NOT NULL;
    
    RAISE NOTICE '=== 検証用データ生成完了 ===';
    RAISE NOTICE '総統計レコード数: %', total_stats;
    RAISE NOTICE 'ユニーク月数: %', unique_months;
    RAISE NOTICE 'ユニーク地域数: %', unique_regions;
    RAISE NOTICE 'ユニーク年齢グループ数: %', unique_age_groups;
    RAISE NOTICE 'ユニークカテゴリ数: %', unique_categories;
    
    IF total_stats < 50 THEN
        RAISE WARNING '統計データが少なすぎます（50件未満）';
    END IF;
    
    IF unique_months < 3 THEN
        RAISE WARNING '月データが少なすぎます（3ヶ月未満）';
    END IF;
END;
$$;

-- インデックスの統計情報を更新
ANALYZE aggregated_statistics;
ANALYZE user_privacy_settings;
ANALYZE users;

-- 検証用クエリの実行例を表示
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '=== 検証用クエリ例 ===';
    RAISE NOTICE '1. 月別統計: SELECT month, COUNT(*) FROM aggregated_statistics GROUP BY month ORDER BY month;';
    RAISE NOTICE '2. 地域別統計: SELECT region, COUNT(*) FROM aggregated_statistics WHERE region IS NOT NULL GROUP BY region;';
    RAISE NOTICE '3. 年齢別統計: SELECT age_group, COUNT(*) FROM aggregated_statistics WHERE age_group IS NOT NULL GROUP BY age_group;';
    RAISE NOTICE '4. カテゴリ別統計: SELECT COUNT(*) FROM aggregated_statistics WHERE category_id IS NOT NULL;';
    RAISE NOTICE '5. プライバシー設定: SELECT anonymization_level, COUNT(*) FROM user_privacy_settings GROUP BY anonymization_level;';
END;
$$;