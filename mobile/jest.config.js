const path = require('path');

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Only run the app's own tests. Shared code in ../src/lib has its own vitest suite at the root.
  setupFiles: ['<rootDir>/jest.setup.js'],
  roots: ['<rootDir>'],
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/\\.expo/'],
  // Files in ../src/lib need packages (e.g. babel helpers) from mobile/node_modules.
  modulePaths: ['<rootDir>/node_modules'],
  moduleNameMapper: {
    '^@shared/(.*)$': path.resolve(__dirname, '../src/lib/$1'),
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  // Shared TS lives outside mobile/, so let babel-jest transform it too.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg)',
  ],
};
