-- PRM Database Schema
-- SQLite database for Project Relationship Monitoring

PRAGMA foreign_keys = ON;

-- ============================================
-- CUSTOMERS
-- ============================================
CREATE TABLE IF NOT EXISTS customers (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL,
    contact_person  TEXT,
    email           TEXT,
    phone           TEXT,
    address         TEXT,
    city            TEXT,
    country         TEXT,
    industry        TEXT,
    notes           TEXT,
    is_active       INTEGER NOT NULL DEFAULT 1,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================
-- PROJECTS
-- ============================================
CREATE TABLE IF NOT EXISTS projects (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL,
    customer_id     INTEGER NOT NULL,
    description     TEXT,
    status          TEXT NOT NULL DEFAULT 'planning'
                    CHECK(status IN ('planning','in-progress','on-hold','completed','cancelled')),
    priority        TEXT NOT NULL DEFAULT 'medium'
                    CHECK(priority IN ('low','medium','high','critical')),
    progress        INTEGER NOT NULL DEFAULT 0
                    CHECK(progress >= 0 AND progress <= 100),
    start_date      TEXT,
    end_date        TEXT,
    actual_end_date TEXT,
    budget          REAL,
    cost_incurred   REAL NOT NULL DEFAULT 0,
    project_manager TEXT,
    risk_level      TEXT NOT NULL DEFAULT 'low'
                    CHECK(risk_level IN ('low','medium','high')),
    notes           TEXT,
    is_active       INTEGER NOT NULL DEFAULT 1,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT
);

-- ============================================
-- ROLES (configurable internal titles)
-- ============================================
CREATE TABLE IF NOT EXISTS roles (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL UNIQUE,
    is_default      INTEGER NOT NULL DEFAULT 0,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================
-- PROJECT TEAM
-- ============================================
CREATE TABLE IF NOT EXISTS project_team (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    customer_id     INTEGER NOT NULL,
    contact_name    TEXT NOT NULL,
    email           TEXT,
    phone           TEXT,
    role_id         INTEGER NOT NULL,
    notes           TEXT,
    is_active       INTEGER NOT NULL DEFAULT 1,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
);

-- ============================================
-- MILESTONES
-- ============================================
CREATE TABLE IF NOT EXISTS milestones (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    name            TEXT NOT NULL,
    description     TEXT,
    due_date        TEXT,
    completed_date  TEXT,
    status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK(status IN ('pending','in-progress','completed','overdue')),
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- ============================================
-- TASKS
-- ============================================
CREATE TABLE IF NOT EXISTS tasks (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    milestone_id    INTEGER,
    name            TEXT NOT NULL,
    description     TEXT,
    assignee        TEXT,
    status          TEXT NOT NULL DEFAULT 'todo'
                    CHECK(status IN ('todo','in-progress','done','blocked')),
    priority        TEXT NOT NULL DEFAULT 'medium'
                    CHECK(priority IN ('low','medium','high','critical')),
    start_date      TEXT,
    due_date        TEXT,
    completed_date  TEXT,
    estimated_hours REAL,
    actual_hours    REAL,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (milestone_id) REFERENCES milestones(id) ON DELETE SET NULL
);

-- ============================================
-- TASK DEPENDENCIES
-- ============================================
CREATE TABLE IF NOT EXISTS task_dependencies (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id         INTEGER NOT NULL,
    depends_on_id   INTEGER NOT NULL,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (depends_on_id) REFERENCES tasks(id) ON DELETE CASCADE,
    UNIQUE(task_id, depends_on_id)
);

-- ============================================
-- COMMENTS (polymorphic)
-- ============================================
CREATE TABLE IF NOT EXISTS comments (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_type     TEXT NOT NULL
                    CHECK(entity_type IN ('project','task','milestone','customer')),
    entity_id       INTEGER NOT NULL,
    author          TEXT NOT NULL,
    content         TEXT NOT NULL,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================
-- ATTACHMENTS (polymorphic)
-- ============================================
CREATE TABLE IF NOT EXISTS attachments (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_type     TEXT NOT NULL
                    CHECK(entity_type IN ('project','task','milestone','customer')),
    entity_id       INTEGER NOT NULL,
    filename        TEXT NOT NULL,
    file_path       TEXT NOT NULL,
    file_size       INTEGER,
    uploaded_by     TEXT,
    caption         TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================
-- TIME LOGS
-- ============================================
CREATE TABLE IF NOT EXISTS time_logs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    task_id         INTEGER,
    person          TEXT NOT NULL,
    hours           REAL NOT NULL,
    log_date        TEXT NOT NULL,
    description     TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
);

-- ============================================
-- RISKS
-- ============================================
CREATE TABLE IF NOT EXISTS risks (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    description     TEXT NOT NULL,
    likelihood      TEXT NOT NULL DEFAULT 'medium'
                    CHECK(likelihood IN ('low','medium','high')),
    impact          TEXT NOT NULL DEFAULT 'medium'
                    CHECK(impact IN ('low','medium','high')),
    mitigation      TEXT,
    status          TEXT NOT NULL DEFAULT 'open'
                    CHECK(status IN ('open','mitigated','accepted','closed')),
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- ============================================
-- PROJECT STATUS HISTORY
-- ============================================
CREATE TABLE IF NOT EXISTS project_status_history (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    old_status      TEXT,
    new_status      TEXT NOT NULL,
    changed_by      TEXT,
    reason          TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- ============================================
-- ACTIVITY LOG (comprehensive change tracking)
-- ============================================
CREATE TABLE IF NOT EXISTS activity_log (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_type     TEXT NOT NULL
                    CHECK(entity_type IN ('project','task','milestone','customer','team','risk','timelog','comment')),
    entity_id       INTEGER NOT NULL,
    action          TEXT NOT NULL
                    CHECK(action IN ('created','updated','deleted','status_changed')),
    field_name      TEXT,
    old_value       TEXT,
    new_value       TEXT,
    changed_by      TEXT,
    description     TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_projects_customer ON projects(customer_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_project_team_project ON project_team(project_id);
CREATE INDEX IF NOT EXISTS idx_project_team_customer ON project_team(customer_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_milestone ON tasks(milestone_id);
CREATE INDEX IF NOT EXISTS idx_milestones_project ON milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_comments_entity ON comments(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_attachments_entity ON attachments(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_time_logs_project ON time_logs(project_id);
CREATE INDEX IF NOT EXISTS idx_risks_project ON risks(project_id);
CREATE INDEX IF NOT EXISTS idx_history_project ON project_status_history(project_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_entity ON activity_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_created ON activity_log(created_at);

-- ============================================
-- SEED DATA: Default roles
-- ============================================
INSERT OR IGNORE INTO roles (name, is_default, sort_order) VALUES ('IT', 1, 1);
INSERT OR IGNORE INTO roles (name, is_default, sort_order) VALUES ('Manager', 1, 2);
INSERT OR IGNORE INTO roles (name, is_default, sort_order) VALUES ('CS', 1, 3);
INSERT OR IGNORE INTO roles (name, is_default, sort_order) VALUES ('Finance', 1, 4);
