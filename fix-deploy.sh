#!/bin/bash
# Script sửa lỗi deploy CAp_01

echo "=== FIX CAP-01 DEPLOYMENT ==="

# 1. Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "❌ Cần chạy với sudo: sudo bash fix-deploy.sh"
    exit 1
fi

# 2. Check directory exists
if [ ! -d "/var/www/cap01" ]; then
    echo "❌ Thư mục /var/www/cap01 không tồn tại"
    exit 1
fi

# 3. Backup current config
echo "📦 Backup nginx config..."
cp /etc/nginx/sites-enabled/* /root/nginx-backup-$(date +%Y%m%d-%H%M%S)/ 2>/dev/null || true

# 4. Create nginx config
echo "📝 Tạo nginx config..."
cat > /etc/nginx/sites-available/cap01 << 'EOF'
server {
    listen 80;
    server_name app.hochungkhoi.site;
    
    include /etc/nginx/mime.types;
    
    location /cap-01/ {
        alias /var/www/cap01/dist/;
        index index.html;
        try_files $uri $uri/ /cap-01/index.html;
        
        location ~* \.(js|mjs)$ {
            types {
                application/javascript js mjs;
            }
        }
    }
    
    location = /cap-01 {
        return 301 /cap-01/;
    }
}
EOF

# 5. Enable site
ln -sf /etc/nginx/sites-available/cap01 /etc/nginx/sites-enabled/cap01

# 6. Test nginx config
echo "🧪 Test nginx config..."
nginx -t

if [ $? -eq 0 ]; then
    echo "✅ Nginx config OK"
    
    # 7. Reload nginx
    echo "🔄 Reload nginx..."
    systemctl reload nginx
    
    echo ""
    echo "=== HOÀN TẤT ==="
    echo "Kiểm tra: https://app.hochungkhoi.site/cap-01/"
else
    echo "❌ Nginx config lỗi! Không reload."
    exit 1
fi
