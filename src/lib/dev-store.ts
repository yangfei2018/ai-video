// 开发模式：全局内存用户/积分存储，无需数据库
// 用 globalThis 防止 Next.js HMR 热更新清空数据

export interface DevUser {
  id: string;
  phone?: string | null;
  email?: string | null;
  password?: string | null;
  name?: string | null;
  role: string;
  credits: number;
  createdAt: Date;
}

const g = globalThis as any;
if (!g.__devUsers) g.__devUsers = [];
const users: DevUser[] = g.__devUsers;

export function findDevUser(phone?: string | null, email?: string | null): DevUser | undefined {
  if (phone) return users.find(u => u.phone === phone);
  if (email) return users.find(u => u.email === email);
  return undefined;
}

export function createDevUser(data: {
  phone?: string | null;
  email?: string | null;
  password?: string | null;
  name?: string | null;
}): DevUser {
  const user: DevUser = {
    id: `dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    ...data,
    role: "user",
    credits: 20,
    createdAt: new Date(),
  };
  users.push(user);
  console.log(`[用户] 已注册: ${user.email || user.phone} | 共 ${users.length} 个用户`);
  return user;
}
