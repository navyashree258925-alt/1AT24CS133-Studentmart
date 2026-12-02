import { useEffect, useState } from "react";
import { api } from "../api.js";
import "./AdminUsers.css";

export default function AdminUsers() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // LOAD STUDENTS
  async function loadStudents() {
    try {
      setLoading(true);

      const data = await api("/student/admin/all");

      setStudents(Array.isArray(data) ? data : data.students || []);

      setError("");
    } catch (err) {
      setError(err.message || "Unable to load students.");
    } finally {
      setLoading(false);
    }
  }

  // INITIAL LOAD
  useEffect(() => {
    let active = true;

    api("/student/admin/all")
      .then((data) => {
        if (!active) return;

        setStudents(Array.isArray(data) ? data : data.students || []);

        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Unable to load students.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // BLOCK / UNBLOCK STUDENT
  async function toggleStatus(student) {
    try {
      setMessage("");
      setError("");

      await api(`/student/admin/${student._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          isActive: !student.isActive,
        }),
      });

      setMessage(
        student.isActive
          ? "Student blocked successfully."
          : "Student unblocked successfully.",
      );

      await loadStudents();
    } catch (err) {
      setError(err.message || "Unable to update student status.");
    }
  }

  // DELETE STUDENT
  async function deleteStudent(student) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name || "this student"}?`,
    );

    if (!confirmed) return;

    try {
      setMessage("");
      setError("");

      await api(`/student/admin/${student._id}`, {
        method: "DELETE",
      });

      setMessage("Student deleted successfully.");
      await loadStudents();
    } catch (err) {
      setError(err.message || "Unable to delete student.");
    }
  }

  const activeCount = students.filter(
    (student) => student.isActive !== false,
  ).length;

  const blockedCount = students.length - activeCount;

  return (
    <main className="admin-users-page">
      {/* HEADER */}
      <div className="admin-users-header">
        <div>
          <span className="admin-users-eyebrow">
            STUDENTMART ADMINISTRATION
          </span>

          <h1>Manage Users</h1>

          <p>View and manage registered StudentMart accounts.</p>
        </div>

        <button
          className="admin-users-refresh"
          onClick={loadStudents}
          disabled={loading}
        >
          ↻ {loading ? "Refreshing..." : "Refresh Students"}
        </button>
      </div>

      {/* SUCCESS MESSAGE */}
      {message && (
        <div className="admin-users-message success">✓ {message}</div>
      )}

      {/* ERROR MESSAGE */}
      {error && <div className="admin-users-message error">{error}</div>}

      {/* SUMMARY CARDS */}
      <section className="admin-users-stats">
        <div className="admin-users-stat-card">
          <div className="admin-users-stat-icon">👥</div>
          <div>
            <h3>Total Students</h3>
            <strong>{students.length}</strong>
          </div>
        </div>

        <div className="admin-users-stat-card">
          <div className="admin-users-stat-icon">✓</div>
          <div>
            <h3>Active Students</h3>
            <strong>{activeCount}</strong>
          </div>
        </div>

        <div className="admin-users-stat-card">
          <div className="admin-users-stat-icon">⊘</div>
          <div>
            <h3>Blocked Students</h3>
            <strong>{blockedCount}</strong>
          </div>
        </div>
      </section>

      {/* STUDENT TABLE */}
      <section className="admin-users-table-section">
        <div className="admin-users-table-heading">
          <div>
            <h2>Registered Students</h2>
            <p>Student account details and status</p>
          </div>

          <span className="admin-users-count">{students.length} Students</span>
        </div>

        {loading ? (
          <div className="admin-users-empty">Loading students...</div>
        ) : students.length === 0 ? (
          <div className="admin-users-empty">No students found.</div>
        ) : (
          <div className="admin-users-table-wrapper">
            <table className="admin-users-table">
              <thead>
                <tr>
                  {["Name", "USN", "Email", "Phone", "Status", "Actions"].map(
                    (heading) => (
                      <th key={heading}>{heading}</th>
                    ),
                  )}
                </tr>
              </thead>

              <tbody>
                {students.map((student) => (
                  <tr key={student._id}>
                    <td className="admin-users-name">{student.name || "-"}</td>

                    <td>{student.usn || "-"}</td>

                    <td>{student.email || "-"}</td>

                    <td>{student.phone || "-"}</td>

                    <td>
                      <span
                        className={`admin-users-status ${
                          student.isActive === false ? "blocked" : "active"
                        }`}
                      >
                        {student.isActive === false ? "Blocked" : "Active"}
                      </span>
                    </td>

                    <td>
                      <div className="admin-users-actions">
                        <button
                          className={
                            student.isActive === false
                              ? "admin-users-unblock"
                              : "admin-users-block"
                          }
                          onClick={() => toggleStatus(student)}
                        >
                          {student.isActive === false ? "Unblock" : "Block"}
                        </button>

                        <button
                          className="admin-users-delete"
                          onClick={() => deleteStudent(student)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
