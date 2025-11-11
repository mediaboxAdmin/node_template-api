const js = require("@eslint/js")
const prettier = require("eslint-config-prettier")

module.exports = [
   {
      files: ["**/*.js"],
      ...js.configs.recommended,
      languageOptions: {
         ecmaVersion: 2022,
         sourceType: "script",
         globals: require("globals").node,
      },
      rules: {
         "no-return-await": "error",
         "callback-return": ["error", ["next", "done", "callback"]],
         "no-console": "error",
         "no-unused-vars": ["error", { argsIgnorePattern: "^_", ignoreRestSiblings: true }],
         "no-duplicate-res-send": "off",
         "no-process-exit": "error",
         "no-unused-expressions": "error",
         "no-empty": ["error", { allowEmptyCatch: true }],
         "no-var": "error",
         "prefer-const": "error",
         eqeqeq: ["error", "always"],
         "no-duplicate-imports": "error",
      },
   },
   {
      ignores: ["node_modules/**", "dist/**", "coverage/**", "*.min.js"],
   },
   prettier,
]
