import Buffer from 'bare-buffer'

interface TypeStripModuleOptions {
  /**
   * The type of the module, as a bundle header would record it. Only a `script` or `module`, or a
   * module of no recorded type, is handled.
   */
  type?: string | null
}

interface TypeStripModuleResult {
  /** The stripped source, or the source as it was for a file that is not a module. */
  source: Buffer
  /**
   * The extension to store the module with: the JavaScript extension of a TypeScript module, and
   * the extension of `url` otherwise.
   */
  extension: string
  /**
   * The resolutions to record for the module, from specifier to the URL it resolves to: its imports
   * of TypeScript files by path, which resolve to where those files are stored once their
   * extensions change. The specifiers in `source` are left as they are.
   */
  specifiers: Record<string, string>
}

/**
 * Strip the types of the module at `url` with `source`, as `typeStrip()` strips a module of a
 * bundle. Its imports of TypeScript files by path, such as `./app.ts`, are reported to resolve to
 * those files under their JavaScript extensions, in a JavaScript module as well as a TypeScript
 * one.
 * @throws {SyntaxError} the module has TypeScript syntax that cannot be stripped, such as an
 * `enum`.
 */
declare function typeStripModule(
  url: URL | string,
  source: Buffer | Uint8Array | string,
  opts?: TypeStripModuleOptions
): TypeStripModuleResult

declare namespace typeStripModule {
  export { type TypeStripModuleOptions, type TypeStripModuleResult }
}

export = typeStripModule
