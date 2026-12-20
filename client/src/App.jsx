import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPenToSquare, faPlus, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import Header, { appName } from "./components/Header.jsx";
import AuthForm from "./components/AuthForm.jsx";
import AdminUsers from "./components/AdminUsers.jsx";
import AccountPage from "./components/AccountPage.jsx";
import StudentModal from "./components/StudentModal.jsx";

const ConceptExplorer = lazy(() => import("./learning/ConceptExplorer.jsx"));

const apiUrl = import.meta.env.VITE_API_URL;

function App() {
  const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
  const [authState, setAuthState] = useState({ status: "loading", token: "", user: null });
  const [authError, setAuthError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [students, setStudents] = useState([]);
  const [searchName, setSearchName] = useState("");
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [editingStudent, setEditingStudent] = useState(null);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [studentFormKey, setStudentFormKey] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const pendingChanges = useRef(null);

  useEffect(() => {
    const token = window.sessionStorage.getItem("authToken");
    if (!token) {
      setAuthState({ status: "unauthenticated", token: "", user: null });
      return undefined;
    }
    const controller = new AbortController();

    async function loadCurrentUser() {
      try {
        if (!apiUrl) {
          throw new Error("Set VITE_API_URL in the client environment to connect to the API.");
        }
        const response = await fetch(`${apiUrl.replace(/\/+$/, "")}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || `Request failed with status ${response.status}.`);
        }
        if (!controller.signal.aborted) {
          setAuthState({ status: "authenticated", token, user: result.user });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          window.sessionStorage.removeItem("authToken");
          setAuthError(error instanceof Error ? error.message : "Unable to restore your session.");
          setAuthState({ status: "unauthenticated", token: "", user: null });
        }
      }
    }

    loadCurrentUser();
    return () => controller.abort();
  }, []);

  function handleAuthenticated(result) {
    window.sessionStorage.setItem("authToken", result.token);
    setAuthError("");
    setAuthState({ status: "authenticated", token: result.token, user: result.user });
  }

  function handleLogout() {
    window.sessionStorage.removeItem("authToken");
    setAuthState({ status: "unauthenticated", token: "", user: null });
    setStudents([]);
    setEditingStudent(null);
  }

  async function fetchWithAuth(path, options = {}) {
    const response = await fetch(`${apiUrl.replace(/\/+$/, "")}${path}`, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${authState.token}`,
      },
    });
    if (response.status === 401) {
      handleLogout();
    }
    return response;
  }

  useEffect(() => {
    if (authState.status !== "authenticated" || currentPath !== "/") {
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    const savedDuringLoad = [];
    pendingChanges.current = savedDuringLoad;

    async function loadStudents() {
      setLoading(true);
      setListError("");

      try {
        if (!apiUrl) {
          throw new Error("Set VITE_API_URL in the client environment to connect to the API.");
        }

        const response = await fetchWithAuth("/students", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}.`);
        }

        const loadedStudents = await response.json();

        if (!Array.isArray(loadedStudents)) {
          throw new Error("The server returned an invalid student list.");
        }

        if (!controller.signal.aborted) {
          setStudents([
            ...loadedStudents.map(
              (student) => savedDuringLoad.find((saved) => saved._id === student._id) || student,
            ),
            ...savedDuringLoad.filter(
              (student) => !loadedStudents.find((loaded) => loaded._id === student._id),
            ),
          ]);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          const message =
            error instanceof Error ? error.message : "An unexpected error occurred.";
          setListError(`Unable to load students: ${message}`);
        }
      } finally {
        if (pendingChanges.current === savedDuringLoad) {
          pendingChanges.current = null;
        }
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadStudents();
    return () => controller.abort();
  }, [reloadCount, authState.status, authState.token, currentPath]);

  async function handleSaveStudent(student) {
    setFeedback(null);

    if (!apiUrl) {
      setFeedback({
        type: "error",
        message: "Set VITE_API_URL in the client environment to connect to the API.",
      });
      return false;
    }

    setIsSaving(true);
    const action = editingStudent ? "update" : "add";

    try {
      const studentPath = editingStudent ? `/${editingStudent._id}` : "";
      const response = await fetchWithAuth(`/students${studentPath}`, {
        method: editingStudent ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(student),
      });
      const savedStudent = await response.json();

      if (!response.ok) {
        throw new Error(
          savedStudent.message || `Request failed with status ${response.status}.`,
        );
      }

      if (pendingChanges.current) {
        const index = pendingChanges.current.findIndex((saved) => saved._id === savedStudent._id);
        if (index === -1) {
          pendingChanges.current.push(savedStudent);
        } else {
          pendingChanges.current[index] = savedStudent;
        }
      }
      setStudents((currentStudents) =>
        currentStudents.find((current) => current._id === savedStudent._id)
          ? currentStudents.map((current) =>
              current._id === savedStudent._id ? savedStudent : current,
            )
          : [...currentStudents, savedStudent],
      );
      setFeedback({
        type: "success",
        message: `${savedStudent.name} was ${editingStudent ? "updated" : "added"} successfully.`,
      });
      setEditingStudent(null);
      setIsStudentModalOpen(false);
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "An unexpected error occurred.";
      setFeedback({
        type: "error",
        message: `Unable to ${action} student: ${message}`,
      });
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  function handleEditStudent(student) {
    setFeedback(null);
    setEditingStudent(student);
    setStudentFormKey((key) => key + 1);
    setIsStudentModalOpen(true);
  }

  function handleAddStudent() {
    setFeedback(null);
    setEditingStudent(null);
    setStudentFormKey((key) => key + 1);
    setIsStudentModalOpen(true);
  }

  function handleCancelEdit() {
    setFeedback(null);
    setEditingStudent(null);
    setIsStudentModalOpen(false);
  }

  async function handleDeleteStudent(student) {
    if (!window.confirm(`Delete ${student.name}? This cannot be undone.`)) {
      return;
    }

    setFeedback(null);

    if (!apiUrl) {
      setFeedback({
        type: "error",
        message: "Set VITE_API_URL in the client environment to connect to the API.",
      });
      return;
    }

    setDeletingId(student._id);

    try {
      const response = await fetchWithAuth(`/students/${student._id}`, { method: "DELETE" });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || `Request failed with status ${response.status}.`);
      }

      setStudents((currentStudents) =>
        currentStudents.filter((current) => current._id !== student._id),
      );
      if (editingStudent && editingStudent._id === student._id) {
        setEditingStudent(null);
      }
      setFeedback({ type: "success", message: `${student.name} was deleted successfully.` });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "An unexpected error occurred.";
      setFeedback({ type: "error", message: `Unable to delete student: ${message}` });
    } finally {
      setDeletingId(null);
    }
  }

  const visibleStudents = students.filter((student) =>
    student.name.toLowerCase().includes(searchName.trim().toLowerCase()),
  );
  const courseCount = new Set(students.map((student) => student.course)).size;
  const studentsWithAge = students.filter(
    (student) => typeof student.age === "number" && Number.isFinite(student.age),
  );
  const averageAge = studentsWithAge.length
    ? Math.round(
        studentsWithAge.reduce((total, student) => total + student.age, 0) /
          studentsWithAge.length,
      )
    : "—";

  if (currentPath === "/learn") {
    return (
      <div className="app-shell">
        <Header
          title={appName}
          user={authState.status === "authenticated" ? authState.user : null}
          onLogout={handleLogout}
          currentPath={currentPath}
        />
        <main className="main-content">
          <Suspense fallback={<p role="status">Loading code concepts...</p>}>
            <ConceptExplorer />
          </Suspense>
        </main>
      </div>
    );
  }

  if (currentPath !== "/" && currentPath !== "/account") {
    return (
      <div className="app-shell">
        <Header
          title={appName}
          user={authState.status === "authenticated" ? authState.user : null}
          onLogout={handleLogout}
          currentPath={currentPath}
        />
        <main className="main-content">
          <h2>Page not found</h2>
          <p className="description">That page does not exist.</p>
          <a href="/">Return to the dashboard</a>
        </main>
      </div>
    );
  }

  if (authState.status === "loading") {
    return (
      <div className="app-shell">
        <Header title={appName} currentPath={currentPath} />
        <main className="main-content"><p role="status">Checking your session...</p></main>
      </div>
    );
  }

  if (authState.status !== "authenticated") {
    return (
      <div className="app-shell">
        <Header title={appName} currentPath={currentPath} />
        <main className="main-content">
          {authError && <p className="feedback feedback--error" role="alert">{authError}</p>}
          <AuthForm onAuthenticated={handleAuthenticated} />
        </main>
      </div>
    );
  }

  if (currentPath === "/account") {
    return (
      <div className="app-shell">
        <Header
          title={appName}
          user={authState.user}
          onLogout={handleLogout}
          currentPath={currentPath}
        />
        <main className="main-content">
          <AccountPage token={authState.token} onPasswordChanged={handleAuthenticated} />
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Header
        title={appName}
        user={authState.user}
        onLogout={handleLogout}
        currentPath={currentPath}
      />
      <main className="main-content dashboard-content">
        <div className="dashboard-heading">
          <div>
            <p className="eyebrow">Student management</p>
            <h2>Welcome to your dashboard</h2>
            <p className="description">
              Keep student information organized and up to date.
            </p>
          </div>
          <button
            type="button"
            className="primary-action"
            onClick={handleAddStudent}
            disabled={isSaving || Boolean(deletingId)}
          >
            <FontAwesomeIcon icon={faPlus} aria-hidden="true" />
            <span>Add student</span>
          </button>
        </div>
        <section className="dashboard-stats" aria-label="Student overview">
          <article className="dashboard-stat">
            <span className="dashboard-stat-label">Total students</span>
            <strong>{students.length}</strong>
            <span className="dashboard-stat-note">Student records</span>
          </article>
          <article className="dashboard-stat">
            <span className="dashboard-stat-label">Courses</span>
            <strong>{courseCount}</strong>
            <span className="dashboard-stat-note">Represented in your directory</span>
          </article>
          <article className="dashboard-stat">
            <span className="dashboard-stat-label">Average age</span>
            <strong>{averageAge}{averageAge !== "—" && <small> yrs</small>}</strong>
            <span className="dashboard-stat-note">Based on available records</span>
          </article>
        </section>
        {feedback && !isStudentModalOpen && (
          <p
            className={`feedback feedback--${feedback.type}`}
            role={feedback.type === "error" ? "alert" : "status"}
          >
            {feedback.message}
          </p>
        )}
        {isStudentModalOpen && (
          <StudentModal
            isOpen={isStudentModalOpen}
            initialStudent={editingStudent}
            formKey={`${studentFormKey}-${editingStudent ? editingStudent._id : "new"}`}
            isDisabled={Boolean(deletingId)}
            isSubmitting={isSaving}
            feedback={feedback}
            onClose={handleCancelEdit}
            onSubmit={handleSaveStudent}
          />
        )}
        <section className="student-list" aria-labelledby="student-list-heading">
          <div className="student-list-header">
            <div>
              <h2 id="student-list-heading">Student directory</h2>
              <p>View and manage your student records.</p>
            </div>
            <div className="student-search">
              <label htmlFor="search-name">Search by name</label>
              <input
                id="search-name"
                type="search"
                value={searchName}
                onChange={(event) => setSearchName(event.target.value)}
                placeholder="Enter a student name"
              />
            </div>
          </div>
          {loading && <p role="status">Loading students...</p>}
          {listError && (
            <div role="alert">
              <p>{listError}</p>
              <button type="button" onClick={() => setReloadCount((count) => count + 1)}>
                Retry
              </button>
            </div>
          )}
          {!loading && !listError && (
            visibleStudents.length === 0 ? (
              <p>{searchName.trim() ? "No students match your search." : "No students yet."}</p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Student</th>
                      <th scope="col">Phone number</th>
                      <th scope="col">Course</th>
                      <th scope="col">Age</th>
                      <th scope="col">Gender</th>
                      <th scope="col">Year</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleStudents.map((student) => (
                      <tr key={student._id}>
                        <td>
                          <div className="student-identity">
                            <span className="student-avatar" aria-hidden="true">
                              {student.name.trim().charAt(0).toUpperCase()}
                            </span>
                            <span>
                              <strong>{student.name}</strong>
                              <small>{student.email}</small>
                            </span>
                          </div>
                        </td>
                        <td>{student.phoneNumber || "—"}</td>
                        <td><span className="course-badge">{student.course}</span></td>
                        <td>{student.age ?? "—"}</td>
                        <td>{student.gender || "—"}</td>
                        <td>{student.year || "—"}</td>
                        <td>
                          <div className="student-actions">
                            <button
                              className="icon-button icon-button--edit"
                              type="button"
                              onClick={() => handleEditStudent(student)}
                              disabled={isSaving || Boolean(deletingId)}
                              aria-label={`Edit ${student.name}`}
                              title={`Edit ${student.name}`}
                            >
                              <FontAwesomeIcon icon={faPenToSquare} aria-hidden="true" />
                            </button>
                            <button
                              className="icon-button icon-button--delete"
                              type="button"
                              onClick={() => handleDeleteStudent(student)}
                              disabled={isSaving || Boolean(deletingId)}
                              aria-label={`Delete ${student.name}`}
                              title={`Delete ${student.name}`}
                            >
                              <FontAwesomeIcon icon={faTrashCan} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </section>
        {authState.user.role === "admin" && <AdminUsers token={authState.token} />}
      </main>
    </div>
  );
}

export default App;

