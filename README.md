<div align="center">
  <a href="https://clashconfig-studio.vercel.app/">
    <img src="src/logo.svg" width="84" alt="ClashConfig Studio 蓝猫标志">
  </a>

  <h1>ClashConfig Studio</h1>

  <p>在浏览器里为 Android 和桌面端生成 Mihomo 配置。<br>
  填一次订阅，分别调整两端的分流规则，下载各自的 YAML。</p>

  <p>
    <strong><a href="https://clashconfig-studio.vercel.app/">打开在线生成器 ↗</a></strong>
    &nbsp; · &nbsp;
    <a href="#快速开始">快速开始</a>
    &nbsp; · &nbsp;
    <a href="providers/">自写规则集</a>
    &nbsp; · &nbsp;
    <a href="https://github.com/mochenya/clash-config-studio/issues">反馈问题</a>
  </p>

  <a href="https://clashconfig-studio.vercel.app/">
    <img src="docs/preview.png" width="100%" alt="ClashConfig Studio 配置概览，左侧为桌面端浅色界面，右侧为 Android 深色界面">
  </a>
</div>

## 快速开始

准备一个自己的订阅链接和兼容 Mihomo 的客户端。项目提供配置模板，不提供代理节点。

1. **选平台**　打开[在线生成器](https://clashconfig-studio.vercel.app/)，在「配置概览」选择 Android 或 Desktop。
2. **加订阅**　在「上游订阅」填写名称和链接。使用多个订阅时，可以给节点加上不同的前缀。
3. **调规则**　在「分流规则」拖动已有规则、停用或移除不需要的条目。规则从上到下匹配，优先命中的放在前面。
4. **导出**　在「预览与导出」核对变更，点击「下载配置」，将 YAML 导入客户端。

> [!WARNING]
> 页面预览会隐藏订阅地址和密钥，下载的 YAML 则可能包含明文凭据。请勿把私用文件上传到公开仓库或附在 Issue 里。

## 选择模板

| 使用场景 | 模板 | 平台功能 |
| --- | --- | --- |
| Android 日常使用 | [android.yaml](configs/yaml/android.yaml) | 可开关广告过滤 |
| Android 访问私有网络 | [android.tailscale.yaml](configs/yaml/android.tailscale.yaml) | 开启 Tailscale 后可用 MagicDNS，支持子网路由和出口节点 |
| 桌面端 | [desktop.yaml](configs/yaml/desktop.yaml) | 可配置外部控制与面板，沿用模板的 TUN 和进程分流 |

**模板更新后怎么办？** 在「模板更新」里确认应用新版本，个人设置会保留。已经导入客户端的文件不会自动变化，需要重新下载并导入。

## 数据保存在何处？

配置在浏览器中生成，个人设置保存在当前浏览器的 IndexedDB 中。点击页面顶部的存储按钮，可以选择保护方式。

| 模式 | 重新打开页面时 |
| --- | --- |
| **本机自动加密**（默认） | 自动载入。能使用同一浏览器配置文件的人也能查看配置。 |
| **主密码保护** | 输入主密码后解锁。忘记密码无法找回。 |
| **不保存敏感数据** | 保留普通设置，刷新后清空订阅和密钥。 |

换设备、换浏览器或清除站点数据前，先选择 **导出加密备份**。在新环境中选择 **恢复加密备份**，输入备份密码即可。

<details>
<summary><strong>本地开发与静态部署</strong></summary>

使用 Node.js 和 pnpm，在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| 命令 | 用途 |
| --- | --- |
| `pnpm test` | 验证模板一致性和配置覆盖行为 |
| `pnpm lint` 和 `pnpm format:check` | 检查代码质量与格式 |
| `pnpm smoke` | 开发服务器运行在 5173 端口时，用 Playwright Chromium 检查页面、存储和下载 |
| `pnpm build` | 生成公开模板清单、检查类型并构建静态站点 |

部署时以仓库根目录为工作目录，构建命令为 `pnpm build`，仅发布 `dist/`。公网访问使用 HTTPS，以支持 Web Crypto。

[模板构建脚本](scripts/templates.mjs) 只读取上表中的三份公开模板。[配置生成器](src/config.ts) 负责应用用户设置，未修改设置时保留原始模板内容。

</details>
