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
  if (!features.hasRule72b) errors.push(`[${version}] Отсутствует правило 7.2.б (Тело / запрет уклонения при > 2.0x)`);

  if (version === '0.3.2' || version === '0.3.3') {
    // Номера 214–224 перечислены в разделе 4, остальные в разделе 6.
    const modes = content.split(/^# 4\./m)[1]?.split(/^# 5\./m)[0] ?? '';
    const catalogue = modes + '\n' + (content.split(/^# 6\./m)[1]?.split(/^# 7\./m)[0] ?? '');
    const ids = [...catalogue.matchAll(/^(?:\*\*)?(\d{1,3})\.\s/gm)].map(m => Number(m[1])).sort((a, b) => a - b);
    features.fullCatalogue = ids.length === 248 && ids.every((id, i) => id === i + 1);
    if (!features.fullCatalogue) errors.push(`[${version}] Нарушена нумерация каталога техник 1–248`);
    features.completeRound = ['# 2. ХОД ИГРЫ', 'РУКОПАШНЫЙ РАУНД:', 'СКРЫТАЯ ПОДГОТОВКА:', '# СТАРТ']
      .every(marker => content.includes(marker));
    if (!features.completeRound) errors.push(`[${version}] Отсутствуют обязательные разделы проведения боя`);
  }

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
  rulesCache.clear();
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

      if (foundVersions.has(info.version)) {
        validationReport.errors.push(`Версия ${info.version} уже загружена, файл ${f} пропущен`);
        validationReport.valid = false;
        continue;
      }
      if (val.valid) {
        rulesCache.set(info.version, content);
        rulesCache.set(`v${info.version}`, content);
        rulesCache.set(f, content);
        rulesCache.set(f.toLowerCase(), content);
      }

      foundVersions.add(info.version);

      validationReport.versions[info.version] = {
        fileName: f,
        fullPath,
        sizeBytes: Buffer.byteLength(content),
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

  let title = fileName.replace(/\.md$/i, '');

  const vMatch = fileName.match(/v?(\d+)[_.](\d+)[_.](\d+)/i);
  if (!vMatch) return null;
  const version = `${vMatch[1]}.${vMatch[2]}.${vMatch[3]}`;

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
  return Object.values(validationReport.versions)
    .filter(v => v.valid)
    .map(({ fileName }) => {
      const { version, title } = parseRuleFileInfo(fileName);
      return { version, title, fileName };
    })
    .sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }));
}

function normalizeVersion(version) {
  const v = String(version || '0.3.3').trim().toLowerCase();
  if (v === 'base' || v.startsWith('базов')) return '0.3.2';
  if (v === 'tactical' || v.startsWith('такт')) return '0.3.3';
  const match = v.match(/^(?:naruto_gm_prompt_)?v?(\d+)[_.](\d+)[_.](\d+)(?:[ _-].*|\.md)?$/);
  return match ? match.slice(1, 4).join('.') : v;
}

// Запрещаем незаметную подмену одной версии другой или усечённой заглушкой.
function getRulesContent(version) {
  const key = normalizeVersion(version);
  if (!rulesCache.has(key)) throw new Error('Неизвестная или повреждённая версия правил: ' + key);
  return rulesCache.get(key);
}

/**
 * Добавление нового файла правил (0.3.4 и т.д.)
 */
function saveNewRuleFile(fileName, content) {
  if (!fs.existsSync(RULES_DIR)) {
    fs.mkdirSync(RULES_DIR, { recursive: true });
  }

  const safeName = path.basename(fileName);
  const candidate = parseRuleFileInfo(safeName);
  if (!candidate || safeName !== fileName) throw new Error('Нужно имя Markdown-файла с версией.');
  const existing = validationReport.versions[candidate.version];
  if (existing && existing.fileName !== safeName) throw new Error('Этот номер версии уже занят.');
  const validation = validateRuleFileContent(candidate.version, content, safeName);
  if (!validation.valid) throw new Error(validation.errors.join(' '));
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
