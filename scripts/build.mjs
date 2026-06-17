import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FiltersEngine } from '@ghostery/adblocker';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const rulesDir = path.join(root, 'rules');

const MAX_RULES_PER_FILE = 28000;
const RESOURCE_TYPES = [
  'main_frame',
  'sub_frame',
  'stylesheet',
  'script',
  'image',
  'font',
  'object',
  'xmlhttprequest',
  'ping',
  'media',
  'websocket',
  'other',
];

const CPT_TO_RESOURCE = {
  script: 'script',
  image: 'image',
  stylesheet: 'stylesheet',
  object: 'object',
  xmlhttprequest: 'xmlhttprequest',
  subdocument: 'sub_frame',
  websocket: 'websocket',
  ping: 'ping',
  media: 'media',
  font: 'font',
  other: 'other',
};

function resourceTypesForFilter(filter) {
  const types = [];
  for (const [cpt, resource] of Object.entries(CPT_TO_RESOURCE)) {
    if (filter.isCptAllowed(cpt)) {
      types.push(resource);
    }
  }
  return types.length > 0 ? types : RESOURCE_TYPES;
}

function canConvertToDnr(filter) {
  if (
    filter.isException() ||
    filter.isRedirect() ||
    filter.isRedirectRule() ||
    filter.isCSP() ||
    filter.isRemoveParam() ||
    filter.isBadFilter() ||
    filter.isElemHide() ||
    filter.isGenericHide() ||
    filter.isSpecificHide() ||
    filter.isHtmlFilteringRule()
  ) {
    return false;
  }

  const line = filter.toString().trim();
  if (!line || line.startsWith('!')) {
    return false;
  }

  if (filter.isFullRegex() || filter.isRegex()) {
    return false;
  }

  return true;
}

function toDnrRule(filter, id) {
  const urlFilter = filter.toString().trim();
  if (!urlFilter) {
    return null;
  }

  const rule = {
    id,
    priority: filter.isImportant() ? 2 : 1,
    action: { type: 'block' },
    condition: {
      urlFilter,
      resourceTypes: resourceTypesForFilter(filter),
    },
  };

  if (filter.isCaseSensitive) {
    rule.condition.isUrlFilterCaseSensitive = true;
  }

  return rule;
}

function chunkRules(rules) {
  const chunks = [];
  for (let i = 0; i < rules.length; i += MAX_RULES_PER_FILE) {
    chunks.push(rules.slice(i, i + MAX_RULES_PER_FILE));
  }
  return chunks;
}

async function main() {
  console.log('Building StillWeb filter engine...');
  const engine = await FiltersEngine.fromPrebuiltAdsAndTracking(fetch);
  const serialized = engine.serialize();

  await mkdir(distDir, { recursive: true });
  await mkdir(rulesDir, { recursive: true });
  await writeFile(path.join(distDir, 'engine.bin'), Buffer.from(serialized));

  const { networkFilters } = engine.getFilters();
  const dnrRules = [];
  let nextId = 1;

  for (const filter of networkFilters) {
    if (!canConvertToDnr(filter)) {
      continue;
    }
    const rule = toDnrRule(filter, nextId);
    if (rule) {
      dnrRules.push(rule);
      nextId += 1;
    }
  }

  const chunks = chunkRules(dnrRules);
  const ruleResources = [];

  for (let index = 0; index < chunks.length; index += 1) {
    const filename = `rules_${index + 1}.json`;
    await writeFile(
      path.join(rulesDir, filename),
      JSON.stringify(chunks[index]),
    );
    ruleResources.push({
      id: `stillweb_rules_${index + 1}`,
      enabled: true,
      path: `rules/${filename}`,
    });
  }

  const manifestPath = path.join(root, 'manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  manifest.declarative_net_request.rule_resources = ruleResources;
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  console.log(`Engine size: ${(serialized.byteLength / 1024 / 1024).toFixed(2)} MB`);
  console.log(`DNR rules: ${dnrRules.length} across ${chunks.length} file(s)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
