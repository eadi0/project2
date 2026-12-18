// Learn more: https://docs.expo.dev/guides/customizing-metro/
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const webSrc = path.resolve(__dirname, "../web/src");

// The app reuses the website's plain TypeScript modules (types, dictionary, cart,
// order rules, demo + live backends) from ../web/src, imported as "@/...".
config.watchFolders = [webSrc];

// Packages those files import (react, @supabase/supabase-js) must come from the
// app's node_modules, never web/node_modules: two copies of React break hooks.
// So a bare import from ../web/src is resolved as if it came from the app.
const asIfFromApp = path.join(__dirname, "index.ts");
const isBare = (name) => !name.startsWith(".") && !name.startsWith("/") && !name.startsWith("@/");
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (context.originModulePath.startsWith(webSrc + path.sep) && isBare(moduleName)) {
    return context.resolveRequest({ ...context, originModulePath: asIfFromApp }, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
