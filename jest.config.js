// eslint-disable-next-line no-unused-vars
const jest = require("jest")

/** @type {jest.Config} */
const config = {
   extensionsToTreatAsEsm: [],
   transform: {},
   roots: ["<rootDir>"],
   modulePathIgnorePatterns: ["<rootDir>/dist/"],
   testEnvironment: "node",
   globalSetup: "<rootDir>/src/config/jestGlobalSetup.js",
}

module.exports = config
