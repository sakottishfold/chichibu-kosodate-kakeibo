#!/bin/bash

# データベースマイグレーション実行スクリプト
# 使用方法: ./run_migrations.sh [database_url]

set -e  # エラー時に停止

# 設定
MIGRATIONS_DIR="$(dirname "$0")"
DATABASE_URL="${1:-$DATABASE_URL}"

if [ -z "$DATABASE_URL" ]; then
    echo "エラー: DATABASE_URLが設定されていません"
    echo "使用方法: $0 [database_url]"
    echo "または環境変数DATABASE_URLを設定してください"
    exit 1
fi

echo "🗃️  データベースマイグレーション開始"
echo "接続先: ${DATABASE_URL:0:30}..."

# マイグレーション実行
echo "📋 001: プライバシー・集約テーブル追加中..."
psql "$DATABASE_URL" -f "$MIGRATIONS_DIR/001_add_privacy_and_aggregation_tables.sql"

echo "📋 002: 既存テーブル改善中..."
psql "$DATABASE_URL" -f "$MIGRATIONS_DIR/002_update_existing_tables.sql"

echo "📋 003: 初期データ投入中..."
psql "$DATABASE_URL" -f "$MIGRATIONS_DIR/003_seed_initial_data.sql"

echo "📋 004: 検証用拡張データ投入中..."
psql "$DATABASE_URL" -f "$MIGRATIONS_DIR/004_enhanced_sample_data.sql"

echo "✅ マイグレーション完了!"
echo ""
echo "🔍 実行結果確認用クエリ:"
echo "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;"
echo ""
echo "🚀 アプリケーションの起動準備が整いました"