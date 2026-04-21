"""PRM — Project Relationship Monitoring web application."""

import os
import shutil
from pathlib import Path
from fastapi import FastAPI, Query, UploadFile, File, Form, HTTPException
from fastapi.responses import RedirectResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

import tools.db as db

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------
app = FastAPI(title="PRM")

UPLOAD_DIR = Path(__file__).resolve().parent / ".tmp" / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.mount("/static", StaticFiles(directory="static"), name="static")

db.init_db()


@app.get("/")
def root():
    return RedirectResponse(url="/static/index.html")


# ---------------------------------------------------------------------------
# Honeypot check — reject if hidden "company" field is filled
# ---------------------------------------------------------------------------
def check_honeypot(company: str = Form("")):
    if company.strip():
        raise HTTPException(status_code=422, detail="Bot detected")


# ===================================================================
# CUSTOMERS
# ===================================================================
@app.get("/api/customers")
def list_customers(active: int = Query(1, ge=0, le=1)):
    return db.query(
        "SELECT * FROM customers WHERE is_active = ? ORDER BY name",
        (active,),
    )


@app.get("/api/customers/{customer_id}")
def get_customer(customer_id: int):
    row = db.query_one("SELECT * FROM customers WHERE id = ?", (customer_id,))
    if not row:
        raise HTTPException(404, "Customer not found")
    return row


