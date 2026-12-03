import React, { createContext, useContext, useState, useCallback } from 'react';

interface AdminContextValue {
  isLoggedIn: boolean;
  login: () => void;
  logout: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

const AUTH_KEY = 'admin_auth';

/**
 * 读取登录态。
 *
 * 登录态存在 localStorage 而不是 sessionStorage：打印站、出餐屏都是常开的 kiosk 页面，
 * 用 sessionStorage 时浏览器一重启（或崩溃恢复后新开标签）就掉登录，页面停在登录页、
 * 连实时订阅都不建，表现为「静默打印突然不出纸、要人工重新登录」。
 * 门店机器用独立的浏览器配置目录（--user-data-dir），后台「退出」会把这份状态一并清掉。
 * @returns 是否已登录
 */
function readAuth(): boolean {
  try {
    return localStorage.getItem(AUTH_KEY) === 'true' || sessionStorage.getItem(AUTH_KEY) === 'true';
  } catch {
    return false;
  }
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(readAuth);

  const login = useCallback(() => {
    try {
      localStorage.setItem(AUTH_KEY, 'true');
      // 旧版本写在 sessionStorage 里的残留一并清掉，避免两处状态打架
      sessionStorage.removeItem(AUTH_KEY);
    } catch { /* 隐私模式下写不进去，内存态仍然生效 */ }
    setIsLoggedIn(true);
  }, []);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(AUTH_KEY);
      sessionStorage.removeItem(AUTH_KEY);
    } catch { /* 同上 */ }
    setIsLoggedIn(false);
  }, []);

  return (
    <AdminContext.Provider value={{ isLoggedIn, login, logout }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
