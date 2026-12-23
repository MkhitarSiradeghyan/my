# Настройка личного шахматного тренера

Фронтенд остаётся на GitHub Pages. Защищённый AI API работает в Cloudflare Workers.

## 1. Создайте секреты GitHub

Откройте репозиторий → Settings → Secrets and variables → Actions → New repository secret.

Добавьте:
- `CLOUDFLARE_API_TOKEN` — API token Cloudflare с разрешением Workers Scripts: Edit.
- `CLOUDFLARE_ACCOUNT_ID` — Account ID из панели Cloudflare.
- `OPENAI_API_KEY` — API key из OpenAI Platform.
- `APP_ACCESS_TOKEN` — придумайте длинный случайный пароль (не менее 32 символов). Не используйте пароль от GitHub или OpenAI.

Никогда не помещайте ключи в исходный код, Issues или публичные сообщения.

## 2. Секреты Worker\n\nWorkflow автоматически передаёт `OPENAI_API_KEY` и `APP_ACCESS_TOKEN` в Cloudflare как зашифрованные Worker Secrets при каждом запуске. Не добавляйте их в исходный код.\n
