import React from 'react'
export const AppShell = ({ children }) => <div className="app-shell">{children}</div>
export const ScreenMain = ({ children }) => <main className="app-main">{children}</main>
export const Screen = ({ children, className = '' }) => <div className={`fade-in space-y-4 ${className}`}>{children}</div>
