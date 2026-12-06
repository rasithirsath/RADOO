import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlarmClock,
  ArrowDownWideNarrow,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock3,
  Cloud,
  Command,
  Download,
  Filter,
  Flame,
  FolderOpen,
  Grid2X2,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Mic,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { readTasks, writeTasks, type Task } from "./storage";

type Page =
  | "Dashboard"
  | "My Tasks"
  | "Calendar"
  | "AI Assistant"
  | "Analytics"
  | "Settings";
const nav: { name: Page; icon: typeof LayoutDashboard }[] = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Tasks", icon: ListTodo },
  { name: "Calendar", icon: CalendarDays },
  { name: "AI Assistant", icon: Sparkles },
  { name: "Analytics", icon: BarChart3 },
  { name: "Settings", icon: Settings },
];
const emptyForm = () => ({
  title: "",
  description: "",
  category: "Personal",
  priority: "Medium" as Task["priority"],
  status: "Not Started" as Task["status"],
  progress: 0,
  startDate: "",
  startTime: "",
  deadlineDate: "",
  deadlineTime: "",
  reminder: "None",
});
const todayKey = () => new Date().toLocaleDateString("en-CA");
const formatDate = (
  value: string,
  opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) =>
  value
    ? new Date(`${value}T12:00:00`).toLocaleDateString("en-US", opts)
    : "No date";
