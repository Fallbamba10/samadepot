import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  { ignores: [".next/**", "node_modules/**", "coverage/**", "next-env.d.ts", "public/**"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Les variables préfixées par _ sont volontairement inutilisées.
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      // Les lignes Supabase ne sont pas encore typées (pas de types générés) :
      // signalé, mais non bloquant tant que la migration n'est pas faite.
      "@typescript-eslint/no-explicit-any": "warn",
      // Les apostrophes du texte français sont sans danger en JSX.
      "react/no-unescaped-entities": "off",
    },
  },
  {
    // Les faux clients Supabase des tests manipulent des objets libres.
    files: ["tests/**"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
];

export default config;
