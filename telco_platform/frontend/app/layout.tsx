import "./globals.css";

function NavLink({ href, children }: { href:string; children:React.ReactNode }){
  return (
    <a
      href={href}
      className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-zinc-200 hover:text-white hover:bg-white/10 transition">
      <span>{children}</span>
      <span className="w-1.5 h-1.5 rounded-full bg-white/30 group-hover:bg-white/60" />
    </a>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        {/* верхняя полоска-блик */}
        <div className="fixed inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none z-20" />

        <div className="shell py-8">
          {/* ШАПКА */}
          <header className="card flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-2xl bg-gradient-to-br from-blue-400/70 via-fuchsia-400/70 to-emerald-400/70 blur-[1px]" />
              <div className="relative -ml-8 size-9 rounded-2xl bg-gradient-to-br from-blue-500 via-fuchsia-500 to-emerald-500" />
              <div className="text-lg font-extrabold tracking-tight">Satcom</div>
            </div>

            <div className="flex items-center gap-3">
              <input className="input w-64" placeholder="Поиск…" />
              <button className="btn btn-primary">Создать</button>
              <div className="size-9 rounded-full bg-white/10 backdrop-blur grid place-items-center">
                <span className="text-xs">AD</span>
              </div>
            </div>
          </header>

          {/* ОСНОВНОЙ ЛЕЙАУТ */}
          <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6">
            {/* Сайдбар */}
            <aside className="card h-fit sticky top-6">
              <nav className="flex flex-col gap-1">
                <div className="text-xs uppercase tracking-wider muted px-3 pb-2">Навигация</div>
                <NavLink href="/">Dashboard</NavLink>
                <NavLink href="/crm">CRM</NavLink>
                <NavLink href="/crm/request">Новая заявка</NavLink>
                <NavLink href="/analytics">Analytics</NavLink>
                <NavLink href="/tasks">Tasks</NavLink>
                <NavLink href="/files">Файлы</NavLink>
                <NavLink href="/chat">Chat</NavLink>
                <NavLink href="/calls">Calls</NavLink>
                <NavLink href="/duty">Тех/Абон занятость</NavLink>
                <NavLink href="/mail">Mail</NavLink>


                <div className="h-px my-3 bg-gradient-to-r from-transparent via-white/15 to-transparent" />
                <div className="rounded-xl p-3 bg-white/5 border border-white/10">
                  <div className="text-xs muted">Состояние</div>
                  <div className="mt-1 text-sm">
                    <span className="inline-flex items-center gap-2">
                      <span className="size-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      API online
                    </span>
                  </div>
                </div>
              </nav>
            </aside>

            {/* Контент */}
            <main className="space-y-6">
              <section className="card">
                {children}
              </section>
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
