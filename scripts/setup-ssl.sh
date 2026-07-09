#!/bin/bash
# ============================================
# SSL 证书配置 (Let's Encrypt + Certbot)
# 执行方式: bash scripts/setup-ssl.sh your-domain.com
# ============================================

set -e

DOMAIN=${1:-your-domain.com}

echo "========================================="
echo " SSL 证书配置 - $DOMAIN"
echo "========================================="

# 安装 Certbot
yum install -y certbot python3-certbot-nginx

# 申请证书
certbot --nginx -d $DOMAIN --non-interactive --agree-tos --email admin@$DOMAIN

# 配置自动续期（每天检查，过期前30天自动续）
echo "0 3 * * * root certbot renew --quiet --post-hook 'nginx -s reload'" > /etc/cron.d/certbot-renew

# 验证自动续期
certbot renew --dry-run

echo ""
echo "========================================="
echo " SSL 证书配置完成!"
echo "========================================="
echo ""
echo "证书路径: /etc/letsencrypt/live/$DOMAIN/"
echo "自动续期: 已配置 (每天3AM检查)"
echo ""
