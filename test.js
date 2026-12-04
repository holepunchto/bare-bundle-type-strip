const test = require('brittle')
const Bundle = require('bare-bundle')
const typeStrip = require('.')
const typeStripModule = require('./module')

test('TypeScript modules lose their types and take a JavaScript extension', (t) => {
  const bundle = new Bundle()
    .write('/main.ts', "const add: (a: number) => number = require('./add')", {
      main: true,
      type: 'script',
      imports: { './add': '/add.cts', './lib': { import: '/lib.mts', default: '/add.cts' } }
    })
    .write('/add.cts', 'module.exports = (a: number): number => a + 1', { type: 'script' })
    .write('/lib.mts', 'export type Id = string\nexport const id = (x: Id) => x', {
      type: 'module'
    })

  bundle.imports = { '#add': '/add.cts' }

  const stripped = typeStrip(bundle)

  t.alike(sources(stripped), {
    '/main.js': "const add                        = require('./add')",
    '/add.cjs': 'module.exports = (a        )         => a + 1',
    '/lib.mjs': ';                      \nexport const id = (x    ) => x'
  })
  t.is(stripped.main, '/main.js')
  t.alike(stripped.imports, { '#add': '/add.cjs' })
  t.alike(stripped.resolutions, {
    '/main.js': { './add': '/add.cjs', './lib': { import: '/lib.mjs', default: '/add.cjs' } }
  })
  t.is(stripped.type('/lib.mjs'), 'module')
  t.ok(bundle.exists('/main.ts'), 'without changing the input')
})

test('TSX modules keep their JSX and become JSX modules', (t) => {
  const bundle = new Bundle().write(
    '/app.tsx',
    "module.exports = <Text label={name as string}>Don't</Text>",
    { main: true, type: 'script' }
  )

  t.alike(sources(typeStrip(bundle)), {
    '/app.jsx': "module.exports = <Text label={name          }>Don't</Text>"
  })
})

test('JavaScript, assets and files that are not modules are untouched', (t) => {
  const bundle = new Bundle()
    .write('/main.js', 'const a = b as c', { main: true, type: 'script' })
    .write('/asset.ts', 'const a: number = 1', { asset: true })
    .write('/data.ts', 'const a: number = 1', { type: 'text' })

  t.alike(sources(typeStrip(bundle)), sources(bundle))
})

test('a module cannot take the extension of a file the bundle already has', (t) => {
  const bundle = new Bundle()
    .write('/main.ts', 'const a: number = 1', { main: true, type: 'script' })
    .write('/main.js', 'const a = 1', { type: 'script' })

  t.exception.all(() => typeStrip(bundle), /Cannot strip \/main\.ts to \/main\.js/)
})

test('syntax that cannot be stripped names the module', (t) => {
  const bundle = new Bundle().write('/main.ts', 'enum A { B }', { main: true, type: 'script' })

  t.exception.all(
    () => typeStrip(bundle),
    /Cannot strip non-erasable TypeScript syntax .* in \/main\.ts$/
  )
})

test('a bundle can be given as a buffer', (t) => {
  const bundle = new Bundle().write('/main.ts', 'const a: number = 1', { main: true })

  t.alike(sources(typeStrip(bundle.toBuffer())), { '/main.js': 'const a         = 1' })
})

function sources(bundle) {
  return Object.fromEntries([...bundle].map(([key, data]) => [key, data.toString()]))
}

test('a TypeScript module loses its types, and its imports of TypeScript resolve to their new extensions', (t) => {
  const result = typeStripModule(
    'file:///app/app.tsx',
    [
      "import a from './a.ts'",
      "import b from 'pkg/b.ts'",
      "const c: number = require('../c.cts')",
      "const image = require.asset('./image.ts')",
      'export const App = () => <Text>{a}</Text>'
    ].join('\n')
  )

  t.is(result.extension, '.jsx')
  t.alike(result.specifiers, {
    './a.ts': 'file:///app/a.js',
    '../c.cts': 'file:///c.cjs'
  })
  t.is(
    result.source.toString(),
    [
      "import a from './a.ts'",
      "import b from 'pkg/b.ts'",
      "const c         = require('../c.cts')",
      "const image = require.asset('./image.ts')",
      'export const App = () => <Text>{a}</Text>'
    ].join('\n')
  )
})

test('a JavaScript module is left as it is, and its imports of TypeScript resolve to their new extensions', (t) => {
  const result = typeStripModule(new URL('file:///app/main.js'), "require('./lib.mts')")

  t.is(result.extension, '.js')
  t.alike(result.specifiers, { './lib.mts': 'file:///app/lib.mjs' })
  t.is(result.source.toString(), "require('./lib.mts')")
})

test('a file that is not a module is returned as it is', (t) => {
  const text = typeStripModule('file:///app/notes.ts', 'const a: number = 1', { type: 'text' })

  t.is(text.extension, '.ts')
  t.is(text.source.toString(), 'const a: number = 1')

  const json = typeStripModule('file:///app/data.json', '{ "path": "./a.ts" }')

  t.is(json.extension, '.json')
  t.alike(json.specifiers, {})
})

test('a module that cannot be stripped is reported by its URL', (t) => {
  try {
    typeStripModule('file:///app/broken.ts', 'enum Answer { Yes }')
    t.fail('should throw')
  } catch (err) {
    t.ok(err instanceof SyntaxError)
    t.ok(err.message.endsWith(' in file:///app/broken.ts'))
  }
})
