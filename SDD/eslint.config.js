"use strict";

const js = require("@eslint/js");

module.exports = [
  { ignores: ["node_modules/", ".specify/", ".claude/", "specs/"] },
  js.configs.recommended,
  {
    // 브라우저에서 <script src>로 불러오는 클래식 스크립트
    files: ["src/**/*.js"],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: "script",
      globals: {
        TodoCore: "readonly",
        TodoApp: "readonly",
        module: "readonly",
      },
    },
  },
  {
    // Node.js에서 실행하는 테스트와 설정
    files: ["tests/**/*.js", "eslint.config.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: {
        require: "readonly",
        module: "readonly",
        __dirname: "readonly",
      },
    },
  },
];
