location = /qianshan { return 308 https://150.158.83.85/qianshan/; }
location ^~ /qianshan/api/ {
    client_max_body_size 3m;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header Host $http_host;
    proxy_set_header Connection "";
    proxy_pass http://127.0.0.1:4207;
    proxy_http_version 1.1;
    proxy_read_timeout 20s;
}
location ^~ /qianshan/ {
    root /opt/qianshan/current;
    index index.html;
    types {
        text/html html;
        text/css css;
        text/javascript mjs;
        image/svg+xml svg;
        image/webp webp;
        audio/mpeg mp3;
        application/json json;
    }
    add_header X-Content-Type-Options nosniff always;
    add_header Cache-Control "no-cache";
    add_header Content-Security-Policy "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; style-src 'self' 'unsafe-inline'; form-action 'self'" always;
}
