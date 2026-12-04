const strip = require('bare-type-stripper')
const lex = require('bare-module-lexer')

const { ADDON, ASSET } = lex.constants

const extensions = {
  '.ts': '.js',
  '.cts': '.cjs',
  '.mts': '.mjs',
  '.tsx': '.jsx'
}

const scripts = new Set(['.js', '.cjs', '.mjs', '.jsx', ...Object.keys(extensions)])

const modules = new Set([null, 'script', 'module'])

module.exports = function typeStripModule(url, source, opts = {}) {
  const { type = null } = opts

  url = typeof url === 'string' ? url : url.href

  let input = typeof source === 'string' ? Buffer.from(source) : toBuffer(source)

  const extension = extensionOf(url)

  if (!modules.has(type) || !scripts.has(extension)) {
    return { source: input, extension, specifiers: {} }
  }

  if (Object.hasOwn(extensions, extension)) {
    try {
      input = Buffer.from(strip(input.toString(), { jsx: extension === '.tsx' }))
    } catch (err) {
      err.message += ` in ${url}`
      throw err
    }
  }

  return {
    source: input,
    extension: extensions[extension] || extension,
    specifiers: resolutions(url, input)
  }
}

// The imports of TypeScript files by path, which resolve to where those files
// are stored once their extensions change.
function resolutions(url, input) {
  const specifiers = {}

  for (const { specifier, type } of lex(input).imports) {
    if (type & (ADDON | ASSET) || !isPath(specifier)) continue

    const extension = extensionOf(specifier)

    if (!Object.hasOwn(extensions, extension)) continue

    const renamed = specifier.slice(0, -extension.length) + extensions[extension]

    specifiers[specifier] = new URL(renamed, url).href
  }

  return specifiers
}

function isPath(specifier) {
  return specifier.startsWith('./') || specifier.startsWith('../') || specifier.startsWith('/')
}

function extensionOf(url) {
  const end = url.search(/[?#]/)

  const match = (end === -1 ? url : url.slice(0, end)).match(/\.[a-z]+$/)

  return match === null ? '' : match[0]
}

function toBuffer(source) {
  return Buffer.from(source.buffer, source.byteOffset, source.byteLength)
}
