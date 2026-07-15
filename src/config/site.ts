export const siteConfig = {
  name: "AI Video Studio",
  nameZh: "AI 视频工坊",
  description: "基于垂直领域的 AI 视频生成平台，专注电商营销视频创作",
  url: process.env.NEXTAUTH_URL || "http://localhost:3000",
  nav: {
    main: [
      { label: "首页", href: "/" },
      { label: "模板市场", href: "/templates" },
      { label: "视频创作", href: "/create" },
      { label: "图片创作", href: "/create/image" },
      { label: "积分购买", href: "/pricing" },
    ],
  },
  footer: {
    copyright: "© 2026 AI Video Studio. All rights reserved.",
  },
};
