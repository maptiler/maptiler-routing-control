import { configs as eslintPluginLit } from "eslint-plugin-lit";
import eslintPluginPrettierRecommended from "eslint-plugin-prettier/recommended";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

const CONTROL_FOLDERS = ["directions"];

/** Rule forbidding imports from any of the given control folders. */
function restrictImportsFrom(folders, message) {
  return { "no-restricted-imports": ["error", { patterns: [{ regex: `(^|/)(${folders.join("|")})(/|$)`, message }] }] };
}

export default defineConfig(
  globalIgnores(["dist/", "vite.config*.ts", "**/eslint.config.js", "tmp/"]),
  // https://typescript-eslint.io/getting-started/typed-linting/
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  tseslint.configs.recommendedTypeChecked,
  {
    rules: {
      "@typescript-eslint/no-namespace": "off",
    },
  },
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
        allowDefaultProject: [],
      },
    },
  },
  // https://github.com/prettier/eslint-plugin-prettier
  eslintPluginPrettierRecommended,
  //
  {
    rules: {
      "@typescript-eslint/array-type": "off",
      "@typescript-eslint/consistent-type-definitions": "off",
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreVoidOperator: true }],
      "@typescript-eslint/no-inferrable-types": "off",
      "@typescript-eslint/no-meaningless-void-operator": "off",
      "@typescript-eslint/no-unnecessary-type-assertion": "off",
      "@typescript-eslint/no-unnecessary-type-parameters": "off",
    },
  },
  // https://github.com/43081j/eslint-plugin-lit
  eslintPluginLit["flat/recommended"],
  {
    rules: {
      "lit/attribute-names": "error",
      "lit/attribute-value-entities": "error",
      "lit/binding-positions": "error",
      "lit/lifecycle-super": "error",
      "lit/no-duplicate-template-bindings": "error",
      "lit/no-invalid-escape-sequences": "error",
      "lit/no-invalid-html": "error",
      "lit/no-native-attributes": "error",
      "lit/no-property-change-update": "error",
      "lit/no-template-bind": "error",
      "lit/no-useless-template-literals": "error",
      "lit/no-value-attribute": "error",
      "lit/prefer-nothing": "error",
      "lit/prefer-query-decorators": "error",
      "lit/quoted-expressions": ["error", "never"],
      "lit/value-after-constraints": "error",
    },
  },
  // Shared code is the root entry point, so an import of a control from it would load that control for everyone
  // using only the building blocks - and for every other control. A control's folder may import shared code only.
  {
    basePath: import.meta.dirname,
    files: ["src/**/*.ts"],
    ignores: [...CONTROL_FOLDERS.map((folder) => `src/${folder}/**`), "src/umd.ts"],
    rules: restrictImportsFrom(CONTROL_FOLDERS, "Shared code must not import from a control's folder - see the entry points in vite.config.ts."),
  },
  ...CONTROL_FOLDERS.map((folder) => [folder, CONTROL_FOLDERS.filter((other) => other !== folder)])
    .filter(([, others]) => others.length > 0)
    .map(([folder, others]) => ({
      basePath: import.meta.dirname,
      files: [`src/${folder}/**/*.ts`],
      rules: restrictImportsFrom(others, "A control must not import from another control's folder - move what they share to shared code."),
    })),
);
