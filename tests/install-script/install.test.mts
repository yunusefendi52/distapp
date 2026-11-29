import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { describe, expect, test } from 'vitest'

const repoRoot = resolve(import.meta.dirname, '../..')
const installScript = join(repoRoot, 'public/install.sh')
const dockerDir = join(repoRoot, 'public/docker')

function runInstall(input: string) {
  const workDir = mkdtempSync(join(tmpdir(), 'distapp-install-'))
  console.log('workDir:', workDir)
  const inputFile = join(workDir, 'input.txt')
  writeFileSync(inputFile, input)
  const composeLog = join(workDir, 'compose.log')
  const mockCompose = join(workDir, 'mock-compose.sh')
  writeFileSync(mockCompose, `#!/bin/bash\necho "$@" >> "${composeLog}"\nexit 0\n`, { mode: 0o755 })

  const result = spawnSync('bash', [installScript], {
    cwd: repoRoot,
    env: {
      ...process.env,
      DISTAPP_INSTALL_INPUT: inputFile,
      DISTAPP_INSTALL_WORKDIR: workDir,
      DISTAPP_INSTALL_BASE_URL: dockerDir,
      DISTAPP_INSTALL_DOCKER_COMPOSE_CMD: mockCompose,
    },
    encoding: 'utf8',
  })

  return { result, workDir, composeLog }
}

describe('install.sh', () => {
  test('bundled s3 path prepares single docker-compose.yml', () => {
    const { result, workDir, composeLog } = runInstall('adminpass\nn\n\n')
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('Setting up a bundled SeaweedFS S3 service.')
    expect(result.stdout).toContain('docker-compose.yml')
    expect(result.stdout).not.toContain('docker-compose.merged.yml')
    expect(existsSync(join(workDir, 'docker-compose.yml'))).toBe(true)
    expect(existsSync(join(workDir, '.env'))).toBe(true)
    expect(existsSync(join(workDir, '.completed'))).toBe(true)

    const env = readFileSync(join(workDir, 'docker-compose.env'), 'utf8')
    expect(env).toContain('NUXT_S3_ENDPOINT=http://localhost:5533')
    expect(env).toContain('NUXT_LOCAL_AUTHS=admin=adminpass')

    const s3Env = readFileSync(join(workDir, '.env'), 'utf8')
    expect(s3Env).toMatch(/S3_ACCESS_KEY_ID=.+/)
    expect(s3Env).toMatch(/S3_SECRET_ACCESS_KEY=.+/)

    const compose = readFileSync(composeLog, 'utf8')
    expect(compose).toContain('config --no-normalize --no-interpolate --no-path-resolution')
    expect(compose).toContain(`-f ${workDir}/docker-compose.yml -f -`)
    expect(compose).toContain(`-o ${workDir}/docker-compose.yml`)
    expect(compose).not.toContain('docker-compose-s3.yml')
    expect(compose).not.toContain(' up -d')

    rmSync(workDir, { recursive: true, force: true })
  })

  test('existing s3 path uses provided s3 config without bundled setup', () => {
    const { result, workDir, composeLog } = runInstall('adminpass\ny\nhttps://s3.example.localhost\nus-east-1\naccess123\nsecret123\n')
    expect(result.status).toBe(0)
    expect(existsSync(join(workDir, '.env'))).toBe(false)

    const env = readFileSync(join(workDir, 'docker-compose.env'), 'utf8')
    expect(env).toContain('NUXT_S3_ENDPOINT=https://s3.example.localhost')
    expect(env).toContain('NUXT_S3_REGION=us-east-1')
    expect(env).toContain('NUXT_S3_ACCESS_KEY_ID=access123')
    expect(env).toContain('NUXT_S3_SECRET_ACCESS_KEY=secret123')

    expect(existsSync(composeLog)).toBe(false)
    rmSync(workDir, { recursive: true, force: true })
  })
})
