# ClashConfig Studio

ClashConfig Studio 把作者自用的 Mihomo 配置整理成可静态部署的生成器。用户在浏览器里选择平台、填写订阅、调整已有规则，下载 YAML 导入客户端。仓库维护公开模板和生成逻辑，不提供代理节点，也不托管用户的私人配置。

## 先守住数据边界

- `*.deploy.yaml` 可能含真实凭据。保持 Git 忽略，不读取、搜索、比较、格式化或打包。只有用户明确指定时才做不暴露内容的替换。处理模板要显式列出文件，禁止遍历整个配置目录。
- 真实订阅链接、Token 和密码不得进入日志、测试、提交、文档或回复。预览与差异都要脱敏。下载私用 YAML 前提示明文风险。测试使用虚构数据和独立浏览器上下文。
- 公开 DNS 上游只用 DoH 或 DoT，优先纯 IP，所有解析策略都禁止明文 UDP/TCP 53。保留 Tailscale 内部 MagicDNS 路由。
- 推送、发布、部署或修改共享资源前，说明目标、命令、影响和回滚方式，获得明确授权。运行 `scripts/deploy-config.sh` 会停止并重启本机服务，不能用它代替配置检查。

## 按改动选择入口

### 公开模板与规则

- [公开模板](configs/yaml/) 以 `android.yaml`、`android.tailscale.yaml`、`desktop.yaml` 为准。只有这三份进入站点。增减模板时同步 [构建白名单](scripts/templates.mjs)、[生成器](src/config.ts) 和 [回归测试](src/config.test.ts)。构建会生成版本清单和带内容哈希的模板目录。
- 无覆盖项时，生成结果必须与对应模板逐字节一致。修改字段只影响目标及必要依赖，保留 YAML 锚点、注释和平台差异。订阅变更同步检查 `proxy-providers` 与 `all-providers`。TUN 沿用模板，不开放开关。
- 规则从上到下匹配。专用规则优先，Tailscale 私网规则在通用私网规则之前，`MATCH` 固定末尾。[规则编辑](src/Rules.tsx) 仅操作已有规则。改规则标识时检查已保存的停用、移除和移动记录在模板更新后能否重放。
- [自写规则集](providers/) 保留 YAML 源文件和同名 MRS。修改域名源后在仓库根目录运行 `mihomo convert-ruleset domain yaml providers/<name>.yaml providers/<name>.mrs`，两者一起提交。引用使用 `format: mrs` 和 `.mrs` 地址，外部规则集优先 MRS。配置中的 GitHub 文件使用 `fastly.jsdelivr.net/gh/{owner}/{repo}@{branch}/{path}`。
- YAML 用两空格和 Prettier 默认格式。排查兼容性时对照实际 Mihomo 版本、[官方文档](https://wiki.metacubex.one/) 和 [上游源码](https://github.com/MetaCubeX/mihomo)。

### 前端与本地数据

- React、严格模式 TypeScript、ES2025。页面和交互从 [main.tsx](src/main.tsx) 进入。配置生成保持独立于 React，避免组件自行拼接 YAML。用中文注释解释规则顺序、凭据边界和兼容性约束。
- 复用 [表单控件](src/Controls.tsx) 和 [主题变量](src/style.css)。新增交互检查手机与桌面、深浅色、键盘焦点和弹窗溢出。界面增加中文字符时用 `uv run scripts/subset-font.py` 更新字体子集。
- [profile.ts](src/profile.ts) 负责恢复、自动保存和模式切换，[storage.ts](src/storage.ts) 负责 IndexedDB、Web Crypto 和模板缓存。先恢复再写入，解锁失败不能覆盖旧数据。数据库名 `mihomo-studio` 是兼容标识，改品牌时保留。
- 默认本机自动加密，主密码模式不持久化解密密钥。不保存敏感数据时，订阅、Tailscale Auth Key 和控制器密钥均不得落盘。修改存储格式时验证旧版迁移、错误密码、刷新恢复和备份导入。

## 验证与交付

在仓库根目录使用 pnpm，首次安装运行 `pnpm install --frozen-lockfile`。按改动选择检查。

| 改动 | 命令与验收 |
| --- | --- |
| 前端与构建脚本 | `pnpm lint`、`pnpm format:check`。需要格式化时用 `pnpm format`。 |
| 模板或生成器 | `pnpm test` 验证模板一致性与覆盖行为。语法检查不能证明真实分流命中。 |
| 页面、存储或下载 | `pnpm dev` 启动后，在另一个终端运行 `pnpm smoke`。需要本机 5173 端口和 Playwright Chromium，可用 `CHROME` 指定浏览器。 |
| 静态交付 | `pnpm build` 执行类型检查并打包。仅发布 `dist/`，使用 HTTPS 或本机 localhost 以支持 Web Crypto。 |
| Bash 脚本 | 对改动文件运行 `bash -n`。 |

提交使用 Conventional Commits，暂存后运行 `git diff --cached --check`。说明影响的平台、验证结果和未验证的运行行为。入口或流程变化时同步更新本指南。
