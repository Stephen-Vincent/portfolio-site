import { BrowserRouter, Routes, Route } from "react-router-dom";
import Shell from "./components/Layout/Shell";
import Home from "./routes/Home";
import Projects from "./routes/Projects";
import Project from "./routes/Project";
import Blog from "./routes/Blog";
import PostPage from "./routes/Post";
import About from "./routes/About";
import AdminDashboard from "./routes/Admin/Dashboard";
import EditProject from "./routes/Admin/EditProject";
import EditPost from "./routes/Admin/EditPost";
import Comments from "./routes/Admin/Comments";
import Insights from "./routes/Admin/Insights";
import ProtectedModal from "./components/ProtectedModal";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:slug" element={<Project />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<PostPage />} />
          <Route path="/about" element={<About />} />

          <Route
            path="/admin"
            element={
              <ProtectedModal>
                <AdminDashboard />
              </ProtectedModal>
            }
          />
          <Route
            path="/admin/projects/:id?"
            element={
              <ProtectedModal>
                <EditProject />
              </ProtectedModal>
            }
          />
          <Route
            path="/admin/posts/:id?"
            element={
              <ProtectedModal>
                <EditPost />
              </ProtectedModal>
            }
          />
          <Route
            path="/admin/comments"
            element={
              <ProtectedModal>
                <Comments />
              </ProtectedModal>
            }
          />
          <Route
            path="/admin/insights"
            element={
              <ProtectedModal>
                <Insights />
              </ProtectedModal>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
