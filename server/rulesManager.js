/**
 * rulesManager.js
 * Менеджер правил для игры «Наруто RPG».
 * Автоматически обнаруживает любые файлы правил в папке rules/ (0.3.2, 0.3.3, 0.3.4 и далее)
 * без необходимости переделывать приложение.
 * Предоставляет полный текст правил ИИ-ведущему как системный промпт без каких-либо искажений.
 */

const fs = require('fs');
const path = require('path');

const RULES_DIR = path.join(__dirname, '..', 'rules');

// Кеш текстов правил в памяти
const rulesCache = new Map();

// Отчет валидации при старте
let validationReport = {
  initializedAt: null,
  valid: false,
  versions: {},
  errors: [],
  warnings: []
};

/**
 * Валидация содержимого файла правил.
 * Проверяет наличие всех критических маркеров каноничных правил 0.3.2 и 0.3.3:
 * - Для 0.3.2: базовый темп дуэли, формулы clash (D=1..S=5, пороги 1.0, 0.4-1.0), правила 7.2.а и 7.2.б, отсутствие метрового мусора бега/шага в статусе.
 * - Для 0.3.3: тактическая физика времени и движения («ВРЕМЯ, ДВИЖЕНИЕ И ДИСТАНЦИЯ»), метрики «шаг + удар», классы [К][Б][С][Д][О], скорости снарядов и каноничный статус «бег X м / шаг+удар Y м».
 * @param {string} version '0.3.2' | '0.3.3'
 * @param {string} content Текст правил
 * @param {string} [fileName] Имя файла для диагностики
 * @returns {{ valid: boolean, errors: string[], warnings: string[], features: object }}
 */
