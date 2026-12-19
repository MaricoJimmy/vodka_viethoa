// Áp các thay đổi Việt hóa lên code gốc của upstream. Workflow sync-release.yml gọi file này sau khi
// thay toàn bộ cây thư mục bằng bản mới của skuza-oss/vodka, nên không bao giờ có xung đột merge.
// MỌI sửa đổi ngoài danh sách OURS trong sync.sh phải nằm ở đây, nếu không lần đồng bộ sau sẽ mất.
import { readFileSync, writeFileSync } from 'node:fs'

const REPO = 'MaricoJimmy/vodka_viethoa'
const T = 'launcher/src-tauri/src/'
const problems = []

/** Mỗi sửa đổi: [mẫu, thay thế, 'warn' nếu thiếu cũng vẫn phát hành được]. */
function patch(file, edits) {
  let text = readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
  for (const [from, to, level] of edits) {
    const next = text.replace(from, () => to)
    if (next !== text) text = next
    else if (level === 'warn') console.log(`::warning::viethoa: không tìm thấy ${from} trong ${file}`)
    else problems.push(`${file}: ${from}`)
  }
  writeFileSync(file, text)
}

// Ngôn ngữ: đăng ký "vi" và đặt làm mặc định.
patch('launcher/src/types.ts', [["  | 'auto'\n", "  | 'auto'\n  | 'vi'\n"]])
patch('launcher/src/i18n.ts', [
  ["  ['en', 'English'],\n", "  ['vi', 'Tiếng Việt'],\n  ['en', 'English'],\n"],
  ['  en: async () => ({}),\n', "  en: async () => ({}),\n  'vi': async () => (await import('./locales/vi')).default,\n"],
  ["\n  return 'en'\n", "\n  return 'vi'\n"],
])
patch(T + 'config.rs', [
  ['fn default_language() -> String {\n    "auto".into()', 'fn default_language() -> String {\n    "vi".into()'],
  ['SUPPORTED_LANGUAGES: &[&str] = &[\n    "auto",', 'SUPPORTED_LANGUAGES: &[&str] = &[\n    "auto", "vi",'],
])
patch(T + 'tests_contract.rs', [['assert_eq!(loaded.language, "auto");', 'assert_eq!(loaded.language, "vi");', 'warn']])

// Cập nhật từ repo Việt hóa. Nguồn dự phòng là bản sao JSON của release trên nhánh release-meta:
// không bị giới hạn 60 lần/giờ của API GitHub, hay gặp khi dùng chung IP VPN (1.1.1.1/WARP).
patch(T + 'updater.rs', [
  ['pub const REPO: &str = "skuza-oss/vodka";', `pub const REPO: &str = "${REPO}";`],
  ['Source::GitHub => "https://api.github.com/repos/skuza-oss/vodka/releases"', `Source::GitHub => "https://api.github.com/repos/${REPO}/releases"`],
  ['Source::Mirror => "https://git.gtahub.st/api/v1/repos/skuza/vodka/releases"', `Source::Mirror => "https://raw.githubusercontent.com/${REPO}/release-meta"`],
  ['Source::Mirror => "https://git.gtahub.st/skuza/vodka/releases".to_owned()', 'Source::Mirror => format!("https://github.com/{REPO}/releases")'],
  ['Source::Mirror => "git.gtahub.st"', 'Source::Mirror => "raw.githubusercontent.com"'],
  ['"git.gtahub.st" => Some(Source::Mirror)', '"raw.githubusercontent.com" => Some(Source::Mirror)'],
  ['git.gtahub.st: {mirror:#}', 'raw.githubusercontent.com: {mirror:#}', 'warn'],
  ['git.gtahub.st download failed', 'Mirror download failed', 'warn'],
])
patch(T + 'updater/history.rs', [['Source::Mirror => "?limit=100"', 'Source::Mirror => "/list"']])
patch(T + 'main.rs', [['("releases", "https://github.com/skuza-oss/vodka/releases")', `("releases", "https://github.com/${REPO}/releases")`]])

// Giao diện và README.
patch('launcher/src/shell.ts', [[
  '<b data-tauri-drag-region>VODKA</b>',
  '<span class="brand-text" data-tauri-drag-region><b data-tauri-drag-region>VODKA</b><small data-tauri-drag-region>made by Vu Tung</small></span>',
  'warn',
]])
patch('launcher/src/main.ts', [["import './theme.css'\n", "import './theme.css'\nimport './viethoa.css'\n", 'warn']])
patch('README.md', [[
  /^# VODKA\n/m,
  `# VODKA\n\n> **Bản Việt hóa — made by Vu Tung.** Launcher có thêm tiếng Việt (mặc định), tự cập nhật từ [${REPO}](https://github.com/${REPO}/releases). Dựa trên VODKA của skuza, giấy phép GPL-3.0; mọi bản quyền gốc được giữ nguyên.\n`,
  'warn',
]])

if (problems.length) {
  console.error(`::error::viethoa: upstream đã đổi các đoạn sau, cần sửa viethoa/apply.mjs:\n${problems.join('\n')}`)
  process.exit(1)
}
