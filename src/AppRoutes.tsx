import { BrowserRouter, Routes, Route } from "react-router-dom";
import Shell from "./components/Layout/Shell";
import Home from "./routes/Home";
import Projects from "./routes/Projects";
import Project from "./routes/Project";
import Blog from "./routes/Blog";
import About from "./routes/About";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:slug" element={<Project />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/about" element={<About />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
