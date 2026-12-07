// Metro config: lets the app import the web's pure TS from ../src/lib as `@shared/*`.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const sharedRoot = path.resolve(projectRoot, '../src/lib');

const config = getDefaultConfig(projectRoot);

// Watch the shared folder so edits there trigger rebuilds.
config.watchFolders = [sharedRoot];

// Packages resolve from mobile/node_modules. (Shared files in ../src/lib import no packages;
// hierarchical lookup stays on as expo-doctor requires.)
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules')];

// `@shared` -> ../src/lib
config.resolver.extraNodeModules = { '@shared': sharedRoot };
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@shared' || moduleName.startsWith('@shared/')) {
    const target = path.join(sharedRoot, moduleName.slice('@shared'.length));
    return context.resolveRequest(context, target, platform);
  }
  return defaultResolveRequest
    ? defaultResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
