// Module hooks for `fransek-start check-env`: resolves the package's virtual
// modules that the server environment reads, which outside Vite nothing else
// would.
let modules;

export function initialize({ features }) {
  modules = {
    "virtual:@fransek/start/enabled-features": `export const auth = ${features.auth};\nexport const analytics = ${features.analytics};`,
  };
}

export function resolve(specifier, context, next) {
  if (Object.hasOwn(modules, specifier)) {
    return {
      url: `data:text/javascript,${encodeURIComponent(modules[specifier])}`,
      shortCircuit: true,
    };
  }
  return next(specifier, context);
}
