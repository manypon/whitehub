<div align="center">

# ◇ WHITEHUB

**Локальное рабочее пространство для Windows**

Задачи, сниппеты, файлы и личные каталоги — в одном настольном приложении.

[![CI](https://github.com/manypon/whitehub/actions/workflows/ci.yml/badge.svg)](https://github.com/manypon/whitehub/actions/workflows/ci.yml)
[![Windows release](https://github.com/manypon/whitehub/actions/workflows/release.yml/badge.svg)](https://github.com/manypon/whitehub/actions/workflows/release.yml)
[![Release](https://img.shields.io/github/v/release/manypon/whitehub?display_name=tag&color=F5A647)](https://github.com/manypon/whitehub/releases)
![Electron](https://img.shields.io/badge/Electron-42.1.0-9FEAF9?logo=electron&logoColor=15151B)
![Windows](https://img.shields.io/badge/Windows-x64-0078D4?logo=windows)
![Language](https://img.shields.io/badge/Русский-интерфейс-F5A647)

[Скачать](https://github.com/manypon/whitehub/releases/latest) ·
[Возможности](#возможности) ·
[Разработка](#разработка) ·
[Автоматизация](#cicd) ·
[Безопасность](SECURITY.md)

<p><img src="docs/assets/dashboard.png" width="950" alt="Главная панель WhiteHub с демонстрационными записями"></p>

*Скриншот актуального интерфейса с тестовыми записями.*

</div>

---

## Возможности

| Модуль | Что доступно |
|:---|:---|
| **Главная** | Реальная статистика из локальных записей, поиск, история действий, быстрый доступ |
| **Discord** | Ручной каталог профилей и переход на официальный Discord для управления своими устройствами |
| **Сниппеты** | Код, языки, теги, поиск, редактирование и копирование |
| **Файлы** | Просмотр выбранной папки, переход по её каталогам, открытие файлов и Проводника |
| **Задачи** | Сроки, приоритеты, отметки выполнения и фильтры |
| **Почта** | Справочник адресов и переход к официальным почтовым сервисам |
| **Настройки** | Темы, акценты, плотность, стартовый раздел, системный трей, проверка обновлений, экспорт и импорт JSON |

WhiteHub не является продуктом Discord или почтовых провайдеров. Приложение не извлекает токены, пароли, cookies, коды входа или сохранённые сессии из других приложений. Аккаунты добавляются вручную.

## Установка

1. Откройте [Releases](https://github.com/manypon/whitehub/releases).
2. Скачайте `WhiteHub-1.1.0.0-Setup-x64.exe` (обычная установка без прав администратора) или portable ZIP и распакуйте **весь** архив.
3. Запустите установщик или `WhiteHub.exe` внутри портативной папки WhiteHub.

Для готовой сборки Node.js и npm не нужны. Выпуск не имеет отдельной цифровой подписи WhiteHub; Windows может показать предупреждение. Файл SHA-256 опубликован вместе с архивом для проверки целостности.

## Разработка

Требуется Node.js 24+.

```bash
git clone https://github.com/manypon/whitehub.git
cd whitehub
npm ci
npm start
```

```bash
npm run check     # проверка версии и синтаксиса
npm test          # unit-тесты модели данных
npx playwright install chromium
npm run test:ui   # проверка интерфейса с тестовым IPC
```

### Обновления

WhiteHub автоматически проверяет стабильные выпуски официального репозитория при запуске и каждые 6 часов. В настройках можно включить автоматическое скачивание установщика, которое проверяет размер и SHA-256 по GitHub Releases. Проверенные файлы помечаются Windows как скачанные из интернета. Программа не запускает установщик без вашего участия: откройте его из папки обновлений. Выпуски не подписаны отдельным сертификатом издателя.

### Структура

```text
whitehub/
├── .github/workflows/    # CI и автоматические релизы
├── renderer/
│   ├── views/            # отдельные модули
│   ├── app.js            # состояние, маршрутизация, действия
│   ├── index.html
│   └── style.css
├── installer/            # Inno Setup
├── lib/                  # защита записей и проверяемые обновления
├── main.js               # основной процесс Electron
├── preload.js            # ограниченный IPC-интерфейс
├── store.js              # валидация локальных записей
├── test/                 # unit-тесты и UI smoke-test
├── scripts/              # проверка версии и исходников
├── build-win.ps1         # сборка Windows x64
└── release-version.json  # четырёхкомпонентная версия
```

## CI/CD

| Событие | Действие |
|:---|:---|
| Push в ветку / PR | Синтаксис, unit-тесты, Chromium UI smoke-test |
| Push в `main` с новой версией | Проверка кандидата, сборка ZIP и Setup EXE, тест установки, SHA-256 и GitHub Release |
| Git-тег `vX.Y.Z.B` | Сборка соответствующей версии, если коммит входит в `main` |
| Публикация релиза | Загрузка отсутствующих файлов сборки |
| Ручной запуск workflow | Сборка отсутствующего релиза из `main` |

Уже завершённые релизы не перезаписываются. Для выпуска новой версии измените `release-version.json` (например, `1.0.0.1`), а при изменении первых трёх компонентов синхронизируйте `package.json` и `package-lock.json`. После merge в main релиз появится автоматически при успешных проверках. Номер npm остаётся обычным SemVer из трёх компонентов.

Локальная сборка (Windows PowerShell):

```powershell
pwsh -File ./build-win.ps1 -Installer
```

## Ветки и коммиты

- `main` — интегрированная версия для выпусков.
- `develop` — точка для следующего цикла разработки.
- `feature/*` — тематические ветки интерфейса, файлов, задач и других модулей.
- `ci/*` — проверка и релизная автоматизация.
- `release/*` — подготовка версионирования.

Используются [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `ci:`, `build:`, с тематическими scope. История сохраняет реальные этапы импорта исходного проекта и модульного рефакторинга.

## Локальные данные

Записи сохраняются в каталоге Electron `userData` (обычно `%APPDATA%\WhiteHub`). Начиная с 1.1 локальный файл шифруется системным хранилищем (Windows DPAPI). При первом запуске прежний открытый JSON автоматически мигрирует, при ошибке исходные данные не перезаписываются. Импорт и экспорт JSON остаются переносимыми, но экспортированный JSON не зашифрован. Не сохраняйте в заметках секреты. Подробнее: [SECURITY.md](SECURITY.md).

---

<div align="center">

**WhiteHub** · Electron · Windows x64

</div>
