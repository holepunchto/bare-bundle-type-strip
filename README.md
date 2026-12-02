# bare-bundle-type-strip

Strip the types of the TypeScript modules of a Bare bundle. The stripper takes a bundle and returns a new bundle, or the same bundle when it has no TypeScript modules, so it fits between bundling and either writing a `.bundle` file or compiling the bundle with `bare-bundle-compile`. It is meant to run at build time, so that the modules need no stripping when they load.

```
npm i bare-bundle-type-strip
```

## Usage

```js
const Bundle = require('bare-bundle')
const typeStrip = require('bare-bundle-type-strip')

const bundle = new Bundle().write('/main.ts', 'const answer: number = 42', { main: true })

typeStrip(bundle).read('/main.js').toString()
// 'const answer         = 42'
```

A module is TypeScript by its extension: `.ts`, `.cts`, `.mts` or `.tsx`. Types are stripped with <https://github.com/holepunchto/bare-type-stripper>, which replaces them with spaces, so positions in the modules stay the same. Types are stripped, not checked.

A stripped module takes the JavaScript extension of its TypeScript one: `.ts` becomes `.js`, `.cts` becomes `.cjs`, `.mts` becomes `.mjs`, and `.tsx` becomes `.jsx`. That way, Bare does not strip it again as it loads it. The main module, the imports map and the resolutions of the bundle follow the new keys, and every file keeps its type. A module that would take the key of a file that the bundle already has, such as `main.ts` next to `main.js`, throws an error. Stack traces name the new keys.

The JSX of a `.tsx` module is left as it is. To lower it to JavaScript, pass the bundle on to <https://github.com/holepunchto/bare-bundle-lower>.

Assets, and files that are not modules, such as a `.ts` file imported as text, are left untouched.

## License

Apache-2.0
