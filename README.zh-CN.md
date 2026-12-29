<div align="center">

# AI 笔记工具 · AI Notes

**面向个人知识管理和小团队协作的 AI 智能 Web 笔记。**

[English](README.md) · 简体中文

[![Vue 3.5](https://img.shields.io/badge/Vue-3.5-42b883)](https://vuejs.org/)
[![Spring Boot 3.2](https://img.shields.io/badge/Spring%20Boot-3.2-6db33f)](https://spring.io/projects/spring-boot)
[![Java 17](https://img.shields.io/badge/Java-17-orange)](https://openjdk.org/)
[![MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

[图文功能手册](docs/FEATURES.md) · [安装与配置](docs/SETUP.md)

</div>

![AI 笔记工作区：文档编辑与上下文 AI 助手](docs/screenshots/workspace.png)

*改版后的真实浏览器界面，使用虚构笔记及模拟接口截取。*

## 项目简介

AI Notes 将个人笔记、团队空间、文档编辑和知识组织集中在同一工作区。Markdown、富文本编辑可与上下文 AI 助手同屏使用，另有独立 AI 对话工作区。支持桌面和移动浏览器适配及浅色/深色主题。

## 功能亮点

- **编辑与整理：** 多层文件夹、标签、自定义属性、收藏、卡片/表格/看板视图、模板和全文搜索。
- **AI 辅助：** 模型选择、摘要、润色、提炼待办、知识问答和关联笔记建议（需有效 AI 服务配置）。
- **知识工作区：** 笔记链接、知识图谱及自由画布。
- **协作与管理：** 团队空间与角色、可设置密码和有效期的分享、评论、版本历史、附件、通知、回收站和操作日志入口。
- **导出：** Markdown、PDF 和 Word 后端端点，具体可用性取决于权限和后端配置。

上述为现有代码提供的能力，不代表每项外部集成已完成真实联验。

## 截图与文档

| 工作区 | 实拍预览 |
| --- | --- |
| 首页与最近编辑 | ![首页](docs/screenshots/home.png) |
| 笔记集合 | ![表格视图](docs/screenshots/notes-table.png) |
| 知识图谱 | ![知识图谱](docs/screenshots/knowledge-graph.png) |

- [详细图文功能手册](docs/FEATURES.md)
- [安装、配置与验证说明](docs/SETUP.md)
- [前端开发资料](frontend/README.md) · [后端开发资料](backend/README.md)（原资料保留，部分路径较旧）

## 项目结构

| 目录 | 用途 |
| --- | --- |
| frontend/ | Vue 3.5、TypeScript、Vite 8、Element Plus、Vditor、Tiptap 与 Pinia |
| backend/ | Java 17、Spring Boot 3.2、MyBatis Plus、MySQL、Redis、FTP 文件存储 |
| docs/sql/ | 现有增量 SQL，不是完整空库建表脚本 |
| .github/workflows/ | 原有 main 分支 Jpom 构建触发工作流 |

## 从源码运行

准备 Node.js 22.x、npm、JDK 17 和 Maven。先配置隔离的本地数据库、Redis 和 FTP；当前仓库缺少完整空库建表脚本，请阅读 [SETUP](docs/SETUP.md)。

~~~bash
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
~~~

前端：http://127.0.0.1:3001。配置好隔离后端后，在 backend/ 运行 mvn spring-boot:run；默认 8093 端口、/api 上下文。不要将演示或测试指向生产数据。

## 许可证

[MIT License](LICENSE)。第三方依赖及外部服务遵循各自许可及使用条款。