const formatTime = (value: string) => {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};
function stateOf(task: Task) {
  if (task.status === "Completed") return "completed";
  if (!task.deadlineDate) return "safe";
  const due = new Date(
      `${task.deadlineDate}T${task.deadlineTime || "23:59"}`,
    ).getTime(),
    left = due - Date.now();
  if (left < 0) return "overdue";
  if (left < 86400000) return "critical";
  if (left < 259200000) return "approaching";
  return "safe";
}
function App() {
  const [tasks, setTasks] = useState<Task[]>([]),
    [loaded, setLoaded] = useState(false),
    [page, setPage] = useState<Page>("Dashboard"),
    [query, setQuery] = useState(""),
    [modal, setModal] = useState(false),
    [editing, setEditing] = useState<Task | null>(null),
    [detail, setDetail] = useState<Task | null>(null),
    [toast, setToast] = useState(""),
    [tab, setTab] = useState("All tasks"),
    [layout, setLayout] = useState<"list" | "grid">("list"),
    [month, setMonth] = useState(new Date()),
    [selectedDate, setSelectedDate] = useState(todayKey()),
    [menuOpen, setMenuOpen] = useState(false),
    [dark, setDark] = useState(localStorage.getItem("radoo-theme") === "dark"),
    [form, setForm] = useState(emptyForm()),
    [chat, setChat] = useState(""),
    [chatOpen, setChatOpen] = useState(false),
    [messages, setMessages] = useState<{ role: string; text: string }[]>([]),
    [name, setName] = useState(localStorage.getItem("radoo-name") || "Rasith");
  useEffect(() => {
    readTasks().then((data) => {
      setTasks(data);
      setLoaded(true);
    });
  }, []);
  useEffect(() => {
    if (loaded) writeTasks(tasks);
  }, [tasks, loaded]);
  useEffect(() => {
    document.body.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("radoo-theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 2800);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const done = tasks.filter((t) => t.status === "Completed"),
    pending = tasks.filter((t) => t.status !== "Completed"),
    overdue = tasks.filter((t) => stateOf(t) === "overdue"),
    today = tasks.filter(
      (t) => t.deadlineDate === todayKey() && t.status !== "Completed",
    ),
    upcoming = tasks
      .filter((t) => t.status !== "Completed" && t.deadlineDate >= todayKey())
      .sort((a, b) => a.deadlineDate.localeCompare(b.deadlineDate))
      .slice(0, 5),
    pct = tasks.length ? Math.round((done.length / tasks.length) * 100) : 0;
  const filtered = useMemo(
    () =>
      tasks
        .filter((t) =>
          `${t.title} ${t.description} ${t.category}`
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .filter(
          (t) =>
            tab === "All tasks" ||
            (tab === "Today"
              ? t.deadlineDate === todayKey()
              : tab === "Upcoming"
                ? t.deadlineDate > todayKey() && t.status !== "Completed"
                : tab === "In progress"
                  ? t.status === "In Progress"
                  : tab === "Completed"
                    ? t.status === "Completed"
                    : tab === "Overdue"
                      ? stateOf(t) === "overdue"
                      : true),
        ),
    [tasks, query, tab],
  );
  const notify = (s: string) => setToast(s);
  const askAssistant = (input = chat) => {
    const text = input.trim();
    if (!text) return;
    const low = text.toLowerCase();
    let reply =
      "I can summarize tasks saved in this workspace. Try asking about today, overdue tasks, or completed tasks.";
    if (low.includes("overdue"))
      reply = overdue.length
        ? `You have ${overdue.length} overdue task${overdue.length === 1 ? "" : "s"}: ${overdue.map((t) => t.title).join(", ")}.`
        : "You have no overdue tasks.";
    else if (low.includes("complete") || low.includes("productivity"))
      reply = `You’ve completed ${done.length} of ${tasks.length} tasks (${pct}%).`;
    else if (low.includes("today") || low.includes("focus"))
      reply = today.length
        ? `Today: ${today.map((t) => `${t.title} (${t.priority.toLowerCase()} priority)`).join(", ")}.`
        : "Your calendar is clear today.";
    setMessages((prev) => [
      ...prev,
      { role: "user", text },
      { role: "assistant", text: reply },
    ]);
    setChat("");
  };
  const saveTask = () => {
    if (!form.title.trim()) {
      notify("Add a task title to continue.");
      return;
    }
    if (form.startDate && form.deadlineDate) {
      const start = new Date(`${form.startDate}T${form.startTime || "00:00"}`),
        deadline = new Date(
          `${form.deadlineDate}T${form.deadlineTime || "23:59"}`,
        );
      if (deadline < start) {
        notify("Deadline cannot be before the start date and time.");
        return;
      }
    }
    const now = new Date().toISOString();
    if (editing) {
      const updated = {
        ...editing,
        ...form,
        title: form.title.trim(),
        updatedAt: now,
      };
      setTasks((prev) => prev.map((t) => (t.id === editing.id ? updated : t)));
      notify("Task updated.");
    } else {
      const item: Task = {
        ...form,
        id: crypto.randomUUID(),
        title: form.title.trim(),
        createdAt: now,
        updatedAt: now,
      };
      setTasks((prev) => [item, ...prev]);
      notify("Task added to your list.");
    }
    setModal(false);
    setEditing(null);
    setForm(emptyForm());
  };
  const openCreate = (task?: Task) => {
    setEditing(task || null);
    setForm(
      task
        ? {
            title: task.title,
            description: task.description,
            category: task.category,
            priority: task.priority,
            status: task.status,
            progress: task.progress,
            startDate: task.startDate,
            startTime: task.startTime,
            deadlineDate: task.deadlineDate,
            deadlineTime: task.deadlineTime,
            reminder: task.reminder,
          }
        : emptyForm(),
    );
    setModal(true);
  };
  const toggle = (t: Task) => {
    const status = t.status === "Completed" ? "Not Started" : "Completed";
    setTasks((prev) =>
      prev.map((x) =>
        x.id === t.id
          ? {
              ...x,
              status,
              progress: status === "Completed" ? 100 : x.progress,
              completedAt:
                status === "Completed" ? new Date().toISOString() : undefined,
              updatedAt: new Date().toISOString(),
            }
          : x,
      ),
    );
    notify(
      status === "Completed" ? "Nice work — task completed." : "Task reopened.",
    );
    setDetail(null);
  };
  const remove = (t: Task) => {
    if (confirm(`Delete “${t.title}”? This cannot be undone.`)) {
      setTasks((prev) => prev.filter((x) => x.id !== t.id));
      setDetail(null);
      notify("Task deleted.");
    }
  };
  const exportData = () => {
    const blob = new Blob([JSON.stringify({ version: 1, tasks }, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "radoo-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
    notify("Backup downloaded.");
  };
  const importData = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming = Array.isArray(parsed) ? parsed : parsed.tasks;
        if (!Array.isArray(incoming)) throw new Error();
        setTasks(incoming);
        notify(`Imported ${incoming.length} tasks.`);
      } catch {
        notify("That file is not a valid RADOO backup.");
      }
    };
    reader.readAsText(file);
  };
  const completeToday = (t: Task) => (
    <button
      className={`check ${t.status === "Completed" ? "checked" : ""}`}
      aria-label="Toggle completion"
      onClick={(e) => {
        e.stopPropagation();
        toggle(t);
      }}
    >
      {t.status === "Completed" && <Check size={14} />}
    </button>
  );
  const taskRow = (t: Task) => (
    <div key={t.id} className={`task-row deadline-${stateOf(t)}`}>
      <button
        className={`check ${t.status === "Completed" ? "checked" : ""}`}
        aria-label="Toggle completion"
        onClick={(e) => {
          e.stopPropagation();
          toggle(t);
        }}
      >
        {t.status === "Completed" && <Check size={14} />}
      </button>
      <div className="task-main" onClick={() => setDetail(t)}>
        <div
          className={`task-name ${t.status === "Completed" ? "is-done" : ""}`}
        >
          {t.title}
        </div>
        <div className="task-meta">
          <span
            className="category-dot"
            style={{
              background:
                t.category === "Work"
                  ? "#e5a747"
                  : t.category === "Health"
                    ? "#6bb98c"
                    : "#9872e8",
            }}
          />
          {t.category}
          <span className="meta-sep">·</span>
          <span>
            {t.deadlineDate ? formatDate(t.deadlineDate) : "No deadline"}
          </span>
          {stateOf(t) === "overdue" && (
            <span className="overdue-tag">Overdue</span>
          )}
        </div>
      </div>
      <span className={`priority priority-${t.priority.toLowerCase()}`}>
        {t.priority}
      </span>
      <button
        className="icon-button row-more"
        aria-label="Open task details"
        onClick={() => setDetail(t)}
      >
        <MoreHorizontal size={17} />
      </button>
    </div>
  );
  const taskCard = (t: Task) => (
    <div
      role="button"
      tabIndex={0}
      key={t.id}
      className={`task-card deadline-${stateOf(t)}`}
      onClick={() => setDetail(t)}
      onKeyDown={(e) => e.key === "Enter" && setDetail(t)}
    >
      <span className={`priority priority-${t.priority.toLowerCase()}`}>
        {t.priority}
      </span>
      {completeToday(t)}
      <strong className={t.status === "Completed" ? "is-done" : ""}>
        {t.title}
      </strong>
      <small>{t.description || t.category}</small>
      <span className="card-date">
        <CalendarDays size={13} />
        {t.deadlineDate
          ? formatDate(t.deadlineDate, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : "No deadline"}
      </span>
    </div>
  );
  const heading = (title: string, sub: string) => (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      <button className="btn-primary" onClick={() => openCreate()}>
        <Plus size={17} /> New task
      </button>
    </div>
  );
  const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + i);
      return d;
    }),
    weekCount = week.map(
      (d) =>
        tasks.filter(
          (t) =>
            t.status === "Completed" &&
            t.completedAt &&
            new Date(t.completedAt).toDateString() === d.toDateString(),
        ).length,
    ),
    maxWeek = Math.max(1, ...weekCount);
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">R</div>
          <span>radoo</span>
          <span className="brand-dot">.</span>
          <button
            className="close-sidebar icon-button"
            onClick={() => setMenuOpen(false)}
          >
            <X size={17} />
          </button>
        </div>
        <div className="workspace-label">
          WORKSPACE <ChevronDown size={13} />
        </div>
        <nav>
          {nav.map((n) => (
            <button
              key={n.name}
              className={`nav-link ${page === n.name ? "active" : ""}`}
              onClick={() => {
                if (n.name === "AI Assistant") setChatOpen(true);
                else setPage(n.name);
                setMenuOpen(false);
              }}
            >
              <n.icon size={18} />
              <span>
                {n.name === "AI Assistant" ? "Open assistant" : n.name}
              </span>
              {n.name === "My Tasks" && (
                <span className="nav-count">{pending.length || ""}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-mini">
            <div className="mini-icon">
              <Zap size={16} />
            </div>
            <div>
              <b>A little progress</b>
              <span>goes a long way.</span>
            </div>
          </div>
          <div className="profile">
            <div className="avatar">{name.slice(0, 1).toUpperCase()}</div>
            <div className="profile-copy">
              <b>{name}</b>
              <span>Personal workspace</span>
            </div>
            <button
              className="icon-button"
              onClick={() => setDark(!dark)}
              title="Toggle theme"
            >
              <Sun size={17} />
            </button>
            <button
              className="icon-button"
              title="Settings"
              onClick={() => setPage("Settings")}
            >
              <MoreHorizontal size={18} />
            </button>
          </div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={20} />
          </button>
          <div className="crumb">
            Workspace <ChevronRight size={14} />
            <strong>{page}</strong>
          </div>
          <div className="top-actions">
            <label className="searchbox">
              <Search size={16} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search anything..."
              />
              <kbd>⌘ K</kbd>
            </label>
            <button
              className="icon-button notification"
              title="Notifications"
              onClick={() =>
                notify(
                  overdue.length
                    ? `You have ${overdue.length} overdue task${overdue.length === 1 ? "" : "s"} to review.`
                    : "You’re all caught up — no overdue tasks.",
                )
              }
            >
              <Bell size={18} />
              {overdue.length > 0 && <i />}
            </button>
            <button className="top-avatar" onClick={() => setPage("Settings")}>
              {name.slice(0, 1).toUpperCase()}
            </button>
          </div>
        </header>
        <div className="content">
          {page === "Dashboard" && (
            <>
              <div className="welcome-row">
                <div>
                  <div className="date-kicker">
                    {new Date().toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                  <h1>
                    {greeting()}, {name} <span className="wave">✦</span>
                  </h1>
                  <p>
                    Ready to make today count? Here’s your focus for the day.
                  </p>
                </div>
                <button className="btn-primary" onClick={() => openCreate()}>
                  <Plus size={17} /> Add a task
                </button>
              </div>
              <div className="stat-grid">
                <div className="stat-card">
                  <div className="stat-icon violet">
                    <Inbox size={18} />
                  </div>
                  <span>Total tasks</span>
                  <strong>{tasks.length}</strong>
                  <small>Across all your plans</small>
                </div>
                <div className="stat-card">
                  <div className="stat-icon green">
                    <CheckCircle2 size={18} />
                  </div>
                  <span>Completed</span>
                  <strong>{done.length}</strong>
                  <small>
                    {tasks.length
                      ? Math.round((done.length / tasks.length) * 100)
                      : 0}
                    % completion rate
                  </small>
                </div>
                <div className="stat-card">
                  <div className="stat-icon amber">
                    <Clock3 size={18} />
                  </div>
                  <span>In progress</span>
                  <strong>
                    {tasks.filter((t) => t.status === "In Progress").length}
                  </strong>
                  <small>Keep the momentum</small>
                </div>
                <div className="stat-card">
                  <div className="stat-icon rose">
                    <Flame size={18} />
                  </div>
                  <span>Overdue</span>
                  <strong>{overdue.length}</strong>
                  <small>
                    {overdue.length
                      ? "Needs your attention"
                      : "You’re all caught up"}
                  </small>
                </div>
              </div>
              <div className="dashboard-grid">
                <section className="panel focus-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">YOUR DAY</span>
                      <h2>
                        Today’s focus{" "}
                        <span className="count-pill">{today.length}</span>
                      </h2>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => {
                        setPage("My Tasks");
                        setTab("Today");
                      }}
                    >
                      View all <ArrowRight size={14} />
                    </button>
                  </div>
                  {today.length ? (
                    <div className="task-list">{today.map(taskRow)}</div>
                  ) : (
                    <div className="empty-state">
                      <div className="empty-icon">
                        <Sun size={20} />
                      </div>
                      <b>A clear day ahead</b>
                      <span>
                        Add a task with today’s date and it’ll show up here.
                      </span>
                      <button
                        className="text-button"
                        onClick={() => openCreate()}
                      >
                        Plan your day <ArrowRight size={14} />
                      </button>
                    </div>
                  )}
                </section>
                <section className="panel progress-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">AT A GLANCE</span>
                      <h2>Overall progress</h2>
                    </div>
                    <button
                      className="icon-button"
                      title="Analytics"
                      onClick={() => setPage("Analytics")}
                    >
                      <ArrowRight size={17} />
                    </button>
                  </div>
                  <div className="progress-content">
                    <div
                      className="ring"
                      style={{ "--pct": `${pct}%` } as React.CSSProperties}
                    >
                      <div>
                        <strong>{pct}%</strong>
                        <span>complete</span>
                      </div>
                    </div>
                    <div className="progress-copy">
                      <b>
                        {done.length} of {tasks.length}
                      </b>
                      <span>tasks completed</span>
                      <div className="progress-legend">
                        <i className="legend-dot done-dot" />
                        Done <i className="legend-dot left-dot" />
                        Remaining
                      </div>
                      <p>
                        {tasks.length === 0
                          ? "Every great day starts with a first step."
                          : pct >= 75
                            ? "You’re making wonderful progress."
                            : "One step at a time — you’ve got this."}
                      </p>
                    </div>
                  </div>
                </section>
                <section className="panel upcoming-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">COMING UP</span>
                      <h2>Upcoming deadlines</h2>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => {
                        setPage("My Tasks");
                        setTab("Upcoming");
                      }}
                    >
                      See all <ArrowRight size={14} />
                    </button>
                  </div>
                  {upcoming.length ? (
                    <div className="deadline-list">
                      {upcoming.map((t) => (
                        <button
                          key={t.id}
                          className="deadline-item"
                          onClick={() => setDetail(t)}
                        >
                          <div className={`deadline-date ${stateOf(t)}`}>
                            <b>
                              {new Date(`${t.deadlineDate}T12:00:00`).getDate()}
                            </b>
                            <small>
                              {new Date(
                                `${t.deadlineDate}T12:00:00`,
                              ).toLocaleDateString("en-US", { month: "short" })}
                            </small>
                          </div>
                          <div className="deadline-copy">
                            <b>{t.title}</b>
                            <span>
                              {t.category} ·{" "}
                              {formatTime(t.deadlineTime) || "All day"}
                            </span>
                          </div>
                          <span
                            className={`priority priority-${t.priority.toLowerCase()}`}
                          >
                            {t.priority}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="small-empty">
                      Nothing on the horizon. Add a deadline to plan ahead.
                    </div>
                  )}
                </section>
                <section className="panel week-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">YOUR RHYTHM</span>
                      <h2>This week</h2>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => setPage("Analytics")}
                    >
                      Details <ArrowRight size={14} />
                    </button>
                  </div>
                  <div className="week-chart">
                    {week.map((d, i) => (
                      <div className="chart-day" key={i}>
                        <div className="chart-bar-wrap">
                          <div
                            className={`chart-bar ${d.toDateString() === new Date().toDateString() ? "today-bar" : ""}`}
                            style={{
                              height: `${Math.max(weekCount[i] ? 18 : 5, (weekCount[i] / maxWeek) * 100)}%`,
                            }}
                          >
                            <span>{weekCount[i] || ""}</span>
                          </div>
                        </div>
                        <small>{weekDays[i]}</small>
                      </div>
                    ))}
                  </div>
                  <div className="chart-footer">
                    <span>
                      <i className="legend-dot done-dot" />
                      Tasks completed
                    </span>
                    <b>{weekCount.reduce((a, b) => a + b, 0)} this week</b>
                  </div>
                </section>
              </div>
              <section className="panel all-task-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">YOUR TASKS</span>
                    <h2>Recently added</h2>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setPage("My Tasks")}
                  >
                    All tasks <ArrowRight size={14} />
                  </button>
                </div>
                {tasks.length ? (
                  <div className="task-list">
                    {tasks
                      .slice()
                      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                      .slice(0, 4)
                      .map(taskRow)}
                  </div>
                ) : (
                  <div className="small-empty">
                    Your list is ready when you are.
                  </div>
                )}
              </section>
            </>
          )}
          {page === "My Tasks" && (
            <>
              {heading(
                "My tasks",
                "A home for everything you want to get done.",
              )}
              <div className="task-toolbar">
                <div className="tabs">
                  {[
                    "All tasks",
                    "Today",
                    "Upcoming",
                    "In progress",
                    "Completed",
                    "Overdue",
                  ].map((t) => (
                    <button
                      key={t}
                      className={tab === t ? "selected" : ""}
                      onClick={() => setTab(t)}
                    >
                      {t}
                      {t === "All tasks" && <span>{tasks.length}</span>}
                    </button>
                  ))}
                </div>
                <div className="view-actions">
                  <button
                    className={`icon-button ${layout === "list" ? "selected-view" : ""}`}
                    onClick={() => setLayout("list")}
                  >
                    <ListTodo size={17} />
                  </button>
                  <button
                    className={`icon-button ${layout === "grid" ? "selected-view" : ""}`}
                    onClick={() => setLayout("grid")}
                  >
                    <Grid2X2 size={17} />
                  </button>
                  <button
                    className="filter-btn"
                    onClick={() => {
                      setTab("All tasks");
                      setQuery("");
                    }}
                  >
                    <Filter size={15} /> Clear filters
                  </button>
                </div>
              </div>
              {filtered.length ? (
                <div
                  className={
                    layout === "list" ? "panel task-list-page" : "card-grid"
                  }
                >
                  {layout === "list"
                    ? filtered.map(taskRow)
                    : filtered.map(taskCard)}
                </div>
              ) : (
                <div className="panel blank-panel">
                  <div className="empty-icon">
                    <ListTodo size={20} />
                  </div>
                  <h3>{query ? "No matching tasks" : "Nothing here yet"}</h3>
                  <p>
                    {query
                      ? "Try another search."
                      : "A little plan can make a big difference."}
                  </p>
                  <button className="btn-primary" onClick={() => openCreate()}>
                    <Plus size={16} /> Create a task
                  </button>
                </div>
              )}
            </>
          )}
          {page === "Calendar" && (
            <>
              {heading("Calendar", "See your plans at a glance.")}
              <div className="calendar-layout">
                <section className="panel calendar-panel">
                  <div className="calendar-nav">
                    <button
                      className="icon-button"
                      onClick={() =>
                        setMonth(
                          new Date(
                            month.getFullYear(),
                            month.getMonth() - 1,
                            1,
                          ),
                        )
                      }
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <h2>
                      {month.toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                      })}
                    </h2>
                    <button
                      className="icon-button"
                      onClick={() =>
                        setMonth(
                          new Date(
                            month.getFullYear(),
                            month.getMonth() + 1,
                            1,
                          ),
                        )
                      }
                    >
                      <ChevronRight size={18} />
                    </button>
                    <button
                      className="text-button today-button"
                      onClick={() => {
                        setMonth(new Date());
                        setSelectedDate(todayKey());
                      }}
                    >
                      Today
                    </button>
                  </div>
                  <div className="calendar-grid">
                    {weekDays.map((d) => (
                      <div className="weekday" key={d}>
                        {d}
                      </div>
                    ))}
                    {Array.from(
                      {
                        length:
                          (new Date(
                            month.getFullYear(),
                            month.getMonth(),
                            1,
                          ).getDay() +
                            6) %
                          7,
                      },
                      (_, i) => (
                        <div key={`blank${i}`} />
                      ),
                    )}
                    {Array.from(
                      {
                        length: new Date(
                          month.getFullYear(),
                          month.getMonth() + 1,
                          0,
                        ).getDate(),
                      },
                      (_, i) => {
                        const date = new Date(
                            month.getFullYear(),
                            month.getMonth(),
                            i + 1,
                          ),
                          key = date.toLocaleDateString("en-CA"),
                          items = tasks.filter((t) => t.deadlineDate === key);
                        return (
                          <button
                            key={key}
                            className={`calendar-cell ${key === todayKey() ? "is-today" : ""} ${key === selectedDate ? "is-selected" : ""}`}
                            onClick={() => setSelectedDate(key)}
                          >
                            <span>{i + 1}</span>
                            {items.length > 0 && (
                              <div className="calendar-dots">
                                {items.slice(0, 3).map((t, j) => (
                                  <i key={j} className={stateOf(t)} />
                                ))}
                              </div>
                            )}
                          </button>
                        );
                      },
                    )}
                  </div>
                </section>
                <section className="panel agenda-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">YOUR AGENDA</span>
                      <h2>
                        {formatDate(selectedDate, {
                          weekday: "long",
                          month: "long",
                          day: "numeric",
                        })}
                      </h2>
                    </div>
                    <button
                      className="icon-button"
                      onClick={() => openCreate()}
                    >
                      <Plus size={17} />
                    </button>
                  </div>
                  {tasks.filter((t) => t.deadlineDate === selectedDate)
                    .length ? (
                    <div className="task-list">
                      {tasks
                        .filter((t) => t.deadlineDate === selectedDate)
                        .map(taskRow)}
                    </div>
                  ) : (
                    <div className="empty-state compact">
                      <div className="empty-icon">
                        <CalendarDays size={19} />
                      </div>
                      <b>No plans for this day</b>
                      <span>Make a little room for something important.</span>
                      <button
                        className="text-button"
                        onClick={() => {
                          openCreate();
                          setForm({
                            ...emptyForm(),
                            deadlineDate: selectedDate,
                          });
                        }}
                      >
                        Add to this day <Plus size={14} />
                      </button>
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
          {page === "Analytics" && (
            <>
              {heading(
                "Analytics",
                "A thoughtful look at how you spend your time.",
              )}
              <div className="stat-grid analytics-stats">
                <div className="stat-card">
                  <div className="stat-icon violet">
                    <Inbox size={18} />
                  </div>
                  <span>Total tasks</span>
                  <strong>{tasks.length}</strong>
                  <small>All time</small>
                </div>
                <div className="stat-card">
                  <div className="stat-icon green">
                    <CheckCircle2 size={18} />
                  </div>
                  <span>Completed</span>
                  <strong>{done.length}</strong>
                  <small>All time</small>
                </div>
                <div className="stat-card">
                  <div className="stat-icon amber">
                    <Activity size={18} />
                  </div>
                  <span>In progress</span>
                  <strong>
                    {tasks.filter((t) => t.status === "In Progress").length}
                  </strong>
                  <small>Currently active</small>
                </div>
                <div className="stat-card">
                  <div className="stat-icon rose">
                    <Flame size={18} />
                  </div>
                  <span>Overdue</span>
                  <strong>{overdue.length}</strong>
                  <small>Open tasks past due</small>
                </div>
              </div>
              <div className="analytics-grid">
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">COMPLETIONS</span>
                      <h2>Daily activity</h2>
                    </div>
                    <span className="range-label">Last 7 days</span>
                  </div>
                  <div className="week-chart big-chart">
                    {week.map((d, i) => (
                      <div className="chart-day" key={i}>
                        <div className="chart-bar-wrap">
                          <div
                            className={`chart-bar ${d.toDateString() === new Date().toDateString() ? "today-bar" : ""}`}
                            style={{
                              height: `${Math.max(weekCount[i] ? 18 : 5, (weekCount[i] / maxWeek) * 100)}%`,
                            }}
                          >
                            <span>{weekCount[i] || ""}</span>
                          </div>
                        </div>
                        <small>{weekDays[i]}</small>
                      </div>
                    ))}
                  </div>
                  <div className="small-empty">
                    Based on completed tasks recorded on this device.
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">BREAKDOWN</span>
                      <h2>By category</h2>
                    </div>
                  </div>
                  <div className="category-breakdown">
                    {[...new Set(tasks.map((t) => t.category))].map((cat) => {
                      const count = tasks.filter(
                        (t) => t.category === cat,
                      ).length;
                      return (
                        <div className="break-row" key={cat}>
                          <span>{cat}</span>
                          <div className="break-track">
                            <i
                              style={{
                                width: `${tasks.length ? (count / tasks.length) * 100 : 0}%`,
                              }}
                            />
                          </div>
                          <b>{count}</b>
                        </div>
                      );
                    })}
                    {tasks.length === 0 && (
                      <div className="small-empty">
                        Category insights will show up as you add tasks.
                      </div>
                    )}
                  </div>
                </section>
              </div>
              <section className="panel analytics-insight">
                <div className="insight-icon">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <b>Your completion rate is {pct}%</b>
                  <p>
                    {tasks.length
                      ? `${done.length} finished out of ${tasks.length} tasks. Every completed task is progress worth celebrating.`
                      : "Create a few tasks to start building your personal productivity picture."}
                  </p>
                </div>
              </section>
            </>
          )}
          {page === "AI Assistant" && (
            <>
              {heading(
                "AI Assistant",
                "A thoughtful way to work with your tasks.",
              )}
              <div className="assistant-wrap panel">
                <div className="assistant-header">
                  <div className="assistant-avatar">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <b>RADOO assistant</b>
                    <span>Works with the tasks stored on this device</span>
                  </div>
                  <span className="local-chip">
                    <i /> Local
                  </span>
                </div>
                <div className="chat-area">
                  {messages.length === 0 ? (
                    <div className="assistant-welcome">
                      <div className="welcome-spark">
                        <Sparkles size={24} />
                      </div>
                      <h2>What can I help you with?</h2>
                      <p>
                        Ask about your plans, find a focus, or organize your
                        day.
                      </p>
                      <div className="suggestions">
                        {[
                          "What should I focus on today?",
                          "Show my overdue tasks",
                          "How many tasks have I completed?",
                        ].map((s) => (
                          <button
                            key={s}
                            onClick={() => {
                              setChat(s);
                              setTimeout(
                                () =>
                                  document
                                    .getElementById("chat-submit")
                                    ?.click(),
                                0,
                              );
                            }}
                          >
                            {s}
                            <ArrowRight size={14} />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    messages.map((m, i) => (
                      <div className={`chat-message ${m.role}`} key={i}>
                        <span>{m.text}</span>
                      </div>
                    ))
                  )}
                </div>
                <form
                  className="chat-compose"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chat.trim()) return;
                    const input = chat.trim();
                    setMessages((m) => [...m, { role: "user", text: input }]);
                    let response = "";
                    const low = input.toLowerCase();
                    if (low.includes("overdue"))
                      response = overdue.length
                        ? `You have ${overdue.length} overdue task${overdue.length === 1 ? "" : "s"}: ${overdue.map((t) => t.title).join(", ")}.`
                        : "You have no overdue tasks. Nice work!";
                    else if (
                      low.includes("complete") ||
                      low.includes("productivity")
                    )
                      response = `You’ve completed ${done.length} of ${tasks.length} tasks (${pct}%).`;
                    else if (low.includes("today") || low.includes("focus"))
                      response = today.length
                        ? `Today, you have ${today.map((t) => `${t.title} (${t.priority.toLowerCase()} priority)`).join(", ")}. Start with ${today.slice().sort((a, b) => ["Urgent", "High", "Medium", "Low"].indexOf(a.priority) - ["Urgent", "High", "Medium", "Low"].indexOf(b.priority))[0].title}.`
                        : "Your calendar is clear today. Add a task with today’s date to make a plan.";
                    else
                      response = `You have ${pending.length} open tasks and ${done.length} completed. Try asking what to focus on today or show overdue tasks.`;
                    setTimeout(
                      () =>
                        setMessages((m) => [
                          ...m,
                          { role: "assistant", text: response },
                        ]),
                      220,
                    );
                    setChat("");
                  }}
                >
                  <input
                    id="chat-input"
                    value={chat}
                    onChange={(e) => setChat(e.target.value)}
                    placeholder="Ask about your tasks..."
                  />
                  <button
                    className="icon-button"
                    type="button"
                    title="Voice input"
                    onClick={() => {
                      const Speech =
                        (window as any).SpeechRecognition ||
                        (window as any).webkitSpeechRecognition;
                      if (!Speech) {
                        notify(
                          "Voice recognition is not supported in this browser.",
                        );
                        return;
                      }
                      const r = new Speech();
                      r.onresult = (e: any) =>
                        setChat(e.results[0][0].transcript);
                      r.onerror = () => notify("Could not access voice input.");
                      r.start();
                      notify("Listening…");
                    }}
                  >
                    <Mic size={18} />
                  </button>
                  <button
                    className="btn-primary send-btn"
                    id="chat-submit"
                    type="submit"
                  >
                    Send <ArrowRight size={15} />
                  </button>
                </form>
                <p className="privacy-note">
                  <HelpCircle size={13} /> Assistant answers use your local task
                  data. AI provider connection is not configured.
                </p>
              </div>
            </>
          )}
          {page === "Settings" && (
            <>
              {heading("Settings", "Make RADOO feel like your own.")}
              <div className="settings-layout">
                <div className="settings-nav panel">
                  {[
                    "General",
                    "Appearance",
                    "Notifications",
                    "Google Calendar",
                    "AI settings",
                    "Data management",
                  ].map((s, i) => (
                    <a
                      key={s}
                      href={`#${s.toLowerCase().replaceAll(" ", "-")}`}
                    >
                      <span>
                        {
                          [
                            <Settings size={16} />,
                            <Sun size={16} />,
                            <Bell size={16} />,
                            <CalendarDays size={16} />,
                            <Sparkles size={16} />,
                            <Download size={16} />,
                          ][i]
                        }
                      </span>
                      {s}
                      <ChevronRight size={15} />
                    </a>
                  ))}
                </div>
                <div className="settings-sections">
                  <section id="general" className="panel settings-card">
                    <span className="eyebrow">YOUR PROFILE</span>
                    <h2>General</h2>
                    <p>Personalize your workspace.</p>
                    <label className="setting-line">
                      <span>
                        <b>Display name</b>
                        <small>This is how RADOO greets you.</small>
                      </span>
                      <input
                        className="text-input"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          localStorage.setItem("radoo-name", e.target.value);
                        }}
                      />
                    </label>
                    <label className="setting-line">
                      <span>
                        <b>Week starts on</b>
                        <small>Choose the first day of your week.</small>
                      </span>
                      <select className="text-input">
                        <option>Monday</option>
                        <option>Sunday</option>
                      </select>
                    </label>
                  </section>
                  <section id="appearance" className="panel settings-card">
                    <span className="eyebrow">LOOK & FEEL</span>
                    <h2>Appearance</h2>
                    <p>Choose how RADOO looks on this device.</p>
                    <div className="theme-options">
                      <button
                        className={!dark ? "theme-choice chosen" : ""}
                        onClick={() => setDark(false)}
                      >
                        <div className="theme-preview light-preview">Aa</div>
                        <span>Light</span>
                      </button>
                      <button
                        className={dark ? "theme-choice chosen" : ""}
                        onClick={() => setDark(true)}
                      >
                        <div className="theme-preview dark-preview">Aa</div>
                        <span>Dark</span>
                      </button>
                    </div>
                  </section>
                  <section id="notifications" className="panel settings-card">
                    <span className="eyebrow">STAY IN THE LOOP</span>
                    <h2>Notifications</h2>
                    <p>Choose what you’d like a reminder about.</p>
                    {[
                      [
                        "Browser notifications",
                        "Allow RADOO to send reminders on this device.",
                      ],
                      [
                        "Deadline reminders",
                        "Get a heads up when a deadline is approaching.",
                      ],
                      [
                        "Overdue tasks",
                        "A gentle nudge when something slips past its due date.",
                      ],
                    ].map(([t, s]) => (
                      <label className="setting-line" key={t}>
                        <span>
                          <b>{t}</b>
                          <small>{s}</small>
                        </span>
                        <input
                          type="checkbox"
                          className="switch"
                          defaultChecked={t !== "Browser notifications"}
                        />
                      </label>
                    ))}
                    <button
                      className="btn-secondary"
                      onClick={() => {
                        if (!("Notification" in window)) {
                          notify(
                            "This browser does not support notifications.",
                          );
                          return;
                        }
                        Notification.requestPermission().then((p) =>
                          notify(
                            p === "granted"
                              ? "Notifications enabled."
                              : `Notification permission: ${p}.`,
                          ),
                        );
                      }}
                    >
                      Enable browser notifications
                    </button>
                  </section>
                  <section id="google-calendar" className="panel settings-card">
                    <span className="eyebrow">CONNECTED APPS</span>
                    <h2>Google Calendar</h2>
                    <p>Keep your schedule and task deadlines in sync.</p>
                    <div className="integration-box">
                      <div className="google-g">G</div>
                      <div>
                        <b>Google Calendar</b>
                        <small>Not connected · OAuth setup required</small>
                      </div>
                      <button
                        className="btn-secondary"
                        onClick={() =>
                          notify(
                            "Google OAuth credentials are not configured. Add a secure OAuth client to enable connection.",
                          )
                        }
                      >
                        Connect
                      </button>
                    </div>
                    <div className="setup-note">
                      <Cloud size={16} />
                      <span>
                        Calendar sync needs a Google OAuth client ID with
                        Calendar API enabled. Store credentials in server
                        environment variables before connecting.
                      </span>
                    </div>
                  </section>
                  <section id="ai-settings" className="panel settings-card">
                    <span className="eyebrow">SMART FEATURES</span>
                    <h2>AI settings</h2>
                    <p>
                      Configure an AI provider for natural language task
                      management.
                    </p>
                    <div className="integration-box">
                      <div className="assistant-avatar">
                        <Sparkles size={17} />
                      </div>
                      <div>
                        <b>AI provider</b>
                        <small>No API key configured</small>
                      </div>
                      <button
                        className="btn-secondary"
                        onClick={() =>
                          notify(
                            "To enable AI, configure a provider and secure server-side API proxy.",
                          )
                        }
                      >
                        Configure
                      </button>
                    </div>
                    <div className="setup-note">
                      <HelpCircle size={16} />
                      <span>
                        Provider requests need a backend proxy to protect your
                        API key. The built in assistant can summarize your local
                        task data without external AI.
                      </span>
                    </div>
                  </section>
                  <section id="data-management" className="panel settings-card">
                    <span className="eyebrow">YOUR DATA, YOURS</span>
                    <h2>Data management</h2>
                    <p>
                      Your tasks are stored in this browser using IndexedDB.
                    </p>
                    <div className="data-actions">
                      <button className="btn-secondary" onClick={exportData}>
                        <Download size={15} /> Export backup
                      </button>
                      <label className="btn-secondary upload-btn">
                        <Inbox size={15} /> Import backup
                        <input
                          type="file"
                          accept="application/json"
                          hidden
                          onChange={(e) => importData(e.target.files?.[0])}
                        />
                      </label>
                      <button
                        className="btn-danger"
                        onClick={() => {
                          if (
                            confirm(
                              "Delete every task stored in RADOO on this device? This cannot be undone.",
                            )
                          ) {
                            setTasks([]);
                            notify("Local task data cleared.");
                          }
                        }}
                      >
                        <Trash2 size={15} /> Clear all data
                      </button>
                    </div>
                    <div className="setup-note">
                      <LockIcon />
                      <span>
                        Data stays on this device. Clearing browser storage can
                        remove your tasks, so export a backup regularly.
                      </span>
                    </div>
                  </section>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
      {chatOpen && (
        <div className="chat-widget panel">
          <div className="chat-widget-head">
            <div className="assistant-avatar">
              <Sparkles size={17} />
            </div>
            <div>
              <b>RADOO assistant</b>
              <small>Answers from tasks on this device</small>
            </div>
            <button
              className="icon-button"
              aria-label="Close assistant"
              onClick={() => setChatOpen(false)}
            >
              <X size={17} />
            </button>
          </div>
          <div className="chat-widget-body">
            {messages.length ? (
              messages.slice(-8).map((m, i) => (
                <div className={`chat-message ${m.role}`} key={i}>
                  <span>{m.text}</span>
                </div>
              ))
            ) : (
              <div className="widget-welcome">
                <Sparkles size={22} />
                <b>What’s on your mind?</b>
                <span>Ask about your schedule or task list.</span>
                <button
                  onClick={() => askAssistant("What should I focus on today?")}
                >
                  What should I focus on today? <ArrowRight size={13} />
                </button>
                <button onClick={() => askAssistant("Show my overdue tasks")}>
                  Show overdue tasks <ArrowRight size={13} />
                </button>
              </div>
            )}
          </div>
          <form
            className="chat-widget-compose"
            onSubmit={(e) => {
              e.preventDefault();
              askAssistant();
            }}
          >
            <input
              value={chat}
              onChange={(e) => setChat(e.target.value)}
              placeholder="Ask about your tasks…"
            />
            <button className="btn-primary" aria-label="Send message">
              <ArrowRight size={16} />
            </button>
          </form>
          <div className="widget-note">
            Local task answers · External AI not configured
          </div>
        </div>
      )}
      {!chatOpen && (
        <button
          className="chat-fab"
          title="Open RADOO assistant"
          onClick={() => setChatOpen(true)}
        >
          <Sparkles size={19} />
          <span>Ask RADOO</span>
        </button>
      )}
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => e.target === e.currentTarget && setModal(false)}
        >
          <div className="modal task-modal">
            <div className="modal-heading">
              <div>
                <span className="eyebrow">
                  {editing ? "MAKE AN UPDATE" : "A NEW BEGINNING"}
                </span>
                <h2>{editing ? "Edit task" : "Create a task"}</h2>
              </div>
              <button className="icon-button" onClick={() => setModal(false)}>
                <X size={19} />
              </button>
            </div>
            <div className="form-body">
              <label className="field full">
                <span>
                  Task title <i>*</i>
                </span>
                <input
                  autoFocus
                  placeholder="What would you like to get done?"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </label>
              <label className="field full">
                <span>Description</span>
                <textarea
                  rows={3}
                  placeholder="Add a little more detail..."
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Category</span>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                >
                  {[
                    "Personal",
                    "Work",
                    "Learning",
                    "Projects",
                    "Health",
                    "Finance",
                    "Other",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Priority</span>
                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      priority: e.target.value as Task["priority"],
                    })
                  }
                >
                  {["Low", "Medium", "High", "Urgent"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Start date</span>
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm({ ...form, startDate: e.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Start time</span>
                <TimePicker
                  value={form.startTime}
                  onChange={(value) => setForm({ ...form, startTime: value })}
                />
              </label>
              <label className="field">
                <span>Deadline</span>
                <input
                  type="date"
                  value={form.deadlineDate}
                  onChange={(e) =>
                    setForm({ ...form, deadlineDate: e.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Deadline time</span>
                <TimePicker
                  value={form.deadlineTime}
                  onChange={(value) =>
                    setForm({ ...form, deadlineTime: value })
                  }
                />
              </label>
              <label className="field">
                <span>Reminder</span>
                <select
                  value={form.reminder}
                  onChange={(e) =>
                    setForm({ ...form, reminder: e.target.value })
                  }
                >
                  {[
                    "None",
                    "At time of deadline",
                    "15 minutes before",
                    "1 hour before",
                    "1 day before",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Status</span>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as Task["status"],
                    })
                  }
                >
                  {["Not Started", "In Progress", "Completed"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setModal(false)}>
                Cancel
              </button>
              <button className="btn-primary" onClick={saveTask}>
                <Check size={16} />
                {editing ? "Save changes" : "Create task"}
              </button>
            </div>
          </div>
        </div>
      )}
      {detail && (
        <div
          className="overlay"
          onMouseDown={(e) => e.target === e.currentTarget && setDetail(null)}
        >
          <div className="modal detail-modal">
            <div className="detail-top">
              <span
                className={`priority priority-${detail.priority.toLowerCase()}`}
              >
                {detail.priority} priority
              </span>
              <button className="icon-button" onClick={() => setDetail(null)}>
                <X size={19} />
              </button>
            </div>
            <h2>{detail.title}</h2>
            <p className="detail-description">
              {detail.description || "No description added."}
            </p>
            <div className="detail-properties">
              <div>
                <span>Category</span>
                <b>{detail.category}</b>
              </div>
              <div>
                <span>Status</span>
                <b>{detail.status}</b>
              </div>
              <div>
                <span>Start</span>
                <b>
                  {detail.startDate ? formatDate(detail.startDate) : "Not set"}{" "}
                  {formatTime(detail.startTime)}
                </b>
              </div>
              <div>
                <span>Deadline</span>
                <b>
                  {detail.deadlineDate
                    ? formatDate(detail.deadlineDate)
                    : "Not set"}{" "}
                  {formatTime(detail.deadlineTime)}
                </b>
              </div>
              <div>
                <span>Reminder</span>
                <b>{detail.reminder || "None"}</b>
              </div>
              <div>
                <span>Created</span>
                <b>{formatDate(detail.createdAt.slice(0, 10))}</b>
              </div>
            </div>
            <div className="detail-progress">
              <div>
                <b>Progress</b>
                <span>{detail.progress}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={detail.progress}
                onChange={(e) => {
                  const p = Number(e.target.value);
                  setTasks((prev) =>
                    prev.map((t) =>
                      t.id === detail.id
                        ? {
                            ...t,
                            progress: p,
                            status: p === 100 ? "Completed" : "In Progress",
                            completedAt:
                              p === 100 ? new Date().toISOString() : undefined,
                          }
                        : t,
                    ),
                  );
                  setDetail({
                    ...detail,
                    progress: p,
                    status: p === 100 ? "Completed" : "In Progress",
                  });
                }}
              />
              {detail.status === "Completed" && detail.completedAt && (
                <small>
                  Completed{" "}
                  {formatDate(detail.completedAt.slice(0, 10), {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </small>
              )}
            </div>
            <div className="detail-actions">
              <button className="btn-danger" onClick={() => remove(detail)}>
                <Trash2 size={15} /> Delete
              </button>
              <button
                className="btn-secondary"
                onClick={() => {
                  const t = detail;
                  setDetail(null);
                  openCreate(t);
                }}
              >
                Edit task
              </button>
              <button className="btn-primary" onClick={() => toggle(detail)}>
                {detail.status === "Completed"
                  ? "Reopen task"
                  : "Mark complete"}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}
function LockIcon() {
  return <span className="lock-symbol">▣</span>;
}
function TimePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [hour24, minute] = value ? value.split(":") : ["", ""];
  const h = hour24 ? Number(hour24) : 0;
  const hour = hour24 ? String(h % 12 || 12) : "",
    period = hour24 ? (h >= 12 ? "PM" : "AM") : "";
  const update = (nextHour: string, nextMinute: string, nextPeriod: string) => {
    if (!nextHour || !nextMinute || !nextPeriod) {
      onChange("");
      return;
    }
    const h24 = (Number(nextHour) % 12) + (nextPeriod === "PM" ? 12 : 0);
    onChange(`${String(h24).padStart(2, "0")}:${nextMinute}`);
  };
  return (
    <div className="time-picker">
      <select
        aria-label="Hour"
        value={hour}
        onChange={(e) => update(e.target.value, minute || "00", period || "AM")}
      >
        <option value="">HH</option>
        {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((x) => (
          <option key={x} value={x}>
            {x}
          </option>
        ))}
      </select>
      <span>:</span>
      <select
        aria-label="Minute"
        value={minute}
        onChange={(e) => update(hour || "12", e.target.value, period || "AM")}
      >
        <option value="">MM</option>
        {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")).map(
          (x) => (
            <option key={x}>{x}</option>
          ),
        )}
      </select>
      <select
        aria-label="AM or PM"
        value={period}
        onChange={(e) => update(hour || "12", minute || "00", e.target.value)}
      >
        <option value="">--</option>
        <option>AM</option>
        <option>PM</option>
      </select>
    </div>
  );
}
export default App;
