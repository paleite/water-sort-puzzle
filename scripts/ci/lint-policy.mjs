import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { ESLint } from "eslint";

const eslint = new ESLint({ cache: false });

async function expectRules(filePath, expectedRules) {
  const config = await eslint.calculateConfigForFile(filePath);
  assert.ok(config, "No effective config for " + filePath);
  for (const [rule, severity] of Object.entries(expectedRules)) {
    assert.equal(config.rules[rule]?.[0] ?? 0, severity, filePath + ": " + rule);
  }
  return config;
}

const typedRules = {
  "@typescript-eslint/no-floating-promises": 2,
  "@typescript-eslint/no-unnecessary-condition": 2,
  "@typescript-eslint/return-await": 2,
  "@typescript-eslint/no-unused-vars": 0,
  "no-unused-vars": 0,
  "unused-imports/no-unused-imports": 2,
  "unused-imports/no-unused-vars": 2,
  "import-x/no-unresolved": 2,
  "simple-import-sort/imports": 1,
};
const domain = await expectRules("src/lib/water-sort/domain/board.ts", {
  ...typedRules,
  "@typescript-eslint/no-explicit-any": 2,
  "import-x/no-default-export": 1,
});
assert.equal(domain.languageOptions.parserOptions.projectService, true);
assert.ok(domain.settings["import-x/resolver-next"]?.length);
await expectRules("src/components/water-sort/game-board.tsx", {
  ...typedRules,
  "react-hooks/rules-of-hooks": 2,
  "react-hooks/exhaustive-deps": 1,
  "react/prop-types": 0,
});
await expectRules("src/app/page.tsx", { "import-x/no-default-export": 0 });
await expectRules("src/lib/water-sort/levels/levels.generated.ts", {
  "@typescript-eslint/no-unnecessary-condition": 0,
  "@typescript-eslint/no-explicit-any": 0,
  "simple-import-sort/imports": 0,
});
await expectRules("src/lib/water-sort/navigation/app-location.test.ts", {
  ...typedRules,
  "@typescript-eslint/no-explicit-any": 0,
});
await expectRules("scripts/water-sort/compile-levels.ts", {
  ...typedRules,
  "@typescript-eslint/no-explicit-any": 0,
});
const node = await expectRules("scripts/offline/test-browser.mjs", {
  "@typescript-eslint/no-floating-promises": 0,
  "unused-imports/no-unused-imports": 2,
});
assert.ok(Object.hasOwn(node.languageOptions.globals, "process"));
const worker = await expectRules("scripts/offline/service-worker.js", {
  "@typescript-eslint/no-floating-promises": 0,
});
assert.ok(Object.hasOwn(worker.languageOptions.globals, "caches"));
assert.ok(!Object.hasOwn(worker.languageOptions.globals, "process"));
await expectRules("eslint.config.mjs", { "unused-imports/no-unused-imports": 2 });
await expectRules("next.config.ts", typedRules);

const fixtureDirectory = await mkdtemp(join("src", "lib", "lint-policy-fixture-"));
try {
  const invalidFile = join(fixtureDirectory, "invalid.ts");
  const invalidHookFile = join(fixtureDirectory, "invalid-hook.tsx");
  const validFile = join(fixtureDirectory, "valid.ts");
  const nodeTestFile = join(fixtureDirectory, "registration.test.ts");
  const invalidAliasFile = join(fixtureDirectory, "invalid-alias.ts");

  await writeFile(invalidFile, [
    'import { readFile } from "node:fs/promises";',
    'export function invalid(value: string): string {',
    '  Promise.resolve("unhandled");',
    '  if (value === undefined) {',
    '    return "";',
    '  }',
    '  return value;',
    '}',
  ].join("\n"));
  await writeFile(invalidHookFile, [
    'import { useState } from "react";',
    'export function InvalidHook({ enabled }: { enabled: boolean }) {',
    '  if (enabled) { useState(0); }',
    '  return null;',
    '}',
  ].join("\n"));
  await writeFile(validFile, [
    'import { isLevelId } from "@/lib/water-sort/levels/load-level";',
    'export function checkLevel(value: string): boolean { return isLevelId(value); }',
  ].join("\n"));
  await writeFile(invalidAliasFile, 'export { missing } from "@/lib/lint-policy-does-not-exist";\n');

  await writeFile(nodeTestFile, [
    'import { test } from "node:test";',
    'test("registration is owned by the runner", () => {});',
    'Promise.resolve("unhandled");',
  ].join("\n"));
  const results = await eslint.lintFiles([invalidFile, invalidHookFile, validFile, nodeTestFile, invalidAliasFile]);
  const invalid = results.find((result) => result.filePath.endsWith("/invalid.ts"));
  const invalidHook = results.find((result) => result.filePath.endsWith("/invalid-hook.tsx"));
  const valid = results.find((result) => result.filePath.endsWith("/valid.ts"));
  const nodeTest = results.find((result) => result.filePath.endsWith("/registration.test.ts"));
  const invalidAlias = results.find((result) => result.filePath.endsWith("/invalid-alias.ts"));
  assert.ok(invalid && invalidHook && valid && nodeTest && invalidAlias);
  for (const result of results) {
    assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));
  }
  const diagnosedRules = new Set(invalid.messages.map((message) => message.ruleId));
  for (const rule of [
    "unused-imports/no-unused-imports",
    "@typescript-eslint/no-floating-promises",
    "@typescript-eslint/no-unnecessary-condition",
  ]) {
    assert.ok(diagnosedRules.has(rule), "Missing fixture diagnostic: " + rule);
  }
  assert.ok(invalidHook.messages.some((message) => message.ruleId === "react-hooks/rules-of-hooks"));
  assert.deepEqual(
    nodeTest.messages.filter((message) => message.ruleId === "@typescript-eslint/no-floating-promises").map((message) => message.line),
    [3],
    "Only the Node test registration call may float",
  );
  assert.ok(invalidAlias.messages.some((message) => message.ruleId === "import-x/no-unresolved"));
  assert.equal(valid.errorCount, 0, JSON.stringify(valid.messages));
  assert.equal(valid.warningCount, 0, JSON.stringify(valid.messages));
} finally {
  await rm(fixtureDirectory, { recursive: true, force: true });
}

console.log("ESLint policy verified across app, domain, generated, test, worker, tooling and configuration zones.");