@app.post("/api/customers")
def create_customer(
    name: str = Form(...),
    contact_person: str = Form(""),
    email: str = Form(""),
    phone: str = Form(""),
    address: str = Form(""),
    city: str = Form(""),
    country: str = Form(""),
    industry: str = Form(""),
    notes: str = Form(""),
    company: str = Form(""),
):
    if company.strip():
        raise HTTPException(422, "Bot detected")
    cid = db.execute(
        """INSERT INTO customers (name, contact_person, email, phone, address, city, country, industry, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (name, contact_person, email, phone, address, city, country, industry, notes),
    )
    return {"id": cid, "message": "Customer created"}


@app.put("/api/customers/{customer_id}")
def update_customer(
    customer_id: int,
    name: str = Form(None),
    contact_person: str = Form(""),
    email: str = Form(""),
    phone: str = Form(""),
    address: str = Form(""),
    city: str = Form(""),
    country: str = Form(""),
    industry: str = Form(""),
    notes: str = Form(""),
):
    existing = db.query_one("SELECT * FROM customers WHERE id = ?", (customer_id,))
    if not existing:
        raise HTTPException(404, "Customer not found")
    db.execute(
        """UPDATE customers SET name=COALESCE(?,name), contact_person=?, email=?, phone=?,
           address=?, city=?, country=?, industry=?, notes=?, updated_at=datetime('now')
           WHERE id = ?""",
        (name, contact_person, email, phone, address, city, country, industry, notes, customer_id),
    )
    return {"message": "Customer updated"}


@app.delete("/api/customers/{customer_id}")
def delete_customer(customer_id: int):
    db.execute(
        "UPDATE customers SET is_active = 0, updated_at=datetime('now') WHERE id = ?",
        (customer_id,),
    )
    return {"message": "Customer deactivated"}


# ===================================================================
# PROJECTS
# ===================================================================
@app.get("/api/projects")
def list_projects(
    status: str = Query(None),
    customer_id: int = Query(None),
    active: int = Query(1, ge=0, le=1),
):
    sql = """
        SELECT p.*, c.name AS customer_name
        FROM projects p
        JOIN customers c ON p.customer_id = c.id
        WHERE p.is_active = ?
    """
    params = [active]
    if status:
        sql += " AND p.status = ?"
        params.append(status)
    if customer_id:
        sql += " AND p.customer_id = ?"
        params.append(customer_id)
    sql += " ORDER BY p.created_at DESC"
    return db.query(sql, params)


@app.get("/api/projects/{project_id}")
def get_project(project_id: int):
    row = db.query_one(
        """SELECT p.*, c.name AS customer_name
           FROM projects p
           JOIN customers c ON p.customer_id = c.id
           WHERE p.id = ?""",
        (project_id,),
    )
    if not row:
        raise HTTPException(404, "Project not found")
    return row


@app.post("/api/projects")
def create_project(
    name: str = Form(...),
    customer_id: int = Form(...),
    description: str = Form(""),
    status: str = Form("planning"),
    priority: str = Form("medium"),
    progress: int = Form(0),
    start_date: str = Form(""),
    end_date: str = Form(""),
    budget: float = Form(None),
    project_manager: str = Form(""),
    risk_level: str = Form("low"),
    notes: str = Form(""),
    company: str = Form(""),
):
    if company.strip():
        raise HTTPException(422, "Bot detected")
    pid = db.execute(
        """INSERT INTO projects (name, customer_id, description, status, priority, progress,
           start_date, end_date, budget, project_manager, risk_level, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (name, customer_id, description, status, priority, progress,
         start_date or None, end_date or None, budget, project_manager, risk_level, notes),
    )
    # Log initial status
    db.execute(
        "INSERT INTO project_status_history (project_id, new_status, changed_by) VALUES (?, ?, 'system')",
        (pid, status),
    )
    # Log project creation
    db.execute(
        """INSERT INTO activity_log (entity_type, entity_id, action, changed_by, description)
           VALUES (?, ?, ?, ?, ?)""",
        ('project', pid, 'created', 'system', f'Project "{name}" created')
    )
    return {"id": pid, "message": "Project created"}


@app.put("/api/projects/{project_id}")
def update_project(
    project_id: int,
    name: str = Form(None),
    customer_id: int = Form(None),
    description: str = Form(None),
    status: str = Form(None),
    priority: str = Form(None),
    progress: int = Form(None),
    start_date: str = Form(None),
    end_date: str = Form(None),
    budget: float = Form(None),
    cost_incurred: float = Form(None),
    project_manager: str = Form(None),
    risk_level: str = Form(None),
    notes: str = Form(None),
):
    existing = db.query_one("SELECT * FROM projects WHERE id = ?", (project_id,))
    if not existing:
        raise HTTPException(404, "Project not found")

    # Track all changes for activity log
    changes = []
    fields = []
    values = []
    for col, val in [
        ("name", name), ("customer_id", customer_id), ("description", description),
        ("status", status), ("priority", priority), ("progress", progress),
        ("start_date", start_date or None if start_date is not None else None),
        ("end_date", end_date or None if end_date is not None else None),
        ("budget", budget), ("cost_incurred", cost_incurred),
        ("project_manager", project_manager), ("risk_level", risk_level), ("notes", notes),
    ]:
        if val is not None:
            old_val = existing.get(col)
            # Track change if value is different
            if str(old_val) != str(val):
                changes.append((col, str(old_val) if old_val is not None else '', str(val)))
            fields.append(f"{col} = ?")
            values.append(val)

    if fields:
        fields.append("updated_at = datetime('now')")
        values.append(project_id)
        db.execute(f"UPDATE projects SET {', '.join(fields)} WHERE id = ?", values)

    # Log all changes to activity_log
    for field_name, old_value, new_value in changes:
        db.execute(
            """INSERT INTO activity_log (entity_type, entity_id, action, field_name, old_value, new_value, changed_by)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            ('project', project_id, 'updated', field_name, old_value, new_value, 'user')
        )

    # Log status change (keep for backward compatibility)
    if status and status != existing["status"]:
        db.execute(
            """INSERT INTO project_status_history (project_id, old_status, new_status, changed_by)
               VALUES (?, ?, ?, 'user')""",
            (project_id, existing["status"], status),
        )

    return {"message": "Project updated"}


@app.patch("/api/projects/{project_id}/status")
def change_status(project_id: int, status: str = Query(...), reason: str = Query("")):
    existing = db.query_one("SELECT * FROM projects WHERE id = ?", (project_id,))
    if not existing:
        raise HTTPException(404, "Project not found")
    db.execute(
        "UPDATE projects SET status = ?, updated_at=datetime('now') WHERE id = ?",
        (status, project_id),
    )
    db.execute(
        """INSERT INTO project_status_history (project_id, old_status, new_status, changed_by, reason)
           VALUES (?, ?, ?, 'user', ?)""",
        (project_id, existing["status"], status, reason),
    )
    return {"message": "Status updated"}


@app.delete("/api/projects/{project_id}")
def delete_project(project_id: int):
    db.execute(
        "UPDATE projects SET is_active = 0, updated_at=datetime('now') WHERE id = ?",
        (project_id,),
    )
    return {"message": "Project deactivated"}


# ===================================================================
# MILESTONES
# ===================================================================
@app.get("/api/projects/{project_id}/milestones")
def list_milestones(project_id: int):
    return db.query(
        "SELECT * FROM milestones WHERE project_id = ? ORDER BY sort_order, due_date",
        (project_id,),
    )


@app.post("/api/projects/{project_id}/milestones")
def create_milestone(
    project_id: int,
    name: str = Form(...),
    description: str = Form(""),
    due_date: str = Form(""),
    status: str = Form("pending"),
    company: str = Form(""),
):
    if company.strip():
        raise HTTPException(422, "Bot detected")
    mid = db.execute(
        "INSERT INTO milestones (project_id, name, description, due_date, status) VALUES (?, ?, ?, ?, ?)",
        (project_id, name, description, due_date or None, status),
    )
    return {"id": mid, "message": "Milestone created"}


@app.put("/api/milestones/{milestone_id}")
def update_milestone(
    milestone_id: int,
    name: str = Form(None),
    description: str = Form(None),
    due_date: str = Form(None),
    completed_date: str = Form(None),
    status: str = Form(None),
):
    fields = []
    values = []
    for col, val in [
        ("name", name), ("description", description),
        ("due_date", due_date or None if due_date is not None else None),
        ("completed_date", completed_date or None if completed_date is not None else None),
        ("status", status),
    ]:
        if val is not None:
            fields.append(f"{col} = ?")
            values.append(val)
    if fields:
        fields.append("updated_at = datetime('now')")
        values.append(milestone_id)
        db.execute(f"UPDATE milestones SET {', '.join(fields)} WHERE id = ?", values)
    return {"message": "Milestone updated"}


@app.delete("/api/milestones/{milestone_id}")
def delete_milestone(milestone_id: int):
    db.execute("DELETE FROM milestones WHERE id = ?", (milestone_id,))
    return {"message": "Milestone deleted"}


# ===================================================================
# TASKS
# ===================================================================
@app.get("/api/projects/{project_id}/tasks")
def list_tasks(project_id: int):
    tasks = db.query(
        "SELECT * FROM tasks WHERE project_id = ? ORDER BY sort_order, created_at",
        (project_id,),
    )
    for t in tasks:
        t["dependencies"] = db.query(
            """SELECT td.depends_on_id, tk.name AS depends_on_name
               FROM task_dependencies td
               JOIN tasks tk ON td.depends_on_id = tk.id
               WHERE td.task_id = ?""",
            (t["id"],),
        )
    return tasks


@app.post("/api/projects/{project_id}/tasks")
def create_task(
    project_id: int,
    name: str = Form(...),
    description: str = Form(""),
    milestone_id: int = Form(None),
    assignee: str = Form(""),
    status: str = Form("todo"),
    priority: str = Form("medium"),
    start_date: str = Form(""),
    due_date: str = Form(""),
    estimated_hours: float = Form(None),
    company: str = Form(""),
):
    if company.strip():
        raise HTTPException(422, "Bot detected")
    tid = db.execute(
        """INSERT INTO tasks (project_id, milestone_id, name, description, assignee, status, priority,
           start_date, due_date, estimated_hours)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (project_id, milestone_id, name, description, assignee, status, priority,
         start_date or None, due_date or None, estimated_hours),
    )
    return {"id": tid, "message": "Task created"}


@app.put("/api/tasks/{task_id}")
def update_task(
    task_id: int,
    name: str = Form(None),
    description: str = Form(None),
    milestone_id: int = Form(None),
    assignee: str = Form(None),
    status: str = Form(None),
    priority: str = Form(None),
    start_date: str = Form(None),
    due_date: str = Form(None),
    completed_date: str = Form(None),
    actual_hours: float = Form(None),
):
    fields = []
    values = []
    for col, val in [
        ("name", name), ("description", description), ("milestone_id", milestone_id),
        ("assignee", assignee), ("status", status), ("priority", priority),
        ("start_date", start_date), ("due_date", due_date),
        ("completed_date", completed_date), ("actual_hours", actual_hours),
    ]:
        if val is not None:
            fields.append(f"{col} = ?")
            values.append(val)
    if fields:
        fields.append("updated_at = datetime('now')")
        values.append(task_id)
        db.execute(f"UPDATE tasks SET {', '.join(fields)} WHERE id = ?", values)
    return {"message": "Task updated"}


@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int):
    db.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    return {"message": "Task deleted"}


