const js = require("@eslint/js")

module.exports = [
   {
      ...js.configs.recommended,

      files: ["**/*.js"],

      // Node globals (no window, document, etc.)
      languageOptions: {
         ecmaVersion: 2022,
         sourceType: "script",
         globals: {
            // Node 18+ globals
            __dirname: "readonly",
            __filename: "readonly",
            exports: "writable",
            module: "writable",
            require: "readonly",
            global: "readonly",
            process: "readonly",
            Buffer: "readonly",
            console: "readonly",
            setTimeout: "readonly",
            clearTimeout: "readonly",
            setInterval: "readonly",
            clearInterval: "readonly",
            setImmediate: "readonly",
            clearImmediate: "readonly",
         },
      },

      rules: {
         "no-return-await": "error",
         "callback-return": ["error", ["next", "done", "callback"]],
         "no-console": "warn",
         "no-unused-vars": ["error", { argsIgnorePattern: "^_", ignoreRestSiblings: true }],
         "no-duplicate-res-send": "off",
         "no-process-exit": "error",
         "no-unused-expressions": "error",
         // 'consistent-return': 'error',
         "no-empty": ["error", { allowEmptyCatch: true }],
         "no-var": "error",
         "prefer-const": "error",
         eqeqeq: ["error", "always"],
         "no-duplicate-imports": "error",
         "no-trailing-spaces": "error",
         quotes: ["error", "single", { avoidEscape: true }],
         semi: ["error", "always"],
         "comma-dangle": ["error", "never"],
      },
   },

   {
      ignores: ["node_modules/**", "dist/**", "coverage/**", "*.min.js"],
   },
]