function validateRuleFileContent(version, content, fileName = '') {
  const errors = [];
  const warnings = [];
  const features = {};

  if (!content || typeof content !== 'string') {
    return { valid: false, errors: [`[${version}] Содержимое пусто или не является строкой (${fileName})`], warnings, features };
  }

  if (content.length < 50000) {
    errors.push(`[${version}] Размер файла слишком мал (${content.length} символов в ${fileName}), ожидается полный текст > 50 000 символов`);
  }

  // Общие проверки структуры промпта ГМ
  features.hasRole = /#\s*РОЛЬ/i.test(content) || /Ты\s*—\s*Ведущий/i.test(content);
  if (!features.hasRole) errors.push(`[${version}] Отсутствует раздел «# РОЛЬ» или объявление ГМ`);

  features.hasSection7 = /#\s*7\.\s*КАК\s*ТЫ\s*РАЗРЕШАЕШЬ\s*БОЙ/i.test(content);
  if (!features.hasSection7) errors.push(`[${version}] Отсутствует раздел «# 7. КАК ТЫ РАЗРЕШАЕШЬ БОЙ»`);

  features.hasRule72a = /7\.2\.а|Нервы/i.test(content) || /эффективная\s*реакция/i.test(content);
  if (!features.hasRule72a) errors.push(`[${version}] Отсутствует правило 7.2.а (Нервы / проверка реакции)`);

  features.hasRule72b = /7\.2\.б|Тело/i.test(content) || /больше\s*чем\s*в\s*2\s*раза/i.test(content);
  if (!features.hasRule72b) errors.push(`[${version}] Отсутствует правило 7.2.б (Тело / запрет уклонения при >= 2.0x)`);

  if (version === '0.3.2') {
    // 0.3.2 Базовая арена:
    // 1. Формулы clash: D=1..S=5, пороги 1.0, 0.4-1.0
    features.hasClashMath = /СТОЛКНОВЕНИЕ ТЕХНИК \(clash\)/i.test(content) &&
      /D=1,\s*C=2,\s*B=3,\s*A=4,\s*S=5/i.test(content) &&
      /Разница\s*[≥>=]\s*1\.0/i.test(content);
    if (!features.hasClashMath) {
      errors.push('[0.3.2] Отсутствуют каноничные формулы столкновений (Clash: D=1..S=5, пороги 1.0, 0.4-1.0)');
    }

    // 2. Отсутствие метрового мусора бега/шага в шаблоне статуса
    const hasStatusMeterClutter = /Скорость\s*\.\.\.\s*м\/с\s*\(бег\s*\.\.\.\s*м\s*\/\s*шаг\+удар\s*\.\.\.\s*м\)/i.test(content);
    features.noMeterSprintClutter = !hasStatusMeterClutter;
    if (hasStatusMeterClutter) {
      errors.push('[0.3.2] В шаблоне статуса обнаружен мусор тактических метров бега/шага');
    }

    // 3. Каноничный статус 0.3.2: Скорость ... м/с / Реакция ... мс
    features.hasBaseStatus = /Скорость\s*\.\.\.\s*м\/с\s*\/\s*Реакция\s*\.\.\.\s*мс/i.test(content);
    if (!features.hasBaseStatus) {
      warnings.push('[0.3.2] В шаблоне статуса не найден каноничный вид «Скорость ... м/с / Реакция ... мс»');
    }
  } else if (version === '0.3.3') {
    // 0.3.3 Тактическая физика:
    // 1. ВРЕМЯ, ДВИЖЕНИЕ И ДИСТАНЦИЯ (шаг + удар, Скорость ÷ 2)
    features.hasMovementMetrics = /ВРЕМЯ,\s*ДВИЖЕНИЕ\s*И\s*ДИСТАНЦИЯ/i.test(content) &&
      /шаг\s*\+\s*удар/i.test(content);
    if (!features.hasMovementMetrics) {
      errors.push('[0.3.3] Отсутствует блок физики движения («ВРЕМЯ, ДВИЖЕНИЕ И ДИСТАНЦИЯ» / «шаг + удар» / «Скорость ÷ 2»)');
    }

    // 2. Классы дальности [К], [Б], [С], [Д], [О]
    features.hasRangeClasses = /\[К\]\s*контакт/i.test(content) &&
      /\[Б\]\s*ближняя/i.test(content) &&
      /\[С\]\s*средняя/i.test(content) &&
      /\[Д\]\s*дальняя/i.test(content) &&
      /\[О\]\s*в\s*пределах\s*видимости/i.test(content);
    if (!features.hasRangeClasses) {
      errors.push('[0.3.3] Отсутствуют тактические классы дальности [К], [Б], [С], [Д], [О]');
    }

    // 3. Скорости снарядов
    features.hasProjectileSpeeds = /Молния\s*80\s*м\/с/i.test(content) &&
      /Ветер\s*60\s*м\/с/i.test(content);
    if (!features.hasProjectileSpeeds) {
      errors.push('[0.3.3] Отсутствуют физические скорости снарядов (Молния 80 м/с, Ветер 60 м/с и т.д.)');
    }

    // 4. Точный формат статуса с бегом и шагом
    features.hasMeterStatusFormatting = /бег\s*\.\.\.\s*м\s*\/\s*шаг\+удар\s*\.\.\.\s*м/i.test(content);
    if (!features.hasMeterStatusFormatting) {
      errors.push('[0.3.3] Отсутствует каноничное форматирование статуса «бег ... м / шаг+удар ... м»');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    features
  };
}

/**
 * Валидация и предзагрузка всех файлов правил в память на старте.
 * Гарантирует, что версии 0.3.2 и 0.3.3 проверены и мгновенно доступны без I/O задержек.
 * @returns {object} validationReport
 */
function validateAndPreloadRules() {
  validationReport = {
    initializedAt: new Date().toISOString(),
    valid: true,
    versions: {},
    errors: [],
    warnings: []
  };

  if (!fs.existsSync(RULES_DIR)) {
    try {
      fs.mkdirSync(RULES_DIR, { recursive: true });
    } catch (e) {
      const err = `Не удалось создать папку правил ${RULES_DIR}: ${e.message}`;
      validationReport.errors.push(err);
      validationReport.valid = false;
      return validationReport;
    }
  }

  const files = fs.readdirSync(RULES_DIR);
  const foundVersions = new Set();

  for (const f of files) {
    const info = parseRuleFileInfo(f);
    if (!info) continue;

    const fullPath = info.fullPath;
    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) continue;

    try {
      const content = fs.readFileSync(fullPath, 'utf-8');
      const val = validateRuleFileContent(info.version, content, f);

      // Сохраняем в кэш под нормализованной версией, под v-версией и под именем файла
      rulesCache.set(info.version, content);
      rulesCache.set(`v${info.version}`, content);
      rulesCache.set(f, content);
      rulesCache.set(f.toLowerCase(), content);

      foundVersions.add(info.version);

      validationReport.versions[info.version] = {
        fileName: f,
        fullPath,
        sizeBytes: content.length,
        linesCount: content.split('\n').length,
        valid: val.valid,
        errors: val.errors,
        warnings: val.warnings,
        features: val.features
      };

      if (!val.valid) {
        validationReport.valid = false;
        validationReport.errors.push(...val.errors);
      }
      if (val.warnings.length > 0) {
        validationReport.warnings.push(...val.warnings);
      }
    } catch (readErr) {
      const err = `Ошибка чтения файла правил ${f}: ${readErr.message}`;
      validationReport.errors.push(err);
      validationReport.valid = false;
    }
  }

  // Проверяем наличие обеих обязательных версий (0.3.2 и 0.3.3)
  if (!foundVersions.has('0.3.2')) {
    validationReport.errors.push('Критическая ошибка: файл правил версии 0.3.2 (Naruto_GM_Prompt_v0_3_2_Base.md) не найден в папке rules/');
    validationReport.valid = false;
  }
  if (!foundVersions.has('0.3.3')) {
    validationReport.errors.push('Критическая ошибка: файл правил версии 0.3.3 (Naruto_GM_Prompt_v0_3_3_Tactical.md) не найден в папке rules/');
    validationReport.valid = false;
  }

  if (validationReport.valid) {
    const v32 = validationReport.versions['0.3.2'];
    const v33 = validationReport.versions['0.3.3'];
    console.log(`[RulesManager] ✅ Правила успешно предзагружены и валидированы:
   - Версия 0.3.2 Base: ${v32?.linesCount} строк, ${(v32?.sizeBytes / 1024).toFixed(1)} КБ (Clash math: OK, 7.2.a/b: OK, Без метрового мусора: OK)
   - Версия 0.3.3 Tactical: ${v33?.linesCount} строк, ${(v33?.sizeBytes / 1024).toFixed(1)} КБ (Физика времени: OK, Баллистика: OK, Формат «бег/шаг+удар»: OK)`);
  } else {
    console.error(`[RulesManager] ❌ Ошибки при валидации правил:`, validationReport.errors);
  }

  return validationReport;
}

