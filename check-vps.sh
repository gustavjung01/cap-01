#!/bin/bash
# Script kiểm tra nhanh trên VPS

echo "=== CHECK CAP-01 DEPLOYMENT ==="
echo ""

echo "1. Check index.html assets path:"
grep -o 'src="[^"]*"' /var/www/cap01/index.html 2>/dev/null | head -5 || echo "   File not found!"

echo ""
echo "2. Check if JS files exist:"
ls -la /var/www/cap01/assets/*.js 2>/dev/null | head -3 || echo "   No JS files!"

echo ""
echo "3. Check nginx config for cap-01:"
grep -A5 "location.*cap-01" /etc/nginx/sites-enabled/* 2>/dev/null || echo "   Config not found!"

echo ""
echo "4. Check nginx error log:"
tail -5 /var/log/nginx/error.log 2>/dev/null || echo "   No access to log"

echo ""
echo "=== END ==="
