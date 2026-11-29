# Setup Self Hosted

## Prerequisites

- S3. It must be reachable from the end-user devices that upload and download artifacts, either over the internet or your local network. DistApp uses signed URLs.
- Docker installed in your server

## Setup S3

You can use any Amazon S3-compatible service, such as Cloudflare R2, AWS S3, or a self-hosted option. DistApp uses signed URLs, so the S3 endpoint must be reachable from the end-user devices that upload and download artifacts, either over the internet or your local network.

If you already have a running S3 service, make sure there is a bucket named `distapp` and create an access key and secret key; you'll use them in [Setup DistApp](#setup-distapp).

If you want to self-host S3 with SeaweedFS, use the sample compose file below as a bootstrap starting point. Download it, create a `.env` file with your S3 credentials, then start it.

```bash
curl -fsSL https://distapp.app/docker/docker-compose-s3.yml -o docker-compose-s3.yml

cat > .env <<'ENV'
S3_ACCESS_KEY_ID=your-access-key
S3_SECRET_ACCESS_KEY=your-secret-key
ENV

docker compose -f docker-compose-s3.yml up -d
```

Use the same access key, secret key, and endpoint when configuring DistApp:
```bash
NUXT_S3_ENDPOINT=http://localhost:5533
NUXT_S3_ACCESS_KEY_ID=your-access-key
NUXT_S3_SECRET_ACCESS_KEY=your-secret-key
```

Make sure the S3 endpoint is reachable from the end-user devices that upload and download artifacts, whether they are on the internet or your local network. Configure SSL/TLS as needed for your setup, such as through a load balancer or reverse proxy.

::: warning
This SeaweedFS compose file is a bootstrap suggestion. Review and follow your own security and compliance requirements before using it in production.
:::

::: tip
If you happen to use load balancer (i.e nginx) and encounter a **413 (Request Entity Too Large)** error, make sure to configure it to accept request size larger than your package-at least 200MB
:::

## Setup DistApp

First, create a diretory to store all the configurations

``` bash
mkdir -p distapp && cd distapp
```

And then run script below and follow the guide to setup S3

```bash
curl -fsSL https://distapp.app/install.sh | bash
```

Then you can run DistApp

```bash
docker compose up -d
```

Now you can access it in http://localhost:3000.

The default port is 3000, you can change the host port (left side) in docker-compose.yml. Example port 5173:

```yaml
ports:
    - 3000:3000 -> 5173:3000
```
