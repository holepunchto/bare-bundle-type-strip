import Buffer from 'bare-buffer'
import Bundle from 'bare-bundle'

/**
 * Strip the types of the TypeScript modules of `bundle` and return a new bundle, or `bundle` itself
 * when it has no TypeScript modules. A module is
 * TypeScript by its extension: `.ts`, `.cts`, `.mts` or `.tsx`. A stripped module takes the matching
 * JavaScript extension, `.js`, `.cjs`, `.mjs` or `.jsx`, and the main module, imports map and
 * resolutions follow. The JSX of a `.tsx` module is left as it is, for `bare-bundle-lower` to lower.
 * Assets and files that are not modules are left untouched.
 * @throws {SyntaxError} a module has TypeScript syntax that cannot be stripped, such as an `enum`.
 * @throws {Error} a stripped module would take the key of a file the bundle already has.
 */
declare function typeStrip(bundle: Bundle | Buffer): Bundle

export = typeStrip
