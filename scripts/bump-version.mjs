/* eslint-disable @typescript-eslint/explicit-function-return-type */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * Compute the next semantic version string for the given release type.
 */
export function incrementVersion(version, releaseType = 'patch') {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version)
  if (!match) {
    throw new Error(`Invalid semantic version "${version}". Expected format: major.minor.patch`)
  }

  let major = Number(match[1])
  let minor = Number(match[2])
  let patch = Number(match[3])

  if (releaseType === 'major') {
    major += 1
    minor = 0
    patch = 0
  } else if (releaseType === 'minor') {
    minor += 1
    patch = 0
  } else if (releaseType === 'patch') {
    patch += 1
  } else {
    throw new Error(`Unsupported release type "${releaseType}". Use "patch", "minor", or "major".`)
  }

  return `${major}.${minor}.${patch}`
}

/**
 * Increment the version in package.json (and package-lock.json if present).
 */
export function bumpProjectVersion(rootDir = process.cwd(), releaseType = 'patch') {
  const pkgPath = path.join(rootDir, 'package.json')
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
  const previousVersion = pkg.version
  const nextVersion = incrementVersion(previousVersion, releaseType)

  pkg.version = nextVersion
  fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8')

  const lockPath = path.join(rootDir, 'package-lock.json')
  if (fs.existsSync(lockPath)) {
    const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'))
    if (typeof lock.version === 'string') {
      lock.version = nextVersion
    }
    if (lock.packages && lock.packages[''] && typeof lock.packages[''].version === 'string') {
      lock.packages[''].version = nextVersion
    }
    fs.writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`, 'utf8')
  }

  return { previousVersion, nextVersion }
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href

if (isDirectRun) {
  const typeArg = process.argv.find((arg) => arg.startsWith('--type='))
  const releaseType = typeArg ? typeArg.slice('--type='.length) : 'patch'
  const { previousVersion, nextVersion } = bumpProjectVersion(process.cwd(), releaseType)
  console.log(`Version bumped: ${previousVersion} -> ${nextVersion}`)
}
