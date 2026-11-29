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

function getTmpRoot() {
  const tmpRoot = '/tmp'
  if (existsSync(tmpRoot)) return tmpRoot
  return tmpdir()
}

describe.skipIf(!shouldRunIntegration || !dockerComposeAvailable)('install.sh integration', () => {
  test('bundled s3 path installs and starts the full DistApp stack', async () => {
    const workDir = mkdtempSync(join(getTmpRoot(), 'distapp-install-int-'))
    const distappDir = join(workDir, 'distapp')
    console.log(`Install script integration workDir: ${distappDir}`)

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
      expect(existsSync(join(distappDir, 'docker-compose.yml'))).toBe(true)
      expect(existsSync(join(distappDir, 'docker-compose-s3.yml'))).toBe(true)
      expect(existsSync(join(distappDir, 'docker-compose.env'))).toBe(true)

      const envPath = join(distappDir, 'docker-compose.env')
      const envContent = readFileSync(envPath, 'utf8').replace(
        /NUXT_S3_ENDPOINT=.*/g,
        `NUXT_S3_ENDPOINT=${s3EndpointForDistAppContainer}`,
      )
      writeFileSync(envPath, envContent)

      const composePath = join(distappDir, 'docker-compose.yml')
      const composeContent = readFileSync(composePath, 'utf8').replace(
        /services:\s*\n  distapp:/,
        `services:
  distapp:
    extra_hosts:
      - "host.docker.internal:host-gateway"`,
      )
      writeFileSync(composePath, composeContent)

      console.log('Starting docker compose stack from docker-compose.yml...')
      const stackStartResult = runDockerCompose(['-f', 'docker-compose.yml', 'up', '-d'], distappDir, 300000)
      expect(stackStartResult.status, stackStartResult.stdout + stackStartResult.stderr).toBe(0)

      const s3Reachable = await isHttpReachable(s3EndpointForHost)
      expect(s3Reachable).toBe(true)

      const distAppReachable = await isHttpReachable(distAppEndpoint, 60, 2000)
      console.log(`DistApp reachable on ${distAppEndpoint}: ${distAppReachable}`)
      expect(distAppReachable).toBe(true)
    } finally {
      runDockerCompose(['-f', 'docker-compose.yml', 'down', '-v', '--remove-orphans', '--rmi', 'local'], distappDir, 180000)
    }
  }, 420000)
})