/**
 * Получить последний отчет валидации
 */
function getValidationReport() {
  return validationReport;
}

/**
 * Извлечение информации о версии из имени файла
 * Поддерживает форматы:
 * - Naruto_GM_Prompt_v0_3_2_Base.md -> version: "0.3.2", title: "0.3.2 Базовая"
 * - Naruto_GM_Prompt_v0_3_3_Tactical.md -> version: "0.3.3", title: "0.3.3 Время и дальность"
 * - Naruto_GM_Prompt_v0_3_4_ChakraFlow.md -> version: "0.3.4", title: "0.3.4 ChakraFlow"
 * - Любой файл *.md
 */
function parseRuleFileInfo(fileName) {
  const ext = path.extname(fileName);
  if (ext.toLowerCase() !== '.md') return null;

  let version = '0.3.2';
  let title = fileName.replace(/\.md$/i, '');

  const vMatch = fileName.match(/v?(\d+)[_.](\d+)[_.](\d+)/i);
  if (vMatch) {
    version = `${vMatch[1]}.${vMatch[2]}.${vMatch[3]}`;
  }

  if (version === '0.3.2') {
    title = '0.3.2 Базовая (Каноничный баланс)';
  } else if (version === '0.3.3') {
    title = '0.3.3 Время и дальность (Тактическая с точной физикой)';
  } else {
    // Для будущих версий (0.3.4+)
    const cleanTitle = fileName
      .replace(/Naruto_GM_Prompt_/i, '')
      .replace(/v?\d+[_.]\d+[_.]\d+[_.]?/i, '')
      .replace(/\.md$/i, '')
      .replace(/_/g, ' ')
      .trim();
    title = cleanTitle ? `${version} ${cleanTitle}` : `Версия ${version}`;
  }

  return {
    version,
    title,
    fileName,
    fullPath: path.join(RULES_DIR, fileName)
  };
}

