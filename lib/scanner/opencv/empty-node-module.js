// Stub for Node-only built-ins (fs/path/crypto) referenced by
// @techstark/opencv-js's emscripten glue code inside `if (ENVIRONMENT_IS_NODE)`
// branches that never execute in the browser. Turbopack still needs to
// resolve the `require("fs")`-style call at bundle time even though it's
// dead code at runtime — see next.config.ts's turbopack.resolveAlias
// (browser condition only, so the real Node module is untouched everywhere
// else in the app, e.g. server components/actions/scripts).
module.exports = {};
