# 仓库维护

项目仓库：https://github.com/doctmana/local-tab-organizer

当前采用 MIT 许可证。提交只纳入源码、测试、说明和公开示例截图。内部需求稿、社交草稿、浏览器数据、环境文件、密钥及生成包被 `.gitignore`（Git 忽略规则）排除。提交前仍需检查暂存区；忽略规则不会清理已提交的历史。

## 检查与打包

```sh
npm test
npm run package
git diff --cached --check
git diff --cached --stat
```

生成的扩展压缩包位于 dist，适合上传至 GitHub Releases（版本发布），无需提交到源码仓库。该包仍是开发测试版，GitHub 发布不等于 Chrome 网上应用店上架。

## 后续更新

检查变更和作者邮箱后再提交推送：

```sh
git status --short
git add .
git diff --cached
git commit -m "Describe the change"
git push
```

公开仓库会暴露提交作者邮箱；建议继续使用账户对应的 GitHub 隐藏邮箱。不要将真实标签页导出、私人网址或账号资料放入问题反馈或截图。
