# Setup Self Hosted

::: tip DistApp Managed
Want to skip the server setup? Use [DistApp Managed](https://distapp.app/) and start distributing your apps right away.
:::

## Prerequisites

- S3. It must be reachable from the end-user devices that upload and download artifacts, either over the internet or your local network. DistApp uses signed URLs.
- Docker installed in your server

## Setup S3

DistApp requires an S3-compatible storage service. It must be reachable from end-user devices that upload and download artifacts (internet or local network), because DistApp uses signed URLs.

- **Have S3 already?** Make sure there is a bucket named `distapp`, then provide its endpoint, region, access key, and secret key during [Setup DistApp](#setup-distapp).
- **Don’t have S3?** The install script can set up a bundled [SeaweedFS](https://github.com/seaweedfs/seaweedfs) S3 service (default port `5733`).

::: warning
The bundled SeaweedFS setup is a bootstrap starting point. Review it for your security and compliance requirements before use.
:::

::: tip
If you happen to use load balancer (i.e nginx) and encounter a **413 (Request Entity Too Large)** error, make sure to configure it to accept request size larger than your package-at least 200MB
:::

## Setup DistApp

Run the install script below and follow the guide to set up S3. By default it creates a `distapp` directory in your current location, downloads the compose configuration there, and tells you the `docker compose` command to run.

```bash
curl -fsSL https://distapp.app/install.sh | bash

# Optional: install into a specific parent directory (creates /opt/distapp)
# DISTAPP_INSTALL_WORKDIR=/opt curl -fsSL https://distapp.app/install.sh | bash
```

Then run the `docker compose` command printed by the script.

Once the containers are running, open [http://localhost:8754](http://localhost:8754) in your browser to access DistApp.