@app.post("/api/tasks/{task_id}/dependencies")
def add_dependency(task_id: int, depends_on_id: int = Form(...)):
    if task_id == depends_on_id:
        raise HTTPException(400, "Task cannot depend on itself")
    try:
        db.execute(
            "INSERT INTO task_dependencies (task_id, depends_on_id) VALUES (?, ?)",
            (task_id, depends_on_id),
        )
    except Exception:
        raise HTTPException(400, "Dependency already exists or invalid")
    return {"message": "Dependency added"}


@app.delete("/api/tasks/{task_id}/dependencies/{depends_on_id}")
def remove_dependency(task_id: int, depends_on_id: int):
    db.execute(
        "DELETE FROM task_dependencies WHERE task_id = ? AND depends_on_id = ?",
        (task_id, depends_on_id),
    )
    return {"message": "Dependency removed"}


# ===================================================================
# TEAM
# ===================================================================
@app.get("/api/projects/{project_id}/team")
def list_team(project_id: int):
    return db.query(
        """SELECT pt.*, r.name AS role_name, c.name AS customer_name
           FROM project_team pt
           JOIN roles r ON pt.role_id = r.id
           JOIN customers c ON pt.customer_id = c.id
           WHERE pt.project_id = ? AND pt.is_active = 1
           ORDER BY r.sort_order, pt.contact_name""",
        (project_id,),
    )


