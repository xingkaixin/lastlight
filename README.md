# 最后一座灯塔

网页单机塔防 MVP。技术栈：pnpm workspace、Turbo、Vite、React、Phaser、TypeScript、IndexedDB、PWA。

## 开发

```bash
pnpm install
pnpm --filter @lastlight/game dev
```

本地地址：

```text
http://localhost:5173/
```

## 验证

```bash
pnpm typecheck
pnpm build
```

## 资源

原始生成图在 `assets/generated/`，切好的游戏资源在 `assets/sliced/`。

重新切图：

```bash
python3 tools/slice_generated_assets.py
```

游戏运行时读取 `assets/sliced/manifest.json`，Vite 通过 `apps/game/vite.config.ts` 的 `publicDir` 直接服务 `assets/`。
