import { ArrowUpRight, ShieldCheck, FileWarning } from "lucide-react";
import avatar from "./mochenya.png";

export function Author() {
  return (
    <article className="author">
      <div className="poster">
        <div>
          <small>你好，我是</small>
          <h2>MoChenYa</h2>
          <a href="https://github.com/mochenya" target="_blank" rel="noopener noreferrer">
            GitHub @mochenya <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
        <img src={avatar} alt="MoChenYa 的 GitHub 头像" width="320" height="320" />
      </div>
      <h3>
        <ShieldCheck aria-hidden="true" />
        隐私与凭据
      </h3>
      <p>
        配置在浏览器里生成。默认在本机加密并自动载入。共用设备建议开启主密码保护，或选择不保存敏感数据。清除站点数据会删除这些记录。
      </p>
      <p>
        <strong>下载的 YAML 可能包含明文订阅链接和密钥。</strong>
        请妥善保管，不要把文件上传到公开仓库或发到群聊里。
      </p>
      <h3>
        <FileWarning aria-hidden="true" />
        免责声明
      </h3>
      <p>
        这是个人维护的配置工具，与 Mihomo 或 Clash
        官方无关，不提供代理节点或订阅服务。我无法保证第三方订阅和规则集的安全性、可用性，也无法保证模板适配所有客户端。
      </p>
      <p>请遵守所在地的法律法规和网络使用规定，自行评估使用风险。导入前请备份原配置。</p>
    </article>
  );
}