@app.post("/api/projects/{project_id}/team")
def add_team_member(
    project_id: int,
    customer_id: int = Form(...),
    contact_name: str = Form(...),
    email: str = Form(""),
    phone: str = Form(""),
    role_id: int = Form(...),
    notes: str = Form(""),
    company: str = Form(""),
):
    if company.strip():
        raise HTTPException(422, "Bot detected")
    tid = db.execute(
        """INSERT INTO project_team (project_id, customer_id, contact_name, email, phone, role_id, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (project_id, customer_id, contact_name, email, phone, role_id, notes),
    )
    return {"id": tid, "message": "Team member added"}


@app.put("/api/team/{member_id}")
def update_team_member(
    member_id: int,
    contact_name: str = Form(None),
    email: str = Form(None),
    phone: str = Form(None),
    role_id: int = Form(None),
    notes: str = Form(None),
):
    fields = []
    values = []
    for col, val in [
        ("contact_name", contact_name), ("email", email),
        ("phone", phone), ("role_id", role_id), ("notes", notes),
    ]:
        if val is not None:
            fields.append(f"{col} = ?")
            values.append(val)
    if fields:
        fields.append("updated_at = datetime('now')")
        values.append(member_id)
        db.execute(f"UPDATE project_team SET {', '.join(fields)} WHERE id = ?", values)
    return {"message": "Team member updated"}


@app.delete("/api/team/{member_id}")
def remove_team_member(member_id: int):
    db.execute(
        "UPDATE project_team SET is_active = 0, updated_at=datetime('now') WHERE id = ?",
        (member_id,),
    )
    return {"message": "Team member removed"}


# ===================================================================
# ROLES
# ===================================================================
@app.get("/api/roles")
def list_roles():
    return db.query("SELECT * FROM roles ORDER BY sort_order, name")


@app.post("/api/roles")
def create_role(name: str = Form(...)):
    try:
        rid = db.execute("INSERT INTO roles (name) VALUES (?)", (name,))
        return {"id": rid, "message": "Role created"}
    except Exception:
        raise HTTPException(400, "Role already exists")


@app.put("/api/roles/{role_id}")
def update_role(role_id: int, name: str = Form(...)):
    db.execute(
        "UPDATE roles SET name = ? WHERE id = ?",
        (name, role_id),
    )
    return {"message": "Role updated"}


@app.delete("/api/roles/{role_id}")
def delete_role(role_id: int):
    role = db.query_one("SELECT * FROM roles WHERE id = ?", (role_id,))
    if role and role["is_default"]:
        raise HTTPException(400, "Cannot delete default roles")
    db.execute("DELETE FROM roles WHERE id = ?", (role_id,))
    return {"message": "Role deleted"}


# ===================================================================
# COMMENTS
# ===================================================================
@app.get("/api/comments")
def list_comments(entity_type: str = Query(...), entity_id: int = Query(...)):
    return db.query(
        "SELECT * FROM comments WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC",
        (entity_type, entity_id),
    )


@app.post("/api/comments")
def create_comment(
    entity_type: str = Form(...),
    entity_id: int = Form(...),
    author: str = Form(...),
    content: str = Form(...),
    company: str = Form(""),
):
    if company.strip():
        raise HTTPException(422, "Bot detected")
    cid = db.execute(
        "INSERT INTO comments (entity_type, entity_id, author, content) VALUES (?, ?, ?, ?)",
        (entity_type, entity_id, author, content),
    )
    return {"id": cid, "message": "Comment added"}


# ===================================================================
# ATTACHMENTS
# ===================================================================
@app.get("/api/attachments")
def list_attachments(entity_type: str = Query(...), entity_id: int = Query(...)):
    return db.query(
        "SELECT id, entity_type, entity_id, filename, file_size, uploaded_by, caption, created_at FROM attachments WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC",
        (entity_type, entity_id),
    )


@app.post("/api/attachments")
def upload_attachment(
    file: UploadFile = File(...),
    entity_type: str = Form(...),
    entity_id: int = Form(...),
    uploaded_by: str = Form(""),
    caption: str = Form(""),
    company: str = Form(""),
):
    if company.strip():
        raise HTTPException(422, "Bot detected")
    dest = UPLOAD_DIR / f"{entity_type}_{entity_id}_{file.filename}"
    with open(dest, "wb") as f:
        content = file.file.read()
        f.write(content)
    aid = db.execute(
        "INSERT INTO attachments (entity_type, entity_id, filename, file_path, file_size, uploaded_by, caption) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (entity_type, entity_id, file.filename, str(dest), len(content), uploaded_by, caption),
    )
    return {"id": aid, "message": "File uploaded"}


@app.delete("/api/attachments/{attachment_id}")
def delete_attachment(attachment_id: int):
    att = db.query_one("SELECT * FROM attachments WHERE id = ?", (attachment_id,))
    if not att:
        raise HTTPException(404, "Attachment not found")
    file_path = Path(att["file_path"])
    if file_path.exists():
        file_path.unlink()
    db.execute("DELETE FROM attachments WHERE id = ?", (attachment_id,))
    return {"message": "Attachment deleted"}


# ===================================================================
# TIME LOGS
# ===================================================================
@app.get("/api/projects/{project_id}/time-logs")
def list_time_logs(project_id: int):
    return db.query(
        """SELECT tl.*, t.name AS task_name
           FROM time_logs tl
           LEFT JOIN tasks t ON tl.task_id = t.id
           WHERE tl.project_id = ?
           ORDER BY tl.log_date DESC""",
        (project_id,),
    )


@app.post("/api/projects/{project_id}/time-logs")
def create_time_log(
    project_id: int,
    person: str = Form(...),
    hours: float = Form(...),
    log_date: str = Form(...),
    description: str = Form(""),
    task_id: int = Form(None),
    company: str = Form(""),
):
    if company.strip():
        raise HTTPException(422, "Bot detected")
    tid = db.execute(
        "INSERT INTO time_logs (project_id, task_id, person, hours, log_date, description) VALUES (?, ?, ?, ?, ?, ?)",
        (project_id, task_id, person, hours, log_date, description),
    )
    # Update cost if project has budget tracking
    return {"id": tid, "message": "Time logged"}


@app.delete("/api/time-logs/{log_id}")
def delete_time_log(log_id: int):
    db.execute("DELETE FROM time_logs WHERE id = ?", (log_id,))
    return {"message": "Time log deleted"}


# ===================================================================
# RISKS
# ===================================================================
@app.get("/api/projects/{project_id}/risks")
def list_risks(project_id: int):
    return db.query(
        "SELECT * FROM risks WHERE project_id = ? ORDER BY created_at DESC",
        (project_id,),
    )


@app.post("/api/projects/{project_id}/risks")
def create_risk(
    project_id: int,
    description: str = Form(...),
    likelihood: str = Form("medium"),
    impact: str = Form("medium"),
    mitigation: str = Form(""),
    status: str = Form("open"),
    company: str = Form(""),
):
    if company.strip():
        raise HTTPException(422, "Bot detected")
    rid = db.execute(
        "INSERT INTO risks (project_id, description, likelihood, impact, mitigation, status) VALUES (?, ?, ?, ?, ?, ?)",
        (project_id, description, likelihood, impact, mitigation, status),
    )
    return {"id": rid, "message": "Risk added"}


@app.put("/api/risks/{risk_id}")
def update_risk(
    risk_id: int,
    description: str = Form(None),
    likelihood: str = Form(None),
    impact: str = Form(None),
    mitigation: str = Form(None),
    status: str = Form(None),
):
    fields = []
    values = []
    for col, val in [
        ("description", description), ("likelihood", likelihood),
        ("impact", impact), ("mitigation", mitigation), ("status", status),
    ]:
        if val is not None:
            fields.append(f"{col} = ?")
            values.append(val)
    if fields:
        fields.append("updated_at = datetime('now')")
        values.append(risk_id)
        db.execute(f"UPDATE risks SET {', '.join(fields)} WHERE id = ?", values)
    return {"message": "Risk updated"}


@app.delete("/api/risks/{risk_id}")
def delete_risk(risk_id: int):
    db.execute("DELETE FROM risks WHERE id = ?", (risk_id,))
    return {"message": "Risk deleted"}


# ===================================================================
# PROJECT STATUS HISTORY
# ===================================================================
@app.get("/api/projects/{project_id}/history")
def get_status_history(project_id: int):
    return db.query(
        "SELECT * FROM project_status_history WHERE project_id = ? ORDER BY created_at DESC",
        (project_id,),
    )


@app.get("/api/projects/{project_id}/activity")
def get_activity_log(project_id: int):
    """Get all activity logs for a project"""
    return db.query(
        "SELECT * FROM activity_log WHERE entity_type = 'project' AND entity_id = ? ORDER BY created_at DESC",
        (project_id,),
    )


# ===================================================================
# DASHBOARD
# ===================================================================
@app.get("/api/dashboard")
def dashboard():
    active_projects = db.query_one(
        "SELECT COUNT(*) AS count FROM projects WHERE is_active = 1"
    )["count"]

    status_counts = db.query(
        "SELECT status, COUNT(*) AS count FROM projects WHERE is_active = 1 GROUP BY status"
    )

    tasks_total = db.query_one(
        "SELECT COUNT(*) AS count FROM tasks t JOIN projects p ON t.project_id = p.id WHERE p.is_active = 1"
    )["count"]
    tasks_done = db.query_one(
        "SELECT COUNT(*) AS count FROM tasks t JOIN projects p ON t.project_id = p.id WHERE p.is_active = 1 AND t.status = 'done'"
    )["count"]

    overdue_milestones = db.query(
        """SELECT m.*, p.name AS project_name FROM milestones m
           JOIN projects p ON m.project_id = p.id
           WHERE p.is_active = 1
           AND m.status NOT IN ('completed')
           AND m.due_date < date('now')
           ORDER BY m.due_date"""
    )

    upcoming_milestones = db.query(
        """SELECT m.*, p.name AS project_name FROM milestones m
           JOIN projects p ON m.project_id = p.id
           WHERE p.is_active = 1
           AND m.status NOT IN ('completed')
           AND m.due_date BETWEEN date('now') AND date('now', '+14 days')
           ORDER BY m.due_date"""
    )

    recent_comments = db.query(
        """SELECT c.* FROM comments c
           JOIN projects p ON c.entity_type = 'project' AND c.entity_id = p.id
           WHERE p.is_active = 1
           ORDER BY c.created_at DESC LIMIT 10"""
    )

    recent_history = db.query(
        """SELECT h.*, p.name AS project_name FROM project_status_history h
           JOIN projects p ON h.project_id = p.id
           WHERE p.is_active = 1
           ORDER BY h.created_at DESC LIMIT 10"""
    )

    total_budget = db.query_one(
        "SELECT COALESCE(SUM(budget), 0) AS total FROM projects WHERE is_active = 1 AND budget IS NOT NULL"
    )["total"]
    total_cost = db.query_one(
        "SELECT COALESCE(SUM(cost_incurred), 0) AS total FROM projects WHERE is_active = 1"
    )["total"]

    at_risk = db.query_one(
        "SELECT COUNT(*) AS count FROM projects WHERE is_active = 1 AND risk_level = 'high'"
    )["count"]

    recent_tasks = db.query(
        """SELECT t.name AS task_name, t.status AS task_status, t.created_at AS task_created,
                  p.name AS project_name
           FROM tasks t
           JOIN projects p ON t.project_id = p.id
           WHERE p.is_active = 1
           ORDER BY t.created_at DESC
           LIMIT 20"""
    )

    return {
        "active_projects": active_projects,
        "status_counts": {r["status"]: r["count"] for r in status_counts},
        "tasks_total": tasks_total,
        "tasks_done": tasks_done,
        "tasks_completion_rate": round(tasks_done / tasks_total * 100, 1) if tasks_total else 0,
        "overdue_milestones": overdue_milestones,
        "upcoming_milestones": upcoming_milestones,
        "recent_comments": recent_comments,
        "recent_history": recent_history,
        "total_budget": total_budget,
        "total_cost": total_cost,
        "at_risk_projects": at_risk,
        "recent_tasks": recent_tasks,
    }


# ---------------------------------------------------------------------------
# Run server
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
