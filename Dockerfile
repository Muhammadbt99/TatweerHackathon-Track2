# Qadimoon on one small server: the app's files, the Visitor Board, and local businesses, all from serve.py.
# Node is here only to bring the train times up to date from Etihad Rail's feed, as the GitHub Pages build does.
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip && rm -rf /var/lib/apt/lists/*
# Ask about Liwa (guide.py) talks to Claude through Anthropic's SDK; the rest of serve.py needs nothing beyond Python
RUN pip3 install --no-cache-dir --break-system-packages anthropic
WORKDIR /app
COPY . .
RUN useradd --system --home /app qadimoon && mkdir /data && chown qadimoon /data data/stations.json
USER qadimoon
EXPOSE 8000
# the visits, the listings and their photos: keep /data on the host
VOLUME /data
CMD ["sh", "deploy/start.sh"]
