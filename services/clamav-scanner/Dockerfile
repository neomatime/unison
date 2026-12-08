FROM clamav/clamav:stable
USER root
RUN apk add --no-cache nodejs netcat-openbsd \
 && printf 'TCPSocket 3310\nTCPAddr 127.0.0.1\nStreamMaxLength 60M\nMaxFileSize 60M\nConcurrentDatabaseReload no\n' >> /etc/clamav/clamd.conf
WORKDIR /app
COPY protocol.mjs server.mjs start.sh ./
RUN sed -i 's/\r$//' start.sh && chmod +x start.sh
EXPOSE 8080
ENTRYPOINT ["/app/start.sh"]