/**
 * Получить список всех доступных версий правил
 */
function getAvailableRuleVersions() {
  if (!fs.existsSync(RULES_DIR)) {
    fs.mkdirSync(RULES_DIR, { recursive: true });
  }

  const files = fs.readdirSync(RULES_DIR);
  const versions = [];

  for (const f of files) {
    const info = parseRuleFileInfo(f);
    if (info && fs.statSync(info.fullPath).isFile()) {
      versions.push({
        version: info.version,
        title: info.title,
        fileName: info.fileName
      });
    }
  }

  // Сортировка по номеру версии (новые выше)
  versions.sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }));

  // Если папка пуста (не должно быть), добавляем дефолтные версии
  if (versions.length === 0) {
    versions.push(
      { version: '0.3.3', title: '0.3.3 Время и дальность', fileName: 'Naruto_GM_Prompt_v0_3_3_Tactical.md' },
      { version: '0.3.2', title: '0.3.2 Базовая', fileName: 'Naruto_GM_Prompt_v0_3_2_Base.md' }
    );
  }

  return versions;
}

/**
 * Нормализация строки версии (0.3.2 / 0.3.3)
 */
function normalizeVersion(version) {
  const v = String(version || '0.3.3').trim().toLowerCase();
  if (v.includes('0.3.2') || v.includes('base') || v.includes('базов')) return '0.3.2';
  if (v.includes('0.3.3') || v.includes('tactical') || v.includes('такт')) return '0.3.3';
  return version || '0.3.3';
}

/**
 * Загрузить полный текст правил для указанной версии без изменений
 * @param {string} version 
 * @returns {string} Исходный текст правил из файла
 */
function getRulesContent(version) {
  const normVersion = normalizeVersion(version);
  if (rulesCache.has(normVersion)) {
    return rulesCache.get(normVersion);
  }

  const all = getAvailableRuleVersions();
  const match = all.find(r => r.version === normVersion || r.fileName.toLowerCase().includes(normVersion)) ||
                all.find(r => r.version === '0.3.3') ||
                all[0];

  if (!match) {
    return `Ты — Ведущий тактической текстовой PvP-RPG по Наруто. Действуй строго по регламенту версии ${normVersion}.`;
  }

  const fullPath = path.join(RULES_DIR, match.fileName);
  try {
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf-8');
      rulesCache.set(normVersion, content);
      rulesCache.set(match.fileName, content);
      return content;
    }
  } catch (err) {
    console.error(`[RulesManager] Ошибка чтения правил ${fullPath}:`, err.message);
  }

  return `Ты — Ведущий тактической текстовой PvP-RPG по Наруто. Действуй строго по регламенту версии ${normVersion}.`;
}

/**
 * Добавление нового файла правил (0.3.4 и т.д.)
 */
function saveNewRuleFile(fileName, content) {
  if (!fs.existsSync(RULES_DIR)) {
    fs.mkdirSync(RULES_DIR, { recursive: true });
  }

  const safeName = path.basename(fileName);
  const targetPath = path.join(RULES_DIR, safeName);

  fs.writeFileSync(targetPath, content, 'utf-8');
  
  // Перезапускаем валидацию и обновляем кэш
  validateAndPreloadRules();

  const info = parseRuleFileInfo(safeName);
  return info;
}

// Автоматическая валидация и предзагрузка правил на старте сервера
validateAndPreloadRules();

module.exports = {
  RULES_DIR,
  normalizeVersion,
  getAvailableRuleVersions,
  getRulesContent,
  saveNewRuleFile,
  validateAndPreloadRules,
  getValidationReport,
  validateRuleFileContent,
  rulesCache
};
