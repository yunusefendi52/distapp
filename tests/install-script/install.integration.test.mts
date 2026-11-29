import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { describe, expect, test } from 'vitest'

const repoRoot = resolve(import.meta.dirname, '../..')
const installScript = join(repoRoot, 'public/install.sh')
const dockerDir = join(repoRoot, 'public/docker')

const shouldRunIntegration = process.env.RUN_INSTALL_INTEGRATION === '1'
const dockerComposeAvailable = spawnSync('docker', ['compose', 'version'], { encoding: 'utf8' }).status === 0

async function isHttpReachable(url: string, attempts = 45, delayMs = 2000) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const response = await fetch(url).catch(() => null)
    if (response) {
      console.log(`HTTP reachable: ${url} (attempt ${attempt}/${attempts})`)
      return true
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, delayMs))
  }

  console.log(`HTTP not reachable: ${url} after ${attempts} attempts`)
  return false
}

function runDockerCompose(args: string[], cwd: string, timeout = 180000) {
  const result = spawnSync('docker', ['compose', ...args], {
    cwd,
    encoding: 'utf8',
    timeout,
  })
  console.log(`docker compose ${args.join(' ')} exit code: ${result.status}`)
  if (result.stdout) console.log(result.stdout)
  if (result.stderr) console.log(result.stderr)
  return result
}

describe.skipIf(!shouldRunIntegration || !dockerComposeAvailable)('install.sh integration', () => {
  test('bundled s3 path installs and starts the full DistApp stack', async () => {
    const workDir = mkdtempSync(join(tmpdir(), 'distapp-install-int-'))
    console.log(`Install script integration workDir: ${workDir}`)

    const s3EndpointForHost = 'http://127.0.0.1:5533'
    const s3EndpointForDistAppContainer = 'http://host.docker.internal:5533'
    const distAppEndpoint = 'http://127.0.0.1:3000'
    const inputFile = join(workDir, 'input.txt')
    writeFileSync(inputFile, `adminpass\nn\n${s3EndpointForHost}\n`)

    try {
      const installResult = spawnSync('bash', [installScript], {
        cwd: repoRoot,
        env: {
          ...process.env,
          DISTAPP_INSTALL_INPUT: inputFile,
          DISTAPP_INSTALL_WORKDIR: workDir,
          DISTAPP_INSTALL_BASE_URL: dockerDir,
        },
        encoding: 'utf8',
        timeout: 180000,
      })

      expect(installResult.status, installResult.stdout + installResult.stderr).toBe(0)
      expect(existsSync(join(workDir, 'docker-compose-s3.yml'))).toBe(true)
      expect(existsSync(join(workDir, 'docker-compose.yml'))).toBe(true)
      expect(existsSync(join(workDir, '.env'))).toBe(true)

      const envPath = join(workDir, 'docker-compose.env')
      const envContent = readFileSync(envPath, 'utf8').replace(
        /NUXT_S3_ENDPOINT=.*/g,
        `NUXT_S3_ENDPOINT=${s3EndpointForDistAppContainer}`,
      )
      writeFileSync(envPath, envContent)

      const overridePath = join(workDir, 'docker-compose.override.yml')
      writeFileSync(
        overridePath,
        `services:
  distapp:
    extra_hosts:
      - "host.docker.internal:host-gateway"
`,
      )

      const s3Reachable = await isHttpReachable(s3EndpointForHost)
      expect(s3Reachable).toBe(true)

      console.log('Pulling DistApp docker compose images...')
      const distAppPullResult = runDockerCompose(
        ['-f', 'docker-compose.yml', '-f', 'docker-compose.override.yml', 'pull'],
        workDir,
        300000,
      )
      expect(distAppPullResult.status, distAppPullResult.stdout + distAppPullResult.stderr).toBe(0)

      console.log('Starting DistApp docker compose stack...')
      const distAppStartResult = runDockerCompose(
        ['-f', 'docker-compose.yml', '-f', 'docker-compose.override.yml', 'up', '-d'],
        workDir,
        300000,
      )
      expect(distAppStartResult.status, distAppStartResult.stdout + distAppStartResult.stderr).toBe(0)

      const distAppReachable = await isHttpReachable(distAppEndpoint, 60, 2000)
      console.log(`DistApp reachable on ${distAppEndpoint}: ${distAppReachable}`)
      expect(distAppReachable).toBe(true)
    } finally {
      runDockerCompose(
        ['-f', 'docker-compose.yml', '-f', 'docker-compose.override.yml', 'down', '-v', '--remove-orphans', '--rmi', 'local'],
        workDir,
        180000,
      )
      runDockerCompose(['-f', 'docker-compose-s3.yml', 'down', '-v', '--remove-orphans', '--rmi', 'local'], workDir, 180000)
      rmSync(workDir, { recursive: true, force: true })
    }
  }, 420000)
})
