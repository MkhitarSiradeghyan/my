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

## 2. Добавьте секреты в Cloudflare Worker

После первого deploy откройте Cloudflare Dashboard → Workers & Pages → personal-chess-coach-api → Settings → Variables and Secrets.

Добавьте как **Secret**:
- `OPENAI_API_KEY`
- `APP_ACCESS_TOKEN`

Сохраните и выполните повторный deploy через GitHub Actions, если панель Cloudflare попросит обновить Worker.

## 3. Опубликуйте backend

В GitHub откройте Actions → Deploy chess coach AI backend → Run workflow.

После успешного запуска откройте Cloudflare Dashboard → Workers & Pages → personal-chess-coach-api. Скопируйте адрес вида:
`https://personal-chess-coach-api.<ваш-subdomain>.workers.dev`

## 4. Подключите интерфейс

Откройте GitHub Pages сайта и нажмите «Настроить подключение» в чате:
- Адрес сервера: URL Worker из Cloudflare.
- Код доступа: значение `APP_ACCESS_TOKEN`, которое вы создали на шаге 1.

Нажмите «Проверить и сохранить». После статуса «Тренер на связи» можно вести диалог.

## Архитектура и данные

- OpenAI Responses API отвечает за диалог и обучение.
- StockfishOnline анализирует переданную позицию; движок может быть временно недоступен.
- История переписки и учебный профиль сохраняются в localStorage браузера, а не в базе данных. Они доступны на том же устройстве и в том же браузере.
- Запросы к OpenAI отправляются с `store: false`; приложение само передаёт недавнюю историю чата.
- GitHub Pages никогда не получает OpenAI API key.
- Если вы очистите данные браузера, локальная история исчезнет. Экспортируйте PGN важных партий отдельно.

Модель по умолчанию задаётся в `wrangler.toml` как `gpt-6.3-astra`. Если эта модель недоступна вашему API-проекту, поменяйте `OPENAI_MODEL` на модель, разрешённую в вашем OpenAI Platform, затем повторно разверните Worker.
