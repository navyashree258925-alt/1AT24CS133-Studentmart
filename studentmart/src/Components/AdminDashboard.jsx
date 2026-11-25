import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await api("/student/admin/all");
      setStudents(data.students || []);
    } catch (err) {
      setError(err.message || "Unable to load students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const fetchStudents = async () => {
      try {
        const data = await api("/student/admin/all");

        if (!cancelled) {
          setStudents(data.students || []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load students");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchStudents();

    return () => {
      cancelled = true;
    };
  }, []);

  const updateStatus = async (student) => {
    try {
      setMessage("");
      setError("");

      const data = await api(`/student/admin/${student._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          isActive: !student.isActive,
        }),
      });

      setMessage(data.message || "Student status updated");
      await loadStudents();
    } catch (err) {
      setError(err.message || "Unable to update student");
    }
  };

  const deleteStudent = async (student) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name}'s account?`,
    );

    if (!confirmed) return;

    try {
      setMessage("");
      setError("");

      const data = await api(`/student/admin/${student._id}`, {
        method: "DELETE",
      });

      setMessage(data.message || "Student deleted successfully");
      await loadStudents();
    } catch (err) {
      setError(err.message || "Unable to delete student");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("student");
    localStorage.removeItem("user");
    localStorage.removeItem("role");

    navigate("/");
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <h2>StudentMart</h2>

        <p className="admin-label">ADMIN PANEL</p>

        <Link to="/admin" className="admin-link active">
          Dashboard
        </Link>

        <Link to="/admin/users" className="admin-link">
          Manage Users
        </Link>

        <Link to="/admin/orders" className="admin-link">
          Manage Orders
        </Link>

        <Link to="/products" className="admin-link">
          Products
        </Link>

        <button className="admin-logout" onClick={logout}>
          Logout
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <h1>Admin Dashboard</h1>
            <p>Manage your StudentMart students</p>
          </div>

          <button onClick={loadStudents} className="refresh-button">
            Refresh
          </button>
        </header>

        <section className="admin-stats">
          <div className="admin-stat-card">
            <h3>Total Students</h3>
            <p>{students.length}</p>
          </div>

          <div className="admin-stat-card">
            <h3>Active Students</h3>
            <p>{students.filter((s) => s.isActive).length}</p>
          </div>

          <div className="admin-stat-card">
            <h3>Blocked Students</h3>
            <p>{students.filter((s) => !s.isActive).length}</p>
          </div>
        </section>

        <section className="admin-table-section">
          <h2>Manage Students</h2>

          {message && <p className="admin-success">{message}</p>}

          {error && <p className="admin-error">{error}</p>}

          {loading ? (
            <p>Loading students...</p>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>USN</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {students.length === 0 ? (
                    <tr>
                      <td colSpan="6">No students found.</td>
                    </tr>
                  ) : (
                    students.map((student) => (
                      <tr key={student._id}>
                        <td>{student.name}</td>
                        <td>{student.usn}</td>
                        <td>{student.email}</td>
                        <td>{student.phone || "-"}</td>

                        <td>
                          <span
                            className={
                              student.isActive
                                ? "status-active"
                                : "status-blocked"
                            }
                          >
                            {student.isActive ? "Active" : "Blocked"}
                          </span>
                        </td>

                        <td className="admin-actions">
                          <button
                            onClick={() => updateStatus(student)}
                            className="block-button"
                          >
                            {student.isActive ? "Block" : "Unblock"}
                          </button>

                          <button
                            onClick={() => deleteStudent(student)}
                            className="delete-button"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
