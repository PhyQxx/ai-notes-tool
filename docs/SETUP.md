# AI Notes · 安装、配置与验收

[返回中文首页](../README.zh-CN.md) · [图文手册](FEATURES.md)

## 1. 当前技术运行基线

| 项目 | 当前源码 |
| --- | --- |
| 前端 | Vue 3.5、TypeScript 5.9、Vite 8、Element Plus 2.13、Vditor 3.11、Tiptap 2.x |
| 后端 | Java 17、Spring Boot 3.2.0，Maven |
| 依赖 | MySQL、Redis、FTP 文件存储；可选 AI 服务 |
| 开发前端 | Vite 3001，/api → localhost:8093 |
| 后端 | 8093，/api 上下文，默认 dev profile |
| 许可 | [MIT](../LICENSE) |

旧资料中的 MinIO、3000 端口、完整 init.sql 和 Docker Compose 启动不能直接照搬。源代码已迁移 FTP，实际端口 3001/8093，仓库没有完整初始化 SQL 或根 Compose 文件。原独立 README 保留，冲突以此页当前核验基线为准。

## 2. 准备环境及数据库

安装 Node.js 22.x、npm、JDK 17、Maven；使用 node -v、java -version、mvn -v 确认。准备隔离的 MySQL、Redis 及 FTP 目录，不使用正式库生成测试账号、笔记和附件。

现有：[用户 AI 配置增量 SQL](sql/V2__user_ai_config.sql) 与 [通知表 SQL](../backend/src/main/resources/db/notification.sql)。两份均非完整建库脚本。如果从空库运行，需要由维护者提供完整迁移基线或经授权导出的版本匹配、仅表结构的开发 schema。核对索引、约束及应用版本后执行，禁止用正式库当临时初始化来源。

## 3. 后端启动

配置来源：[application.yml](../backend/src/main/resources/application.yml)、[application-dev.yml](../backend/src/main/resources/application-dev.yml)、[application-prod.yml](../backend/src/main/resources/application-prod.yml)。

| 环境变量 | 用途 |
| --- | --- |
| SPRING_PROFILES_ACTIVE | dev 或 prod，核对目标环境 |
| DB_URL / SPRING_DATASOURCE_URL | dev JDBC 地址或标准 Spring Boot 覆盖 |
| DB_USERNAME / DB_PASSWORD、SPRING_DATASOURCE_USERNAME / SPRING_DATASOURCE_PASSWORD | 最小权限数据库账户，dev 用 Spring Boot 环境覆盖 |
| DB_HOST / DB_PORT | prod JDBC 主机和端口；独立库名可显式指定 URL |
| REDIS_HOST / REDIS_PORT / REDIS_PASSWORD | prod Redis；dev 核对源码或标准 Spring 环境覆盖 |
| FTP_HOST / FTP_PORT / FTP_USERNAME / FTP_PASSWORD | FTP 服务与独立权限账户 |
| FTP_PATH / FTP_URL_PREFIX | 独立存储目录及经授权访问前缀 |
| JWT_SECRET | 自行生成的私有高强度密钥 |
| DEEPSEEK_API_KEY / GLM_API_KEY | 可选 AI 服务凭据；用户设置也可以维护配置 |

[.env.example](../.env.example) 为环境示意，Spring Boot 不会因为该文件存在自动加载全部变量。不要提交真实凭据或复制样例默认密码。配置正确的数据源、Redis 和 FTP 后：

~~~bash
cd backend
mvn spring-boot:run
~~~

默认 http://127.0.0.1:8093/api。启动后查日志、配置和认证，再验证存储及 AI 连接。Knife4j/OpenAPI 的文档访问以实际上下文、配置及权限为准，不应无条件公网开放。

## 4. 前端与构建

~~~bash
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
# 构建生产静态产物
npm run build
# 实际 app 类型检查
npx vue-tsc --noEmit -p tsconfig.app.json
~~~

打开 http://127.0.0.1:3001。当前开发代理覆盖 /api；实际多人协作须额外核对 WebSocket 的 /ws 路径和升级头。生产输出 frontend/dist/。新版 Vite 插件从已安装的 Vditor 发布本地语言、渲染及图表资源，避免 CDN 资源缺失导致空白正文；较大的可选图表资源按需加载。构建大分包告警不等同于失败。

## 5. 发布与安全

后端 mvn clean package 生成 JAR，实际环境由部署系统管理。[Jpom main 构建触发工作流](../.github/workflows/jpom-main-build.yml) 可能在 main 推送后执行；发布前先检查构建和项目。前端 SPA 路由需回退到 index.html，API 和 WebSocket 需按部署地址转发。[nginx.conf](../frontend/nginx.conf) 内的后端容器地址端口与开发 8093 不同，须按实际情况配置。

采用最小权限 DB/FTP、Redis 认证、高强度 JWT；资料传外部 AI 必须获得适用授权。数据库和附件备份需保持一致，管理员备份导入属于高风险操作，先在独立恢复环境验证，禁止正式库试验。

## 6. 本次验收记录

- 实际前端生产构建通过，Vite 配置类型通过。App TypeScript 存量 52→39 项，未新增，但**未达到全量类型检查通过**。
- 真实隔离浏览器使用虚构资料和本地模拟 API，渲染 22 个桌面、移动、共享及登录注册视图，额外查看表格、看板、模板、分享弹框。富文本/Markdown 正文和模拟 AI 摘要、关联建议、顶部/移动导航、侧栏开合实测通过。
- 未连接生产 DB、FTP、AI 或 WebSocket；真实多人协作、角色权限、真实登录注册、附件上传下载、导出打印、历史恢复、空库初始化、备份恢复和正式发布待联验。
- 本次整理未修改业务代码，未提交、推送或发布。原项目代码的未提交改动原样保留。
