# @oxiul/i18n

## 0.4.1

### Patch Changes

- [`e9b4e18`](https://github.com/oxiul/utils/commit/e9b4e18e0e0219bc4ca374198b9ad25b5a9c0f80) Thanks [@luixo](https://github.com/luixo)! - Proper types returned from Tanstack integration

## 0.4.0

### Minor Changes

- [`7b9ca89`](https://github.com/oxiul/utils/commit/7b9ca898acbf527139d1b686ed27a87526c75ac4) Thanks [@luixo](https://github.com/luixo)! - Pass the initial language to `initialize(initialLanguage)` instead of `createI18nContext`. Initialization is required before loading namespaces or changing the language. Tanstack integration is reworked. Backend handlers simplified to a single argument.

- [`d6adf39`](https://github.com/oxiul/utils/commit/d6adf397ef8024e4994b64c529c27c971cba7ae5) Thanks [@luixo](https://github.com/luixo)! - Cookie is now manager via `window.cookieStore`, `getLanguageFromRequest` and `applyI18nContext` became async.

## 0.3.1

### Patch Changes

- [`28c333f`](https://github.com/oxiul/utils/commit/28c333f168cf6a122293cc8ee7320fba97a28a21) Thanks [@luixo](https://github.com/luixo)! - Fix error reporting on "and" format

## 0.3.0

### Minor Changes

- [`36b9960`](https://github.com/oxiul/utils/commit/36b99605a299bb0266e177821d4b4543360fa7e5) Thanks [@luixo](https://github.com/luixo)! - Fixed events & change language function

## 0.2.0

### Minor Changes

- [`3ad4245`](https://github.com/oxiul/utils/commit/3ad4245766bb4721dd8fdadf49f275ce036c03ac) Thanks [@luixo](https://github.com/luixo)! - Server functions moved to a separate entry point

## 0.1.0

### Minor Changes

- [`1fbcee5`](https://github.com/oxiul/utils/commit/1fbcee5f5b30634fdcb81771aa18fe8cde3cd255) Thanks [@luixo](https://github.com/luixo)! - Initial release
