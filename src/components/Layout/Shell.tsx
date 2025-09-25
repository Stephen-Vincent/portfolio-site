import { NavLink, Outlet } from "react-router-dom";

const link = "px-3 py-2 rounded hover:bg-gray-100";
const active = "bg-gray-900 text-white hover:bg-gray-900";

export default function Shell() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 border-b bg-white/70 backdrop-blur">
        <nav className="max-w-5xl mx-auto px-4 py-3 flex gap-2">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `${link} ${isActive ? active : ""}`}
          >
            Home
          </NavLink>
          <NavLink
            to="/projects"
            className={({ isActive }) => `${link} ${isActive ? active : ""}`}
          >
            Projects
          </NavLink>
          <NavLink
            to="/blog"
            className={({ isActive }) => `${link} ${isActive ? active : ""}`}
          >
            Blog
          </NavLink>
          <NavLink
            to="/about"
            className={({ isActive }) => `${link} ${isActive ? active : ""}`}
          >
            About
          </NavLink>
        </nav>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t text-sm text-gray-500">
        <div className="max-w-5xl mx-auto px-4 py-6">
          © {new Date().getFullYear()} stephen-vincent.com
        </div>
      </footer>
    </div>
  );
}
