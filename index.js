const Bundle = require('bare-bundle')
const strip = require('bare-type-stripper')

const extensions = {
  '.ts': '.js',
  '.cts': '.cjs',
  '.mts': '.mjs',
  '.tsx': '.jsx'
}

const modules = new Set([null, 'script', 'module'])

module.exports = function typeStrip(bundle) {
  if (!Bundle.isBundle(bundle)) bundle = Bundle.from(bundle)

  const assets = new Set(bundle.assets)

  const renames = new Map()

  for (const key of bundle.keys()) {
    const extension = extensionOf(key)

    if (extension === null || assets.has(key) || !modules.has(bundle.type(key))) continue

    const renamed = key.slice(0, -extension.length) + extensions[extension]

    if (bundle.exists(renamed)) {
      throw new Error(`Cannot strip ${key} to ${renamed}, which the bundle already has`)
    }

    renames.set(key, renamed)
  }

  if (renames.size === 0) return bundle

  const rename = (key) => renames.get(key) || key

  const result = new Bundle()

  for (const key of bundle.keys()) {
    let source = bundle.read(key)

    if (renames.has(key)) {
      try {
        source = strip(source, { jsx: key.endsWith('.tsx') })
      } catch (err) {
        err.message += ` in ${key}`
        throw err
      }
    }

    result.write(rename(key), source, { type: bundle.type(key), mode: bundle.mode(key) })
  }

  result.id = bundle.id
  result.main = bundle.main === null ? null : rename(bundle.main)
  result.imports = renameTargets(bundle.imports, rename)
  result.resolutions = Object.fromEntries(
    Object.entries(bundle.resolutions).map(([key, imports]) => [
      rename(key),
      renameTargets(imports, rename)
    ])
  )
  result.addons = bundle.addons
  result.assets = bundle.assets

  return result
}

function extensionOf(key) {
  const match = key.match(/\.[a-z]+$/)

  if (match === null || !Object.hasOwn(extensions, match[0])) return null

  return match[0]
}

function renameTargets(imports, rename) {
  if (typeof imports === 'string') return rename(imports)

  return Object.fromEntries(
    Object.entries(imports).map(([key, value]) => [key, renameTargets(value, rename)])
  )
}
